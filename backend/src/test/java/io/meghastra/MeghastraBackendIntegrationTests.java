package io.meghastra;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.List;
import java.util.Map;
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
class MeghastraBackendIntegrationTests {

  @Autowired private MockMvc mockMvc;
  @Autowired private ObjectMapper objectMapper;

  @Test
  void publicCalculatorWorksWithoutAuthAndBlocksOrgDataExposure() throws Exception {
    mockMvc
        .perform(get("/health"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.status").value("UP"));

    mockMvc
        .perform(
            post("/api/estimate")
                .contentType(MediaType.APPLICATION_JSON)
                .content(
                    "{\"applicationName\":\"Campus ERP\",\"expectedUsers\":6500,\"peakRps\":420,\"storageGB\":800,\"monthlyDataTransferGB\":1200}"))
        .andExpect(status().isOk())
        .andExpect(header().exists("X-RateLimit-Limit"))
        .andExpect(jsonPath("$.recommendedServiceModel").value("PaaS"))
        .andExpect(jsonPath("$.options.length()").value(5));

    // Unauthenticated callers must NEVER access organization endpoints
    mockMvc.perform(get("/api/v1/organizations/current")).andExpect(status().isUnauthorized());
  }

  @Test
  void anonymousScenarioOwnershipRevocableShareAndTransferOnRegistration() throws Exception {
    String anonKeyA = "anon-owner-secret-key-alpha-123456";
    String anonKeyB = "anon-owner-secret-key-bravo-987654";

    String createRes =
        mockMvc
            .perform(
                post("/api/public/scenarios")
                    .header("X-Anonymous-Owner-Key", anonKeyA)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(
                        "{\"name\":\"Pre-Signup E-Commerce Burst\",\"recommendedModel\":\"IaaS\",\"deploymentModel\":\"Public Cloud\",\"estimatedMonthlyInr\":33824,\"workloadJson\":\"{\\\"expectedUsers\\\":45000}\"}"))
            .andExpect(status().isOk())
            .andReturn()
            .getResponse()
            .getContentAsString();

    Map<String, Object> created = objectMapper.readValue(createRes, new TypeReference<>() {});
    String scenarioId = String.valueOf(created.get("id"));

    // Anonymous User B cannot see or delete User A's scenarios
    String listB =
        mockMvc
            .perform(get("/api/public/scenarios").header("X-Anonymous-Owner-Key", anonKeyB))
            .andExpect(status().isOk())
            .andReturn()
            .getResponse()
            .getContentAsString();
    List<?> bItems = objectMapper.readValue(listB, List.class);
    assertThat(bItems).isEmpty();

    mockMvc
        .perform(
            delete("/api/public/scenarios/" + scenarioId).header("X-Anonymous-Owner-Key", anonKeyB))
        .andExpect(status().isForbidden());

    // Create revocable share link -> accessible publicly -> revoke -> 410 Gone
    String shareRes =
        mockMvc
            .perform(
                post("/api/public/scenarios/" + scenarioId + "/share")
                    .header("X-Anonymous-Owner-Key", anonKeyA))
            .andExpect(status().isOk())
            .andReturn()
            .getResponse()
            .getContentAsString();
    String shareToken =
        String.valueOf(
            objectMapper.<Map<String, Object>>readValue(shareRes, new TypeReference<>() {}).get("shareToken"));

    mockMvc
        .perform(get("/api/public/shared/" + shareToken))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.name").value("Pre-Signup E-Commerce Burst"));

    mockMvc
        .perform(
            post("/api/public/scenarios/" + scenarioId + "/revoke")
                .header("X-Anonymous-Owner-Key", anonKeyA))
        .andExpect(status().isOk());

    mockMvc.perform(get("/api/public/shared/" + shareToken)).andExpect(status().isGone());

    // Register new account and transfer anonymous scenarios into authenticated workspace
    String regRes =
        mockMvc
            .perform(
                post("/api/v1/auth/register")
                    .header("X-Anonymous-Owner-Key", anonKeyA)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(
                        "{\"fullName\":\"Kiran Rao\",\"email\":\"kiran@startup.io\",\"password\":\"StrongPass#2026\",\"organizationName\":\"Startup Cloud Labs\"}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.transferredScenariosCount").value(1))
            .andReturn()
            .getResponse()
            .getContentAsString();

    Map<String, Object> session = objectMapper.readValue(regRes, new TypeReference<>() {});
    String accessToken = String.valueOf(session.get("accessToken"));
    String refreshToken = String.valueOf(session.get("refreshToken"));

    // Transferred scenario now appears inside authenticated organization scenarios
    mockMvc
        .perform(get("/api/v1/scenarios").header("Authorization", "Bearer " + accessToken))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$[0].name").value("Pre-Signup E-Commerce Burst"));

    // Refresh token rotation: first refresh succeeds, replaying old refresh token fails with 401
    String rotatedRes =
        mockMvc
            .perform(
                post("/api/v1/auth/refresh")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("{\"refreshToken\":\"" + refreshToken + "\"}"))
            .andExpect(status().isOk())
            .andReturn()
            .getResponse()
            .getContentAsString();
    Map<String, Object> rotated = objectMapper.readValue(rotatedRes, new TypeReference<>() {});
    assertThat(rotated.get("refreshToken")).isNotEqualTo(refreshToken);

    mockMvc
        .perform(
            post("/api/v1/auth/refresh")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"refreshToken\":\"" + refreshToken + "\"}"))
        .andExpect(status().isUnauthorized());
  }

  @Test
  void abesDemoRolesEnforceRbacAndPasswordResetWorks() throws Exception {
    // Login as ABES Demo Viewer -> read org succeeds, write department & execute operation blocked (403)
    String viewerLogin =
        mockMvc
            .perform(
                post("/api/v1/auth/login")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(
                        "{\"email\":\"viewer@abes-demo.meghastra.local\",\"password\":\"Demo@Meghastra2026!\"}"))
            .andExpect(status().isOk())
            .andReturn()
            .getResponse()
            .getContentAsString();
    String viewerJwt =
        String.valueOf(
            objectMapper.<Map<String, Object>>readValue(viewerLogin, new TypeReference<>() {}).get("accessToken"));

    mockMvc
        .perform(
            get("/api/v1/organizations/current").header("Authorization", "Bearer " + viewerJwt))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.organization.demo").value(true))
        .andExpect(jsonPath("$.departments.length()").value(5));

    mockMvc
        .perform(
            post("/api/v1/operations/execute")
                .header("Authorization", "Bearer " + viewerJwt)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"title\":\"Scale compute\",\"target\":\"asg-01\"}"))
        .andExpect(status().isForbidden());

    // Login as ABES Demo Cloud Architect -> execute operation succeeds
    String archLogin =
        mockMvc
            .perform(
                post("/api/v1/auth/login")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(
                        "{\"email\":\"architect@abes-demo.meghastra.local\",\"password\":\"Demo@Meghastra2026!\"}"))
            .andExpect(status().isOk())
            .andReturn()
            .getResponse()
            .getContentAsString();
    String archJwt =
        String.valueOf(
            objectMapper.<Map<String, Object>>readValue(archLogin, new TypeReference<>() {}).get("accessToken"));

    mockMvc
        .perform(
            post("/api/v1/operations/execute")
                .header("Authorization", "Bearer " + archJwt)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"title\":\"Apply 07:00 Pre-warm\",\"target\":\"asg-01\"}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.status").value("EXECUTED_IN_SANDBOX"));

    // Forgot & reset password flow
    String forgotRes =
        mockMvc
            .perform(
                post("/api/v1/auth/forgot-password")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("{\"email\":\"developer@abes-demo.meghastra.local\"}"))
            .andExpect(status().isOk())
            .andReturn()
            .getResponse()
            .getContentAsString();
    String resetToken =
        String.valueOf(
            objectMapper.<Map<String, Object>>readValue(forgotRes, new TypeReference<>() {}).get("demoResetToken"));

    mockMvc
        .perform(
            post("/api/v1/auth/reset-password")
                .contentType(MediaType.APPLICATION_JSON)
                .content(
                    "{\"resetToken\":\"" + resetToken + "\",\"newPassword\":\"UpdatedDev#2026!\"}"))
        .andExpect(status().isOk());

    mockMvc
        .perform(
            post("/api/v1/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(
                    "{\"email\":\"developer@abes-demo.meghastra.local\",\"password\":\"UpdatedDev#2026!\"}"))
        .andExpect(status().isOk());
  }
}
