package io.meghastra;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.nio.charset.StandardCharsets;
import java.util.HexFormat;
import java.util.Map;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class MeghastraSecurityAndIsolationTests {

  @Autowired private MockMvc mockMvc;
  @Autowired private ObjectMapper objectMapper;

  @Test
  void unauthenticatedAndTamperedTokensAreStrictlyRejected() throws Exception {
    mockMvc.perform(get("/api/v1/platform/bootstrap")).andExpect(status().isUnauthorized());
    mockMvc.perform(get("/api/v1/workloads/proj-campus-erp")).andExpect(status().isUnauthorized());
    mockMvc.perform(get("/api/v1/approvals")).andExpect(status().isUnauthorized());
    mockMvc.perform(get("/api/v1/finops/budgets")).andExpect(status().isUnauthorized());

    // Tampered JWT signature must fail verification and return 401
    mockMvc
        .perform(
            get("/api/v1/platform/bootstrap")
                .header(
                    "Authorization",
                    "Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ1c3ItMSJ9.tamperedSignatureXYZ"))
        .andExpect(status().isUnauthorized());
  }

  @Test
  void crossTenantIsolationPreventsOrgBFromAccessingOrgAResources() throws Exception {
    // Register isolated Tenant B
    String regB =
        mockMvc
            .perform(
                post("/api/v1/auth/register")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(
                        "{\"fullName\":\"Meera Nair\",\"email\":\"meera@tenant-b.io\",\"password\":\"TenantB#2026!\",\"organizationName\":\"Tenant B Cloud\"}"))
            .andExpect(status().isOk())
            .andReturn()
            .getResponse()
            .getContentAsString();
    String tenantBJwt =
        String.valueOf(
            objectMapper.<Map<String, Object>>readValue(regB, new TypeReference<>() {}).get("accessToken"));

    // Tenant B attempting to read or mutate ABES Demo Organization's project (proj-campus-erp) -> 403 Forbidden!
    mockMvc
        .perform(
            get("/api/v1/workloads/proj-campus-erp")
                .header("Authorization", "Bearer " + tenantBJwt))
        .andExpect(status().isForbidden());

    mockMvc
        .perform(
            get("/api/v1/architectures/proj-campus-erp")
                .header("Authorization", "Bearer " + tenantBJwt))
        .andExpect(status().isForbidden());

    mockMvc
        .perform(
            put("/api/v1/workloads/proj-campus-erp")
                .header("Authorization", "Bearer " + tenantBJwt)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"peakRps\":999}"))
        .andExpect(status().isForbidden());
  }

  @Test
  void viewerPrivilegeEscalationAndDestructiveAutoApprovalAreBlocked() throws Exception {
    String viewerJwt = login("viewer@abes-demo.meghastra.local", "Demo@Meghastra2026!");
    String adminJwt = login("admin@abes-demo.meghastra.local", "Demo@Meghastra2026!");
    String ownerJwt = login("owner@abes-demo.meghastra.local", "Demo@Meghastra2026!");

    // VIEWER cannot mutate workloads, budgets, API keys, projects, or approvals
    mockMvc
        .perform(
            put("/api/v1/workloads/proj-campus-erp")
                .header("Authorization", "Bearer " + viewerJwt)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"peakRps\":600}"))
        .andExpect(status().isForbidden());

    mockMvc
        .perform(
            post("/api/v1/finops/budgets")
                .header("Authorization", "Bearer " + viewerJwt)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"projectId\":\"proj-campus-erp\",\"monthlyLimitINR\":99000}"))
        .andExpect(status().isForbidden());

    mockMvc
        .perform(
            post("/api/v1/users/api-keys")
                .header("Authorization", "Bearer " + viewerJwt)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"Unauthorized Key\"}"))
        .andExpect(status().isForbidden());

    // ORG_ADMIN cannot escalate any member to SUPER_ADMIN
    mockMvc
        .perform(
            post("/api/v1/organizations/current/members/role")
                .header("Authorization", "Bearer " + adminJwt)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"userId\":\"usr-abes-viewer\",\"role\":\"SUPER_ADMIN\"}"))
        .andExpect(status().isForbidden());

    // Destructive approval request starts strictly in "pending" state and CANNOT skip straight to "executed"!
    String aprJson =
        mockMvc
            .perform(
                post("/api/v1/approvals")
                    .header("Authorization", "Bearer " + ownerJwt)
                    .header("Idempotency-Key", "idem-destructive-test-01")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(
                        "{\"projectId\":\"proj-campus-erp\",\"title\":\"Terminate Legacy Node & Rightsize\",\"riskLevel\":\"Destructive\",\"estimatedCostImpactINR\":-3200}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("pending"))
            .andReturn()
            .getResponse()
            .getContentAsString();
    String approvalId =
        String.valueOf(
            objectMapper.<Map<String, Object>>readValue(aprJson, new TypeReference<>() {}).get("id"));

    // Idempotency check: repeating same Idempotency-Key returns exact same approval ID
    mockMvc
        .perform(
            post("/api/v1/approvals")
                .header("Authorization", "Bearer " + ownerJwt)
                .header("Idempotency-Key", "idem-destructive-test-01")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"projectId\":\"proj-campus-erp\",\"title\":\"Duplicate Retry\"}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.id").value(approvalId));

    // Skipping approval on Destructive operation -> 409 Conflict!
    mockMvc
        .perform(
            post("/api/v1/approvals/" + approvalId + "/decide")
                .header("Authorization", "Bearer " + ownerJwt)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"decision\":\"executed\"}"))
        .andExpect(status().isConflict());

    // Step 1: Explicit human approval -> 200 OK
    mockMvc
        .perform(
            post("/api/v1/approvals/" + approvalId + "/decide")
                .header("Authorization", "Bearer " + ownerJwt)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"decision\":\"approved\"}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.status").value("approved"));

    // Step 2: Execute -> 200 OK ("completed") and records verified entry in FinOps optimization_history
    mockMvc
        .perform(
            post("/api/v1/approvals/" + approvalId + "/decide")
                .header("Authorization", "Bearer " + ownerJwt)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"decision\":\"executed\"}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.status").value("completed"));
  }

  @Test
  void apiKeyLifecycleWebhookHmacVerificationAndCanonicalIrmPersistenceWorkEndToEnd()
      throws Exception {
    String ownerJwt = login("owner@abes-demo.meghastra.local", "Demo@Meghastra2026!");

    // 1. Mint programmatic API key -> authenticate with X-API-Key -> revoke -> 401
    String keyRes =
        mockMvc
            .perform(
                post("/api/v1/users/api-keys")
                    .header("Authorization", "Bearer " + ownerJwt)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("{\"name\":\"CI Pipeline Key\"}"))
            .andExpect(status().isOk())
            .andReturn()
            .getResponse()
            .getContentAsString();
    Map<String, Object> keyMap = objectMapper.readValue(keyRes, new TypeReference<>() {});
    String keyId = String.valueOf(keyMap.get("id"));
    String rawApiKey = String.valueOf(keyMap.get("rawSecretOnce"));
    assertThat(rawApiKey).startsWith("mgh_live_");

    mockMvc
        .perform(get("/api/v1/platform/bootstrap").header("X-API-Key", rawApiKey))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.activeProjectId").value("proj-campus-erp"));

    mockMvc
        .perform(
            delete("/api/v1/users/api-keys/" + keyId)
                .header("Authorization", "Bearer " + ownerJwt))
        .andExpect(status().isOk());

    mockMvc
        .perform(get("/api/v1/platform/bootstrap").header("X-API-Key", rawApiKey))
        .andExpect(status().isUnauthorized());

    // 2. HMAC-SHA256 CI/CD Webhook signature verification
    String webhookPayload =
        "{\"organizationId\":\"org-abes-fictional-demo\",\"projectId\":\"proj-campus-erp\",\"pipelineName\":\"gh-actions-deploy\",\"repository\":\"abes/erp\",\"branch\":\"main\",\"buildStatus\":\"passing\",\"deploymentStatus\":\"deployed\",\"durationSec\":95}";

    // Forged signature -> 401 Unauthorized
    mockMvc
        .perform(
            post("/api/v1/devops/webhooks/github")
                .header("X-Hub-Signature-256", "sha256=deadbeef0000")
                .contentType(MediaType.APPLICATION_JSON)
                .content(webhookPayload))
        .andExpect(status().isUnauthorized());

    // Valid HMAC-SHA256 signature -> 200 OK
    Mac mac = Mac.getInstance("HmacSHA256");
    mac.init(
        new SecretKeySpec(
            "meghastra-local-webhook-hmac-secret-2026".getBytes(StandardCharsets.UTF_8),
            "HmacSHA256"));
    String validSig =
        "sha256="
            + HexFormat.of().formatHex(mac.doFinal(webhookPayload.getBytes(StandardCharsets.UTF_8)));

    mockMvc
        .perform(
            post("/api/v1/devops/webhooks/github")
                .header("X-Hub-Signature-256", validSig)
                .contentType(MediaType.APPLICATION_JSON)
                .content(webhookPayload))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.signatureVerified").value(true));

    // 3. Canonical IRM validation, OpenTofu HCL synthesis, metric ingestion & AI assistant audit
    mockMvc
        .perform(
            post("/api/v1/architectures/proj-campus-erp/validate")
                .header("Authorization", "Bearer " + ownerJwt))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.valid").value(true))
        .andExpect(jsonPath("$.score").value(100));

    mockMvc
        .perform(
            get("/api/v1/architectures/proj-campus-erp/iac")
                .header("Authorization", "Bearer " + ownerJwt))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.hcl").isNotEmpty());

    mockMvc
        .perform(
            post("/api/v1/monitoring/metrics/ingest")
                .header("Authorization", "Bearer " + ownerJwt)
                .contentType(MediaType.APPLICATION_JSON)
                .content(
                    "{\"projectId\":\"proj-campus-erp\",\"cpuPct\":64,\"memoryPct\":70,\"requestRps\":380,\"p95LatencyMs\":110}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.provenance").value("ACTUAL_INGESTED"));

    mockMvc
        .perform(
            post("/api/v1/ai/chat")
                .header("Authorization", "Bearer " + ownerJwt)
                .contentType(MediaType.APPLICATION_JSON)
                .content(
                    "{\"prompt\":\"How can I reduce monthly cloud cost and handle 300% traffic spikes?\",\"projectId\":\"proj-campus-erp\"}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.blocks.length()").value(3));

    // 4. Malicious / invalid input validation -> 400 Bad Request
    mockMvc
        .perform(
            post("/api/v1/public/calculator/estimate")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"expectedUsers\":-50,\"peakRps\":0}"))
        .andExpect(status().isBadRequest());
  }

  private String login(String email, String password) throws Exception {
    String res =
        mockMvc
            .perform(
                post("/api/v1/auth/login")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}"))
            .andExpect(status().isOk())
            .andReturn()
            .getResponse()
            .getContentAsString();
    return String.valueOf(
        objectMapper.<Map<String, Object>>readValue(res, new TypeReference<>() {}).get("accessToken"));
  }
}
