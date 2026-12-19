package io.meghastra;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import io.meghastra.ai.InferenceService;
import io.meghastra.repository.webintel.WebsiteAiAnalysisRepository;
import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class WebsiteIntelligenceIntegrationTests {

  private static HttpServer mockCrawlerServer;
  private static HttpServer mockQwenServer;

  private static final AtomicBoolean modelAvailable = new AtomicBoolean(true);
  private static final AtomicBoolean triggerSchemaRepairOnce = new AtomicBoolean(false);
  private static final AtomicInteger qwenCompletionCalls = new AtomicInteger(0);

  @Autowired private MockMvc mockMvc;
  @Autowired private ObjectMapper objectMapper;
  @Autowired private WebsiteAiAnalysisRepository aiAnalysisRepository;

  @DynamicPropertySource
  static void registerMockEndpoints(DynamicPropertyRegistry registry) throws IOException {
    startMockServersIfNeeded();
    int crawlerPort = mockCrawlerServer.getAddress().getPort();
    int qwenPort = mockQwenServer.getAddress().getPort();
    registry.add("meghastra.website-intelligence.crawler-base-url", () -> "http://127.0.0.1:" + crawlerPort);
    registry.add("meghastra.ai.active-profile", () -> "LOCAL_DEV");
    registry.add("meghastra.ai.max-retries", () -> "1");
    registry.add("meghastra.ai.local-dev.endpoint", () -> "http://127.0.0.1:" + qwenPort);
  }

  @BeforeEach
  void resetFlags() {
    modelAvailable.set(true);
    triggerSchemaRepairOnce.set(false);
    qwenCompletionCalls.set(0);
  }

  @AfterAll
  static void stopMockServers() {
    if (mockCrawlerServer != null) mockCrawlerServer.stop(0);
    if (mockQwenServer != null) mockQwenServer.stop(0);
  }

  @Test
  void jsonSanitizerStripsQwenThinkBlocksAndMarkdownFences() {
    String raw =
        "<think>\nLet me inspect the observed headers first...\n</think>\n```json\n{\"classifications\":[\"SaaS\"],\"ok\":true}\n```";
    String extracted = InferenceService.extractJsonObjectString(raw);
    assertThat(extracted).isEqualTo("{\"classifications\":[\"SaaS\"],\"ok\":true}");
  }

  @Test
  void ssrfAndMalformedUrlsAreStrictlyBlockedBeforeCrawlerInvocation() throws Exception {
    // Unauthenticated call to org-scoped endpoint -> 401
    mockMvc
        .perform(
            post("/api/v1/website-intelligence/audits")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"url\":\"https://93.184.216.34/\"}"))
        .andExpect(status().isUnauthorized());

    String ownerJwt = login("owner@abes-demo.meghastra.local", "Demo@Meghastra2026!");

    List<String> forbiddenUrls =
        List.of(
            "http://127.0.0.1/admin",
            "http://localhost:8080/actuator/env",
            "http://169.254.169.254/latest/meta-data/iam/security-credentials/",
            "http://10.0.0.15/internal",
            "http://192.168.1.1/router",
            "http://100.64.0.1/cgnat",
            "file:///etc/passwd",
            "ftp://93.184.216.34/pub",
            "https://admin:secret@93.184.216.34/",
            "https://93.184.216.34:22/ssh",
            "");

    for (String badUrl : forbiddenUrls) {
      mockMvc
          .perform(
              post("/api/v1/website-intelligence/audits")
                  .header("Authorization", "Bearer " + ownerJwt)
                  .contentType(MediaType.APPLICATION_JSON)
                  .content(objectMapper.writeValueAsString(Map.of("url", badUrl, "async", false))))
          .andExpect(status().isBadRequest());
    }
  }

  @Test
  @SuppressWarnings("unchecked")
  void fullPipelineWithSchemaRepairConditionalQuestionnaireDeterministicCost20SectionsAndPdfExport()
      throws Exception {
    triggerSchemaRepairOnce.set(true);
    String architectJwt = login("architect@abes-demo.meghastra.local", "Demo@Meghastra2026!");

    // 1. Check dual-profile model status endpoints (authenticated + public)
    mockMvc
        .perform(get("/api/v1/public/website-intelligence/model-status"))
        .andExpect(status().isOk());

    String modelStatusRaw =
        mockMvc
            .perform(
                get("/api/v1/website-intelligence/model-status")
                    .header("Authorization", "Bearer " + architectJwt))
            .andExpect(status().isOk())
            .andReturn()
            .getResponse()
            .getContentAsString();
    Map<String, Object> modelStatus =
        objectMapper.readValue(modelStatusRaw, new TypeReference<>() {});
    assertThat(modelStatus.get("activeProfile")).isEqualTo("LOCAL_DEV");
    assertThat((Map<String, Object>) modelStatus.get("configuration"))
        .containsKeys("productionProfile", "localDevProfile");

    // 2. Start synchronous website audit (first Qwen call returns incomplete JSON -> repaired on retry!)
    String startRespRaw =
        mockMvc
            .perform(
                post("/api/v1/website-intelligence/audits")
                    .header("Authorization", "Bearer " + architectJwt)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(
                        "{\"url\":\"https://93.184.216.34/store\",\"maxPages\":3,\"async\":false,\"projectId\":\"proj-campus-erp\"}"))
            .andExpect(status().isOk())
            .andReturn()
            .getResponse()
            .getContentAsString();
    Map<String, Object> startStatus =
        objectMapper.readValue(startRespRaw, new TypeReference<>() {});
    String auditId = String.valueOf(startStatus.get("auditId"));
    assertThat(startStatus.get("status")).isEqualTo("AWAITING_QUESTIONNAIRE");
    // 2 completion calls prove initial malformed output triggered controlled repair retry!
    assertThat(qwenCompletionCalls.get()).isEqualTo(2);

    // 3. Inspect collected findings & repaired AI validation status
    String fullAuditRaw =
        mockMvc
            .perform(
                get("/api/v1/website-intelligence/audits/" + auditId)
                    .header("Authorization", "Bearer " + architectJwt))
            .andExpect(status().isOk())
            .andReturn()
            .getResponse()
            .getContentAsString();
    Map<String, Object> fullAudit =
        objectMapper.readValue(fullAuditRaw, new TypeReference<>() {});
    Map<String, Object> initialAi = (Map<String, Object>) fullAudit.get("initialAiAnalysis");
    assertThat(initialAi.get("validationStatus")).isEqualTo("REPAIRED");
    assertThat(((Number) initialAi.get("retryCount")).intValue()).isEqualTo(1);
    var savedInitialAi =
        aiAnalysisRepository
            .findFirstByAuditIdAndPhaseOrderByCreatedAtDesc(auditId, "INITIAL_AUDIT")
            .orElseThrow();
    assertThat(savedInitialAi.getRawModelOutput()).isNotBlank();

    // 4. Inspect adaptive questionnaire -> must contain conditional E-Commerce question because Stripe/Shopify observed!
    String qRaw =
        mockMvc
            .perform(
                get("/api/v1/website-intelligence/audits/" + auditId + "/questionnaire")
                    .header("Authorization", "Bearer " + architectJwt))
            .andExpect(status().isOk())
            .andReturn()
            .getResponse()
            .getContentAsString();
    Map<String, Object> questionnaire = objectMapper.readValue(qRaw, new TypeReference<>() {});
    List<Map<String, Object>> questions =
        (List<Map<String, Object>>) questionnaire.get("questions");
    assertThat(questions).extracting(q -> String.valueOf(q.get("id"))).contains("ecom_peak_multiplier");

    // 5. Submit operator questionnaire answers -> triggers Final Qwen Analysis + Deterministic Cost + 20-Section Report
    List<Map<String, Object>> answers =
        List.of(
            Map.of("id", "expected_daily_users", "value", "12000", "unknown", false),
            Map.of("id", "concurrent_users", "value", "1100", "unknown", false),
            Map.of("id", "peak_rps", "value", "450", "unknown", false),
            Map.of("id", "database_engine", "value", "PostgreSQL", "unknown", false),
            Map.of("id", "database_size_gb", "value", "550", "unknown", false),
            Map.of(
                "id",
                "data_residency",
                "value",
                "Yes — India (ap-south-1) Sovereign Residency",
                "unknown",
                false),
            Map.of("id", "ecom_peak_multiplier", "value", "5x flash-sale surge", "unknown", false));

    String reportRaw =
        mockMvc
            .perform(
                post("/api/v1/website-intelligence/audits/" + auditId + "/questionnaire/responses")
                    .header("Authorization", "Bearer " + architectJwt)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(Map.of("responses", answers))))
            .andExpect(status().isOk())
            .andReturn()
            .getResponse()
            .getContentAsString();
    Map<String, Object> report = objectMapper.readValue(reportRaw, new TypeReference<>() {});
    assertThat(report.get("reportStatus")).isEqualTo("COMPLETE");

    List<Map<String, Object>> sections = (List<Map<String, Object>>) report.get("sections");
    assertThat(sections).hasSize(20);
    assertThat(sections.get(0).get("number")).isEqualTo("01");
    assertThat(sections.get(19).get("number")).isEqualTo("20");

    Map<String, Object> detCost = (Map<String, Object>) report.get("deterministicCost");
    assertThat(detCost.get("sufficientEvidence")).isEqualTo(true);
    assertThat(((Number) detCost.get("estimatedMonthlyCostINR")).doubleValue()).isGreaterThan(0.0);
    assertThat(((Number) detCost.get("threeYearTcoINR")).longValue()).isGreaterThan(0L);
    assertThat(((Number) detCost.get("fiveYearTcoINR")).longValue())
        .isGreaterThan(((Number) detCost.get("threeYearTcoINR")).longValue());
    assertThat(detCost).containsKey("managedServicesBreakdown");

    // 5b. Verify Reverse Canonical IRM Architecture + per-component reasons + editable PUT
    Map<String, Object> reverseIrm = (Map<String, Object>) report.get("reverseIrm");
    assertThat(reverseIrm).isNotNull();
    List<Map<String, Object>> irmResources =
        (List<Map<String, Object>>) reverseIrm.get("resources");
    assertThat(irmResources).isNotEmpty();
    for (Map<String, Object> node : irmResources) {
      assertThat(String.valueOf(node.get("reason"))).isNotBlank();
    }
    assertThat(String.valueOf(reverseIrm.get("openTofuHcl"))).contains("resource \"meghastra_irm_");

    String editedIrmRaw =
        mockMvc
            .perform(
                put("/api/v1/website-intelligence/audits/" + auditId + "/architecture")
                    .header("Authorization", "Bearer " + architectJwt)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(
                        "{\"multiAz\":true,\"cacheEnabled\":false,\"autoscaling\":{\"predictivePrewarm\":true}}"))
            .andExpect(status().isOk())
            .andReturn()
            .getResponse()
            .getContentAsString();
    Map<String, Object> editedIrm = objectMapper.readValue(editedIrmRaw, new TypeReference<>() {});
    assertThat(editedIrm.get("cacheEnabled")).isEqualTo(false);
    List<Map<String, Object>> editedNodes = (List<Map<String, Object>>) editedIrm.get("resources");
    assertThat(editedNodes).noneMatch(n -> "cache".equals(n.get("category")));

    // 5c. Execute assessment-linked stress & failure simulations and verify persistence under auditId
    for (String preset : List.of("exam-day-spike", "traffic-10x", "database-failure", "az-failure", "storage-growth")) {
      String simRaw =
          mockMvc
              .perform(
                  post("/api/v1/website-intelligence/audits/" + auditId + "/simulations")
                      .header("Authorization", "Bearer " + architectJwt)
                      .contentType(MediaType.APPLICATION_JSON)
                      .content("{\"preset\":\"" + preset + "\"}"))
              .andExpect(status().isOk())
              .andReturn()
              .getResponse()
              .getContentAsString();
      Map<String, Object> simDto = objectMapper.readValue(simRaw, new TypeReference<>() {});
      assertThat(simDto.get("auditId")).isEqualTo(auditId);
      assertThat(simDto.get("provenance")).isEqualTo("SIMULATED_THEORETICAL_ESTIMATE");
    }

    String simListRaw =
        mockMvc
            .perform(
                get("/api/v1/website-intelligence/audits/" + auditId + "/simulations")
                    .header("Authorization", "Bearer " + architectJwt))
            .andExpect(status().isOk())
            .andReturn()
            .getResponse()
            .getContentAsString();
    List<Map<String, Object>> simList =
        objectMapper.readValue(simListRaw, new TypeReference<>() {});
    assertThat(simList.size()).isGreaterThanOrEqualTo(6);

    // 6. Download binary OpenPDF report and verify valid %PDF-1. header
    byte[] pdfBytes =
        mockMvc
            .perform(
                get("/api/v1/website-intelligence/audits/" + auditId + "/report/pdf")
                    .header("Authorization", "Bearer " + architectJwt))
            .andExpect(status().isOk())
            .andExpect(header().string("Content-Type", MediaType.APPLICATION_PDF_VALUE))
            .andReturn()
            .getResponse()
            .getContentAsByteArray();

    assertThat(pdfBytes.length).isGreaterThan(2000);
    String pdfHeader = new String(pdfBytes, 0, 5, StandardCharsets.US_ASCII);
    assertThat(pdfHeader).isEqualTo("%PDF-");
  }

  @Test
  @SuppressWarnings("unchecked")
  void unknownTrafficResponsesDoNotFabricateMonthlyCostsAndModelDowntimePreservesEvidence()
      throws Exception {
    String ownerJwt = login("owner@abes-demo.meghastra.local", "Demo@Meghastra2026!");

    // Part A: Simulate Qwen inference server offline -> crawl evidence & questionnaire MUST still be preserved!
    modelAvailable.set(false);
    String degradedStartRaw =
        mockMvc
            .perform(
                post("/api/v1/website-intelligence/audits")
                    .header("Authorization", "Bearer " + ownerJwt)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("{\"url\":\"https://93.184.216.34/docs\",\"maxPages\":2,\"async\":false}"))
            .andExpect(status().isOk())
            .andReturn()
            .getResponse()
            .getContentAsString();
    Map<String, Object> degradedStatus =
        objectMapper.readValue(degradedStartRaw, new TypeReference<>() {});
    String auditId = String.valueOf(degradedStatus.get("auditId"));
    assertThat(degradedStatus.get("status")).isEqualTo("FAILED_AI");

    // Verify collected crawl findings were NOT lost despite AI unavailability
    String findingsRaw =
        mockMvc
            .perform(
                get("/api/v1/website-intelligence/audits/" + auditId + "/findings")
                    .header("Authorization", "Bearer " + ownerJwt))
            .andExpect(status().isOk())
            .andReturn()
            .getResponse()
            .getContentAsString();
    Map<String, Object> findings = objectMapper.readValue(findingsRaw, new TypeReference<>() {});
    assertThat((List<?>) findings.get("pages")).isNotEmpty();
    assertThat((List<?>) findings.get("technologies")).isNotEmpty();

    // Bring Qwen back online and retry ONLY the AI stage -> transitions to AWAITING_QUESTIONNAIRE!
    modelAvailable.set(true);
    String retriedRaw =
        mockMvc
            .perform(
                post("/api/v1/website-intelligence/audits/" + auditId + "/analysis")
                    .header("Authorization", "Bearer " + ownerJwt))
            .andExpect(status().isOk())
            .andReturn()
            .getResponse()
            .getContentAsString();
    Map<String, Object> retried = objectMapper.readValue(retriedRaw, new TypeReference<>() {});
    assertThat(retried.get("status")).isEqualTo("AWAITING_QUESTIONNAIRE");

    // Part B: Submit ALL traffic questions marked UNKNOWN -> deterministic cost MUST NOT be invented!
    List<Map<String, Object>> unknownAnswers =
        List.of(
            Map.of("id", "expected_daily_users", "value", "", "unknown", true),
            Map.of("id", "concurrent_users", "value", "", "unknown", true),
            Map.of("id", "peak_rps", "value", "", "unknown", true));

    String reportRaw =
        mockMvc
            .perform(
                post("/api/v1/website-intelligence/audits/" + auditId + "/questionnaire/responses")
                    .header("Authorization", "Bearer " + ownerJwt)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(Map.of("responses", unknownAnswers))))
            .andExpect(status().isOk())
            .andReturn()
            .getResponse()
            .getContentAsString();
    Map<String, Object> report = objectMapper.readValue(reportRaw, new TypeReference<>() {});
    Map<String, Object> detCost = (Map<String, Object>) report.get("deterministicCost");
    assertThat(detCost.get("sufficientEvidence")).isEqualTo(false);
    assertThat(detCost).doesNotContainKey("estimatedMonthlyCostINR");
  }

  @Test
  void rbacAndCrossTenantAndAnonymousOwnershipIsolationAreStrictlyEnforced() throws Exception {
    String ownerAJwt = login("owner@abes-demo.meghastra.local", "Demo@Meghastra2026!");
    String viewerAJwt = login("viewer@abes-demo.meghastra.local", "Demo@Meghastra2026!");

    // VIEWER cannot initiate website audits
    mockMvc
        .perform(
            post("/api/v1/website-intelligence/audits")
                .header("Authorization", "Bearer " + viewerAJwt)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"url\":\"https://93.184.216.34/\",\"async\":false}"))
        .andExpect(status().isForbidden());

    // Create Org A audit
    String orgAAuditRaw =
        mockMvc
            .perform(
                post("/api/v1/website-intelligence/audits")
                    .header("Authorization", "Bearer " + ownerAJwt)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("{\"url\":\"https://93.184.216.34/org-a\",\"async\":false}"))
            .andExpect(status().isOk())
            .andReturn()
            .getResponse()
            .getContentAsString();
    String orgAAuditId =
        String.valueOf(
            objectMapper.<Map<String, Object>>readValue(orgAAuditRaw, new TypeReference<>() {}).get("auditId"));

    // VIEWER in Org A can read status, but CANNOT submit questionnaire responses
    mockMvc
        .perform(
            get("/api/v1/website-intelligence/audits/" + orgAAuditId + "/status")
                .header("Authorization", "Bearer " + viewerAJwt))
        .andExpect(status().isOk());
    mockMvc
        .perform(
            post("/api/v1/website-intelligence/audits/" + orgAAuditId + "/questionnaire/responses")
                .header("Authorization", "Bearer " + viewerAJwt)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"responses\":[]}"))
        .andExpect(status().isForbidden());

    // Register isolated Tenant B and verify 403 Forbidden across all Org A audit endpoints
    String regBRaw =
        mockMvc
            .perform(
                post("/api/v1/auth/register")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(
                        "{\"fullName\":\"Rohan Verma\",\"email\":\"rohan@isolated-org-b.io\",\"password\":\"IsolatedB#2026!\",\"organizationName\":\"Isolated Org B\"}"))
            .andExpect(status().isOk())
            .andReturn()
            .getResponse()
            .getContentAsString();
    String tenantBJwt =
        String.valueOf(
            objectMapper.<Map<String, Object>>readValue(regBRaw, new TypeReference<>() {}).get("accessToken"));

    mockMvc
        .perform(
            get("/api/v1/website-intelligence/audits/" + orgAAuditId)
                .header("Authorization", "Bearer " + tenantBJwt))
        .andExpect(status().isForbidden());
    mockMvc
        .perform(
            get("/api/v1/website-intelligence/audits/" + orgAAuditId + "/findings")
                .header("Authorization", "Bearer " + tenantBJwt))
        .andExpect(status().isForbidden());
    mockMvc
        .perform(
            get("/api/v1/website-intelligence/audits/" + orgAAuditId + "/report/pdf")
                .header("Authorization", "Bearer " + tenantBJwt))
        .andExpect(status().isForbidden());

    // Public anonymous audit ownership isolation
    String anonKeyA = "anon_visitor_alpha_9876543210";
    String anonKeyB = "anon_visitor_bravo_1234567890";
    String pubRaw =
        mockMvc
            .perform(
                post("/api/v1/public/website-intelligence/audits")
                    .header("X-Anonymous-Owner-Key", anonKeyA)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("{\"url\":\"https://93.184.216.34/public\",\"async\":false}"))
            .andExpect(status().isOk())
            .andReturn()
            .getResponse()
            .getContentAsString();
    String pubAuditId =
        String.valueOf(
            objectMapper.<Map<String, Object>>readValue(pubRaw, new TypeReference<>() {}).get("auditId"));

    mockMvc
        .perform(
            get("/api/v1/public/website-intelligence/audits/" + pubAuditId)
                .header("X-Anonymous-Owner-Key", anonKeyB))
        .andExpect(status().isForbidden());

    // OwnerKey-A can complete the full public no-login calculator workflow end-to-end
    mockMvc
        .perform(
            get("/api/v1/public/website-intelligence/audits/" + pubAuditId + "/status")
                .header("X-Anonymous-Owner-Key", anonKeyA))
        .andExpect(status().isOk());
    mockMvc
        .perform(
            get("/api/v1/public/website-intelligence/audits/" + pubAuditId + "/findings")
                .header("X-Anonymous-Owner-Key", anonKeyA))
        .andExpect(status().isOk());
    mockMvc
        .perform(
            get("/api/v1/public/website-intelligence/audits/" + pubAuditId + "/questionnaire")
                .header("X-Anonymous-Owner-Key", anonKeyA))
        .andExpect(status().isOk());
    mockMvc
        .perform(
            post("/api/v1/public/website-intelligence/audits/" + pubAuditId + "/questionnaire/responses")
                .header("X-Anonymous-Owner-Key", anonKeyA)
                .contentType(MediaType.APPLICATION_JSON)
                .content(
                    "{\"responses\":[{\"id\":\"expected_daily_users\",\"value\":\"4500\",\"unknown\":false},{\"id\":\"peak_rps\",\"value\":\"220\",\"unknown\":false}]}"))
        .andExpect(status().isOk());
    mockMvc
        .perform(
            get("/api/v1/public/website-intelligence/audits/" + pubAuditId + "/architecture")
                .header("X-Anonymous-Owner-Key", anonKeyA))
        .andExpect(status().isOk());
    mockMvc
        .perform(
            post("/api/v1/public/website-intelligence/audits/" + pubAuditId + "/simulations")
                .header("X-Anonymous-Owner-Key", anonKeyA)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"preset\":\"traffic-5x\"}"))
        .andExpect(status().isOk());
    mockMvc
        .perform(
            get("/api/v1/public/website-intelligence/audits/" + pubAuditId + "/report/pdf")
                .header("X-Anonymous-Owner-Key", anonKeyA))
        .andExpect(status().isOk())
        .andExpect(header().string("Content-Type", MediaType.APPLICATION_PDF_VALUE));
  }

  private String login(String email, String password) throws Exception {
    String resp =
        mockMvc
            .perform(
                post("/api/v1/auth/login")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(
                        objectMapper.writeValueAsString(
                            Map.of("email", email, "password", password))))
            .andExpect(status().isOk())
            .andReturn()
            .getResponse()
            .getContentAsString();
    Map<String, Object> parsed = objectMapper.readValue(resp, new TypeReference<>() {});
    return String.valueOf(parsed.get("accessToken"));
  }

  private static synchronized void startMockServersIfNeeded() throws IOException {
    if (mockCrawlerServer == null) {
      mockCrawlerServer = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
      mockCrawlerServer.createContext(
          "/api/audit",
          exchange -> {
            String json =
                """
                {
                  "audit_id": "mock-crawl-01",
                  "status": "COMPLETED",
                  "overview": {
                    "inputUrl": "https://93.184.216.34/store",
                    "normalizedUrl": "https://93.184.216.34/store",
                    "finalUrl": "https://93.184.216.34/store",
                    "hostname": "93.184.216.34",
                    "title": "Demo Commerce Storefront",
                    "metaDescription": "Sample e-commerce storefront for Website Intelligence testing",
                    "pagesCrawled": 2,
                    "internalLinksDiscovered": 14,
                    "externalLinksDiscovered": 3,
                    "robotsTxtPresent": true,
                    "sitemapPresent": true,
                    "complexityIndicators": {
                      "hasInteractiveForms": true,
                      "hasAuthRoutes": true,
                      "hasCommerceOrCheckoutRoutes": true,
                      "estimatedComplexityTier": "MODERATE_DYNAMIC"
                    }
                  },
                  "pages": [
                    {
                      "url": "https://93.184.216.34/store",
                      "final_url": "https://93.184.216.34/store",
                      "depth": 0,
                      "status_code": 200,
                      "title": "Demo Commerce Storefront",
                      "meta_description": "Storefront",
                      "html_bytes": 42800,
                      "ttfb_ms": 112.4,
                      "response_time_ms": 218.7,
                      "script_count": 9,
                      "stylesheet_count": 3,
                      "image_count": 12,
                      "form_count": 2
                    }
                  ],
                  "technologies": [
                    {
                      "name": "Next.js",
                      "category": "Frontend Framework",
                      "classification": "OBSERVED",
                      "confidence": 0.98,
                      "evidence": [{"source": "html_dom", "detail": "#__NEXT_DATA__ script payload"}]
                    },
                    {
                      "name": "Stripe",
                      "category": "Payment Integration",
                      "classification": "OBSERVED",
                      "confidence": 0.99,
                      "evidence": [{"source": "script_src", "detail": "https://js.stripe.com/v3/"}]
                    }
                  ],
                  "hosting": {
                    "hostname": "93.184.216.34",
                    "resolved_ips": ["93.184.216.34"],
                    "dns_records": {"A": ["93.184.216.34"], "NS": ["ns1.example.net"]},
                    "http_protocol": "HTTP/2",
                    "server_header": "cloudflare",
                    "cdn_detected": true,
                    "cdn_provider": "Cloudflare",
                    "compression": "br",
                    "cache_control": "public, max-age=3600",
                    "hosting_indicators": [{"provider": "Cloudflare Edge", "classification": "OBSERVED"}],
                    "tls_certificate": {"valid": true, "protocol": "TLSv1.3", "daysUntilExpiry": 74}
                  },
                  "performance": {
                    "measurement_environment": "Test Passive Socket Probe",
                    "dns_lookup_ms": 14.2,
                    "tcp_connect_ms": 28.5,
                    "tls_handshake_ms": 39.1,
                    "ttfb_ms": 112.4,
                    "total_response_ms": 218.7,
                    "html_transfer_bytes": 42800,
                    "sampled_js_bytes": 184000,
                    "sampled_css_bytes": 32000,
                    "sampled_image_bytes": 210000,
                    "total_resource_references": 24,
                    "compression_enabled": true,
                    "caching_configured": true,
                    "lighthouse": {"available": false, "reason": "Headless Lighthouse disabled in unit test"}
                  },
                  "security": {
                    "https_available": true,
                    "redirected_to_https": true,
                    "tls_certificate_valid": true,
                    "hsts_present": true,
                    "csp_present": false,
                    "x_content_type_options_nosniff": true,
                    "referrer_policy_present": true,
                    "permissions_policy_present": false,
                    "mixed_content_detected": false,
                    "passive_header_hygiene_pct": 60,
                    "missing_recommended_headers": ["Content-Security-Policy", "Permissions-Policy"],
                    "observed_cookies": []
                  },
                  "normalizedEvidence": [
                    {
                      "parameter": "cdn_detected",
                      "value": true,
                      "classification": "OBSERVED",
                      "confidence": 0.99,
                      "collectionMethod": "http_response_headers",
                      "evidence": [{"source": "header:cf-ray", "detail": "Cloudflare Ray ID"}],
                      "measuredAt": "2026-12-19T15:00:00Z"
                    },
                    {
                      "parameter": "daily_active_users",
                      "value": null,
                      "classification": "UNKNOWN",
                      "confidence": 0.0,
                      "collectionMethod": "unobservable_external_probe",
                      "evidence": [{"source": "boundary", "detail": "Traffic requires user input"}],
                      "measuredAt": "2026-12-19T15:00:00Z"
                    }
                  ],
                  "stageTimingsMs": {
                    "urlValidationMs": 8,
                    "crawlingMs": 145,
                    "technologyDetectionMs": 12,
                    "hostingIntelligenceMs": 38,
                    "performanceAnalysisMs": 64,
                    "securityAuditMs": 9,
                    "evidenceNormalizationMs": 5
                  }
                }
                """;
            sendJson(exchange, 200, json);
          });
      mockCrawlerServer.start();
    }

    if (mockQwenServer == null) {
      mockQwenServer = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
      mockQwenServer.createContext(
          "/health",
          exchange -> {
            if (modelAvailable.get()) {
              sendJson(exchange, 200, "{\"status\":\"ok\"}");
            } else {
              sendJson(exchange, 503, "{\"status\":\"loading_or_offline\"}");
            }
          });
      mockQwenServer.createContext(
          "/v1/chat/completions",
          exchange -> {
            if (!modelAvailable.get()) {
              sendJson(exchange, 503, "{\"error\":\"Model unavailable\"}");
              return;
            }
            String reqBody =
                new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
            int callNum = qwenCompletionCalls.incrementAndGet();

            if (triggerSchemaRepairOnce.compareAndSet(true, false)) {
              // Intentionally omit required schema keys on attempt 0 to test controlled repair retry!
              String malformed =
                  """
                  {
                    "choices": [{"message": {"content": "<think>checking...</think>{\\"classifications\\": [\\"E-commerce\\"]}"}}],
                    "usage": {"prompt_tokens": 120, "completion_tokens": 18}
                  }
                  """;
              sendJson(exchange, 200, malformed);
              return;
            }

            boolean isFinalStage = reqBody.contains("executiveSummary");
            String assistantContent;
            if (!isFinalStage) {
              assistantContent =
                  """
                  {
                    "classifications": ["E-commerce", "Dynamic website"],
                    "technologyInterpretation": "Next.js SSR/ISR storefront with Stripe client SDK observed in DOM.",
                    "hostingInterpretation": "Cloudflare CDN edge observed; origin compute/database remain behind edge proxy (UNKNOWN).",
                    "performanceInterpretation": "TTFB 112.4 ms with Brotli compression enabled; JS bundle sample is 184 KB.",
                    "securityInterpretation": "TLS 1.3 and HSTS present, but Content-Security-Policy and Permissions-Policy are missing.",
                    "infrastructureRequirements": {
                      "compute": "Stateless Node/Next.js container or VM tier behind load balancer",
                      "storage": "Object storage for product catalog media",
                      "database": "ACID relational database for orders (engine UNKNOWN until questionnaire)",
                      "networking": "Private VPC subnet for app and DB tiers",
                      "cdn": "Keep Cloudflare CDN for static & ISR edge caching",
                      "caching": "Managed Redis for cart/session state",
                      "loadBalancing": "Multi-AZ L7 ALB with health checks",
                      "monitoring": "OpenTelemetry APM + checkout latency SLO alerts",
                      "backups": "Automated daily snapshots + PITR for transactional data",
                      "availability": "Multi-AZ active-active app tier",
                      "security": "Enforce strict CSP headers for Stripe checkout scripts"
                    },
                    "missingInformation": ["Daily active users", "Peak checkout RPS", "Primary database engine & storage size"],
                    "suggestedQuestions": [
                      {"id": "ai_redis_cache", "question": "Do you currently run a dedicated Redis session/cart cache?", "whyAsked": "Impacts database read offload during checkout bursts."}
                    ]
                  }
                  """;
            } else {
              assistantContent =
                  """
                  {
                    "executiveSummary": "Observed Next.js + Stripe storefront behind Cloudflare edge combined with operator-reported workload requires Multi-AZ stateless compute and ACID PostgreSQL with PITR.",
                    "architectureCharacteristics": "Edge-cached hybrid SSR/static frontend decoupling static assets from transactional checkout APIs.",
                    "workloadCharacteristics": "Burst-sensitive commerce traffic requiring horizontal scale-out and connection pooling.",
                    "infrastructureRecommendations": [
                      {
                        "domain": "Compute & Autoscaling",
                        "recommendation": "Deploy stateless Next.js nodes with 70% target CPU autoscaling and pre-warmed minimum floor.",
                        "reasoning": "Prevents 1-hour cold VM provisioning lag during flash sales.",
                        "supportingEvidence": "Next.js + Stripe observed; flash-sale multiplier reported in questionnaire.",
                        "confidence": 0.92,
                        "assumptions": "Stateless session handling via external store.",
                        "tradeOffs": "Higher baseline floor increases idle off-peak compute spend.",
                        "alternatives": "Managed container PaaS with faster sub-minute pod startup."
                      }
                    ],
                    "scalabilityAssessment": " Edge absorbs static asset spikes while origin compute scales horizontally; relational write locks remain the primary scaling ceiling.",
                    "potentialBottlenecks": ["Database connection exhaustion during flash-sale checkout", "184 KB sampled JS bundle blocking mobile main thread"],
                    "infrastructureRisks": ["Missing Content-Security-Policy header on payment storefront", "Single-region origin behind global CDN"],
                    "alternativeArchitectures": ["Managed PaaS containers + Serverless Postgres", "Reserved IaaS cluster with PgBouncer + Read Replica"],
                    "assumptionsAndLimitations": ["Origin CPU/RAM utilization cannot be observed externally", "Cost projections rely strictly on deterministic rate-card math when traffic inputs are provided"]
                  }
                  """;
            }

            String escaped =
                assistantContent
                    .replace("\\", "\\\\")
                    .replace("\"", "\\\"")
                    .replace("\n", "\\n")
                    .replace("\r", "");
            String openAiEnvelope =
                "{\"choices\":[{\"message\":{\"content\":\""
                    + escaped
                    + "\"}}],\"usage\":{\"prompt_tokens\":310,\"completion_tokens\":240}}";
            sendJson(exchange, 200, openAiEnvelope);
          });
      mockQwenServer.start();
    }
  }

  private static void sendJson(HttpExchange exchange, int status, String body) throws IOException {
    byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
    exchange.getResponseHeaders().set("Content-Type", "application/json; charset=utf-8");
    exchange.getResponseHeaders().set("Connection", "close");
    exchange.sendResponseHeaders(status, bytes.length);
    try (OutputStream os = exchange.getResponseBody()) {
      os.write(bytes);
    }
  }
}
