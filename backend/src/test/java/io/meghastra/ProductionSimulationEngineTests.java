package io.meghastra;

import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sun.net.httpserver.HttpServer;
import io.meghastra.domain.sim.SimulationJobEntity;
import io.meghastra.repository.sim.SimulationJobRepository;
import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicBoolean;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.actuate.observability.AutoConfigureObservability;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@AutoConfigureObservability
@ActiveProfiles("test")
class ProductionSimulationEngineTests {

  private static HttpServer mockQwenServer;
  private static final AtomicBoolean qwenUp = new AtomicBoolean(true);

  @LocalServerPort private int serverPort;
  @Autowired private TestRestTemplate rest;
  @Autowired private ObjectMapper objectMapper;
  @Autowired private SimulationJobRepository jobRepository;

  @DynamicPropertySource
  static void configureTestEndpoints(DynamicPropertyRegistry registry) throws IOException {
    if (mockQwenServer == null) {
      mockQwenServer = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
      mockQwenServer.createContext(
          "/health",
          ex -> {
            byte[] hb =
                (qwenUp.get() ? "{\"status\":\"ok\"}" : "{\"status\":\"offline\"}")
                    .getBytes(StandardCharsets.UTF_8);
            ex.getResponseHeaders().set("Content-Type", "application/json");
            ex.sendResponseHeaders(qwenUp.get() ? 200 : 503, hb.length);
            try (OutputStream os = ex.getResponseBody()) {
              os.write(hb);
            }
          });
      mockQwenServer.createContext(
          "/v1/chat/completions",
          ex -> {
            if (!qwenUp.get()) {
              byte[] err = "{\"error\":\"model offline\"}".getBytes(StandardCharsets.UTF_8);
              ex.sendResponseHeaders(503, err.length);
              try (OutputStream os = ex.getResponseBody()) {
                os.write(err);
              }
              return;
            }
            String content =
                """
                {
                  "summary": "Verified simulation indicates connection pool pressure above 80% RPS capacity while Redis cache mitigates read spikes.",
                  "detected_bottlenecks": ["Primary relational connection pool nearing saturation under burst concurrency"],
                  "evidence": ["SIMULATED_THEORETICAL_ESTIMATE P95 latency and DB pool metrics verified"],
                  "recommendations": ["Enable PgBouncer transaction pooling", "Maintain minimum 2 pre-warmed compute replicas"],
                  "cost_impact": {"baselineMonthlyINR": 18200, "optimizationNote": "1-year reserved instances reduce compute spend by 40%"},
                  "performance_tradeoffs": ["Pre-warmed replicas add off-peak compute spend in exchange for zero 1-hour cold VM boot lag"],
                  "confidence": "HIGH (90%)",
                  "limitations": ["Theoretical G/G/c queueing model; validate staging endpoints via Mode B Grafana k6"]
                }
                """;
            String escaped =
                content
                    .replace("\\", "\\\\")
                    .replace("\"", "\\\"")
                    .replace("\n", "\\n")
                    .replace("\r", "");
            byte[] body =
                ("{\"choices\":[{\"message\":{\"content\":\""
                        + escaped
                        + "\"}}],\"usage\":{\"prompt_tokens\":220,\"completion_tokens\":160}}")
                    .getBytes(StandardCharsets.UTF_8);
            ex.getResponseHeaders().set("Content-Type", "application/json");
            ex.sendResponseHeaders(200, body.length);
            try (OutputStream os = ex.getResponseBody()) {
              os.write(body);
            }
          });
      mockQwenServer.start();
    }
    int qPort = mockQwenServer.getAddress().getPort();
    registry.add("meghastra.ai.active-profile", () -> "LOCAL_DEV");
    registry.add("meghastra.ai.max-retries", () -> "0");
    registry.add("meghastra.ai.local-dev.endpoint", () -> "http://127.0.0.1:" + qPort);
    registry.add(
        "meghastra.security.cors-allowed-origins",
        () -> "http://localhost:*,http://127.0.0.1:*,https://app.meghastra.example");
  }

  @BeforeEach
  void resetQwenState() {
    qwenUp.set(true);
  }

  @AfterAll
  static void shutdownMockQwen() {
    if (mockQwenServer != null) {
      mockQwenServer.stop(0);
    }
  }

  @Test
  void eightBuiltInWorkloadProfilesAndCustomizationAreVerified() throws Exception {
    ResponseEntity<String> res =
        rest.getForEntity(url("/api/v1/public/simulations/profiles"), String.class);
    assertThat(res.getStatusCode()).isEqualTo(HttpStatus.OK);
    List<Map<String, Object>> profiles =
        objectMapper.readValue(res.getBody(), new TypeReference<>() {});
    assertThat(profiles).hasSizeGreaterThanOrEqualTo(8);

    List<String> codes = profiles.stream().map(p -> String.valueOf(p.get("profileCode"))).toList();
    assertThat(codes)
        .contains(
            "college-erp",
            "ecommerce",
            "food-delivery",
            "saas",
            "social-media",
            "video-streaming",
            "ai-ml",
            "cms");

    // Verify e-commerce payment safety disclaimer & video-streaming HTTP-only disclaimer
    Map<String, Object> ecom =
        profiles.stream()
            .filter(p -> "ecommerce".equals(p.get("profileCode")))
            .findFirst()
            .orElseThrow();
    assertThat(String.valueOf(ecom.get("disclaimer"))).containsIgnoringCase("Never sends real payment");

    Map<String, Object> video =
        profiles.stream()
            .filter(p -> "video-streaming".equals(p.get("profileCode")))
            .findFirst()
            .orElseThrow();
    assertThat(String.valueOf(video.get("disclaimer"))).containsIgnoringCase("decoder buffering");

    // Customize profile without mutating built-in defaults
    HttpHeaders hdrs = jsonHeaders();
    ResponseEntity<String> custRes =
        rest.exchange(
            url("/api/v1/public/simulations/profiles/college-erp"),
            HttpMethod.PUT,
            new HttpEntity<>(Map.of("cacheHitRatioPct", 81.5, "displayName", "ABES Custom ERP"), hdrs),
            String.class);
    assertThat(custRes.getStatusCode()).isEqualTo(HttpStatus.OK);
    Map<String, Object> cust = objectMapper.readValue(custRes.getBody(), new TypeReference<>() {});
    assertThat(cust.get("parameterSource")).isEqualTo("USER_CUSTOMIZED");
    assertThat(((Number) cust.get("cacheHitRatioPct")).doubleValue()).isEqualTo(81.5);
  }

  @Test
  @SuppressWarnings("unchecked")
  void modeATheoreticalSimulationBottleneckDetectionAndPersistenceWork() throws Exception {
    String ownerKey = "anon_sim_tester_alpha_1234567890";
    HttpHeaders hdrs = publicHeaders(ownerKey);

    Map<String, Object> payload =
        Map.of(
            "simulationMode",
            "THEORETICAL",
            "profileCode",
            "college-erp",
            "trafficParams",
            Map.of(
                "virtualUsers", 1800,
                "expectedUsers", 12000,
                "targetRps", 1450,
                "durationSec", 60,
                "burstIntensity", 1.5),
            "irmConfig",
            Map.of(
                "provider", "aws",
                "serviceModel", "PaaS",
                "instanceTier", "small",
                "instances", 2,
                "autoscalingEnabled", false,
                "cacheEnabled", false,
                "cdnEnabled", false,
                "multiAz", false,
                "storageGB", 500));

    ResponseEntity<String> createRes =
        rest.postForEntity(
            url("/api/v1/public/simulations/jobs"), new HttpEntity<>(payload, hdrs), String.class);
    assertThat(createRes.getStatusCode()).isEqualTo(HttpStatus.OK);

    Map<String, Object> job = objectMapper.readValue(createRes.getBody(), new TypeReference<>() {});
    assertThat(job.get("status")).isEqualTo("COMPLETED");
    assertThat(job.get("provenance")).isEqualTo("SIMULATED_THEORETICAL_ESTIMATE");

    Map<String, Object> results = (Map<String, Object>) job.get("results");
    assertThat(results.get("provenance")).isEqualTo("SIMULATED_THEORETICAL_ESTIMATE");
    double p50 = ((Number) results.get("p50LatencyMs")).doubleValue();
    double p90 = ((Number) results.get("p90LatencyMs")).doubleValue();
    double p95 = ((Number) results.get("p95LatencyMs")).doubleValue();
    double p99 = ((Number) results.get("p99LatencyMs")).doubleValue();
    assertThat(p50).isLessThanOrEqualTo(p90);
    assertThat(p90).isLessThanOrEqualTo(p95);
    assertThat(p95).isLessThanOrEqualTo(p99);

    // High load + cache disabled + CDN disabled + small 2 nodes must trigger multiple deterministic bottlenecks!
    List<Map<String, Object>> bottlenecks = (List<Map<String, Object>>) job.get("bottlenecks");
    assertThat(bottlenecks).isNotEmpty();
    List<String> categories =
        bottlenecks.stream().map(b -> String.valueOf(b.get("category"))).toList();
    assertThat(categories).contains("COMPUTE", "DATABASE", "CACHE");

    // Verify reload persistence by jobId
    String jobId = String.valueOf(job.get("jobId"));
    ResponseEntity<String> reloadRes =
        rest.exchange(
            url("/api/v1/public/simulations/jobs/" + jobId),
            HttpMethod.GET,
            new HttpEntity<>(hdrs),
            String.class);
    assertThat(reloadRes.getStatusCode()).isEqualTo(HttpStatus.OK);
    Map<String, Object> reloaded =
        objectMapper.readValue(reloadRes.getBody(), new TypeReference<>() {});
    assertThat(reloaded.get("jobId")).isEqualTo(jobId);
  }

  @Test
  @SuppressWarnings("unchecked")
  void multiCloudComparisonLiveCostRecalculationAndAllTwelveWhatIfPresetsWork() throws Exception {
    String ownerKey = "anon_multicloud_tester_1234567890";
    HttpHeaders hdrs = publicHeaders(ownerKey);

    ResponseEntity<String> cmpRes =
        rest.postForEntity(
            url("/api/v1/public/simulations/comparisons"),
            new HttpEntity<>(
                Map.of(
                    "profileCode", "ecommerce",
                    "saveComparison", true,
                    "trafficParams", Map.of("virtualUsers", 600, "targetRps", 420, "expectedUsers", 9000)),
                hdrs),
            String.class);
    assertThat(cmpRes.getStatusCode()).isEqualTo(HttpStatus.OK);
    Map<String, Object> cmp = objectMapper.readValue(cmpRes.getBody(), new TypeReference<>() {});
    assertThat(cmp.get("identicalWorkloadGuaranteed")).isEqualTo(true);
    assertThat(cmp.get("comparisonId")).isNotNull();
    List<Map<String, Object>> configs = (List<Map<String, Object>>) cmp.get("configurations");
    assertThat(configs).hasSize(4);

    // Verify immediate cost recalculation when instances or pricingModel changes
    ResponseEntity<String> costBaseRes =
        rest.postForEntity(
            url("/api/v1/public/simulations/cost-recalculate"),
            new HttpEntity<>(
                Map.of(
                    "provider", "aws",
                    "serviceModel", "IaaS",
                    "pricingModel", "ON_DEMAND",
                    "instanceTier", "medium",
                    "instances", 2,
                    "storageGB", 400),
                hdrs),
            String.class);
    ResponseEntity<String> costScaledRes =
        rest.postForEntity(
            url("/api/v1/public/simulations/cost-recalculate"),
            new HttpEntity<>(
                Map.of(
                    "provider", "aws",
                    "serviceModel", "IaaS",
                    "pricingModel", "ON_DEMAND",
                    "instanceTier", "medium",
                    "instances", 6,
                    "storageGB", 400),
                hdrs),
            String.class);
    ResponseEntity<String> costReservedRes =
        rest.postForEntity(
            url("/api/v1/public/simulations/cost-recalculate"),
            new HttpEntity<>(
                Map.of(
                    "provider", "aws",
                    "serviceModel", "IaaS",
                    "pricingModel", "RESERVED_1YR",
                    "instanceTier", "medium",
                    "instances", 6,
                    "storageGB", 400),
                hdrs),
            String.class);

    long m2 =
        ((Number)
                objectMapper
                    .<Map<String, Object>>readValue(costBaseRes.getBody(), new TypeReference<>() {})
                    .get("totalMonthlyINR"))
            .longValue();
    long m6 =
        ((Number)
                objectMapper
                    .<Map<String, Object>>readValue(
                        costScaledRes.getBody(), new TypeReference<>() {})
                    .get("totalMonthlyINR"))
            .longValue();
    long m6Res =
        ((Number)
                objectMapper
                    .<Map<String, Object>>readValue(
                        costReservedRes.getBody(), new TypeReference<>() {})
                    .get("totalMonthlyINR"))
            .longValue();
    assertThat(m6).isGreaterThan(m2);
    assertThat(m6Res).isLessThan(m6);

    // Verify What-If presets
    for (String preset :
        List.of(
            "double-traffic",
            "5x-traffic",
            "10x-traffic",
            "20x-traffic",
            "database-failure",
            "az-failure",
            "storage-growth",
            "geo-expansion",
            "cache-disabled",
            "autoscaling-disabled",
            "instance-failure",
            "baseline")) {
      ResponseEntity<String> wiRes =
          rest.postForEntity(
              url("/api/v1/public/simulations/what-if"),
              new HttpEntity<>(
                  Map.of(
                      "preset", preset,
                      "profileCode", "college-erp",
                      "trafficParams", Map.of("virtualUsers", 300, "targetRps", 240),
                      "irmConfig", Map.of("instances", 3, "instanceTier", "medium")),
                  hdrs),
              String.class);
      assertThat(wiRes.getStatusCode()).isEqualTo(HttpStatus.OK);
    }
  }

  @Test
  void ssrfTargetOwnershipRbacAndCrossTenantSecurityGatesAreStrictlyEnforced() throws Exception {
    String anonKeyA = "anon_sec_visitor_alpha_1234567890";
    String anonKeyB = "anon_sec_visitor_bravo_0987654321";

    // 1. Public anonymous visitor CANNOT load-test external third-party domains (403 Forbidden!)
    ResponseEntity<String> pubExtBlock =
        rest.postForEntity(
            url("/api/v1/public/simulations/jobs"),
            new HttpEntity<>(
                Map.of(
                    "simulationMode", "REAL_HTTP_K6",
                    "targetUrl", "https://erp.abes.ac.in",
                    "trafficParams", Map.of("virtualUsers", 5, "targetRps", 10, "durationSec", 6)),
                publicHeaders(anonKeyA)),
            String.class);
    assertThat(pubExtBlock.getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);

    // 2. Authenticate Org A Owner & Viewer
    String ownerAJwt = login("owner@abes-demo.meghastra.local", "Demo@Meghastra2026!");
    String viewerAJwt = login("viewer@abes-demo.meghastra.local", "Demo@Meghastra2026!");

    // 3. VIEWER cannot initiate simulations (403 Forbidden)
    ResponseEntity<String> viewerBlock =
        rest.postForEntity(
            url("/api/v1/simulations/jobs"),
            new HttpEntity<>(Map.of("simulationMode", "THEORETICAL"), bearerHeaders(viewerAJwt)),
            String.class);
    assertThat(viewerBlock.getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);

    // 4. SSRF blocking against cloud metadata, loopback DB port, and RFC1918 private IPs (400 Bad Request)
    for (String ssrfTarget :
        List.of(
            "http://169.254.169.254/latest/meta-data/",
            "http://10.0.0.15/internal",
            "http://127.0.0.1:5432/",
            "file:///etc/passwd")) {
      ResponseEntity<String> ssrfRes =
          rest.postForEntity(
              url("/api/v1/simulations/load-tests/authorizations"),
              new HttpEntity<>(
                  Map.of("targetUrl", ssrfTarget, "verificationMethod", "DNS_TXT"),
                  bearerHeaders(ownerAJwt)),
              String.class);
      assertThat(ssrfRes.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
    }

    // 5. Admin sandbox bypass on erp.abes.ac.in without DNS TXT is strictly blocked (403 Forbidden)
    ResponseEntity<String> abesBypassBlock =
        rest.postForEntity(
            url("/api/v1/simulations/load-tests/authorizations"),
            new HttpEntity<>(
                Map.of(
                    "targetUrl", "https://erp.abes.ac.in",
                    "verificationMethod", "ADMIN_SANDBOX_APPROVAL"),
                bearerHeaders(ownerAJwt)),
            String.class);
    assertThat(abesBypassBlock.getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);

    // 6. Governance VU/RPS cap enforcement on controlled sandbox (400 Bad Request)
    String sandboxUrl = url("/api/v1/public/sandbox-target/college-erp");
    ResponseEntity<String> capBlock =
        rest.postForEntity(
            url("/api/v1/public/simulations/jobs"),
            new HttpEntity<>(
                Map.of(
                    "simulationMode", "REAL_HTTP_K6",
                    "targetUrl", sandboxUrl,
                    "trafficParams", Map.of("virtualUsers", 99, "targetRps", 500, "durationSec", 60)),
                publicHeaders(anonKeyA)),
            String.class);
    assertThat(capBlock.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);

    // 7. Cross-tenant & cross-anonymous-visitor isolation (403 Forbidden)
    ResponseEntity<String> orgAJobRes =
        rest.postForEntity(
            url("/api/v1/simulations/jobs"),
            new HttpEntity<>(Map.of("simulationMode", "THEORETICAL"), bearerHeaders(ownerAJwt)),
            String.class);
    String orgAJobId =
        String.valueOf(
            objectMapper
                .<Map<String, Object>>readValue(orgAJobRes.getBody(), new TypeReference<>() {})
                .get("jobId"));

    ResponseEntity<String> regB =
        rest.postForEntity(
            url("/api/v1/auth/register"),
            new HttpEntity<>(
                Map.of(
                    "fullName", "Tenant B Sim Lead",
                    "email", "simlead@tenant-b-isolated.io",
                    "password", "TenantBSecure#2026!",
                    "organizationName", "Tenant B Sim Org"),
                jsonHeaders()),
            String.class);
    String tenantBJwt =
        String.valueOf(
            objectMapper
                .<Map<String, Object>>readValue(regB.getBody(), new TypeReference<>() {})
                .get("accessToken"));

    ResponseEntity<String> crossTenantGet =
        rest.exchange(
            url("/api/v1/simulations/jobs/" + orgAJobId),
            HttpMethod.GET,
            new HttpEntity<>(bearerHeaders(tenantBJwt)),
            String.class);
    assertThat(crossTenantGet.getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);

    ResponseEntity<String> pubJobARes =
        rest.postForEntity(
            url("/api/v1/public/simulations/jobs"),
            new HttpEntity<>(Map.of("simulationMode", "THEORETICAL"), publicHeaders(anonKeyA)),
            String.class);
    String pubJobAId =
        String.valueOf(
            objectMapper
                .<Map<String, Object>>readValue(pubJobARes.getBody(), new TypeReference<>() {})
                .get("jobId"));

    ResponseEntity<String> crossAnonGet =
        rest.exchange(
            url("/api/v1/public/simulations/jobs/" + pubJobAId),
            HttpMethod.GET,
            new HttpEntity<>(publicHeaders(anonKeyB)),
            String.class);
    assertThat(crossAnonGet.getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);
  }

  @Test
  @SuppressWarnings("unchecked")
  void realGrafanaK6ExecutionEmergencyStopSecretRedactionQwenAndPdfExportWork() throws Exception {
    String ownerKey = "anon_k6_live_runner_1234567890";
    HttpHeaders hdrs = publicHeaders(ownerKey);
    String sandboxUrl = url("/api/v1/public/sandbox-target/college-erp?delayMs=5");

    // 1. Synchronous real Grafana k6 smoke test against controlled local sandbox + secret redaction check
    String secretVal = "SUPER_SECRET_TOKEN_NEVER_PERSIST_999";
    ResponseEntity<String> k6SyncRes =
        rest.postForEntity(
            url("/api/v1/public/simulations/jobs"),
            new HttpEntity<>(
                Map.of(
                    "simulationMode", "REAL_HTTP_K6",
                    "profileCode", "college-erp",
                    "executorType", "smoke",
                    "targetUrl", sandboxUrl,
                    "async", false,
                    "authHeaderName", "X-Staging-Key",
                    "authHeaderValue", secretVal,
                    "trafficParams", Map.of("virtualUsers", 2, "targetRps", 10, "durationSec", 5)),
                hdrs),
            String.class);
    assertThat(k6SyncRes.getStatusCode()).isEqualTo(HttpStatus.OK);
    Map<String, Object> completedJob =
        objectMapper.readValue(k6SyncRes.getBody(), new TypeReference<>() {});
    assertThat(completedJob.get("status")).isEqualTo("COMPLETED");
    assertThat(completedJob.get("provenance")).isEqualTo("ACTUAL_MEASURED");

    Map<String, Object> k6Results = (Map<String, Object>) completedJob.get("results");
    assertThat(k6Results.get("provenance")).isEqualTo("ACTUAL_MEASURED");
    assertThat(((Number) k6Results.get("totalRequests")).longValue()).isGreaterThan(0L);
    assertThat(((Number) k6Results.get("http2xx")).longValue()).isGreaterThan(0L);

    String k6JobId = String.valueOf(completedJob.get("jobId"));
    SimulationJobEntity dbRecord = jobRepository.findById(k6JobId).orElseThrow();
    assertThat(dbRecord.getTrafficParamsJson()).doesNotContain(secretVal);

    // 2. Verify Qwen AI optimization analysis (VALID + graceful fallback when offline)
    ResponseEntity<String> aiOkRes =
        rest.postForEntity(
            url("/api/v1/public/simulations/jobs/" + k6JobId + "/ai-analysis"),
            new HttpEntity<>(Map.of(), hdrs),
            String.class);
    assertThat(aiOkRes.getStatusCode()).isEqualTo(HttpStatus.OK);
    Map<String, Object> aiDto = objectMapper.readValue(aiOkRes.getBody(), new TypeReference<>() {});
    assertThat(aiDto.get("validationStatus")).isEqualTo("VALIDATED");

    qwenUp.set(false);
    ResponseEntity<String> aiDownRes =
        rest.postForEntity(
            url("/api/v1/public/simulations/jobs/" + k6JobId + "/ai-analysis"),
            new HttpEntity<>(Map.of(), hdrs),
            String.class);
    assertThat(aiDownRes.getStatusCode()).isEqualTo(HttpStatus.OK);
    Map<String, Object> aiDownDto =
        objectMapper.readValue(aiDownRes.getBody(), new TypeReference<>() {});
    assertThat(String.valueOf(aiDownDto.get("validationStatus"))).isNotEqualTo("VALIDATED");

    // 3. Verify Combined PDF & JSON export
    ResponseEntity<byte[]> pdfRes =
        rest.postForEntity(
            url("/api/v1/public/simulations/reports/combined-pdf"),
            new HttpEntity<>(Map.of("jobId", k6JobId), hdrs),
            byte[].class);
    assertThat(pdfRes.getStatusCode()).isEqualTo(HttpStatus.OK);
    assertThat(pdfRes.getBody()).isNotNull();
    assertThat(pdfRes.getBody().length).isGreaterThan(1000);
    assertThat(new String(pdfRes.getBody(), 0, 5, StandardCharsets.US_ASCII)).isEqualTo("%PDF-");

    // 4. Verify Prometheus /actuator/prometheus endpoint
    ResponseEntity<String> promRes =
        rest.getForEntity(url("/actuator/prometheus"), String.class);
    assertThat(promRes.getStatusCode()).isEqualTo(HttpStatus.OK);
    assertThat(promRes.getBody()).contains("meghastra_sim_active_workers");

    // 5. Async k6 job + Emergency STOP immediate termination verification!
    ResponseEntity<String> k6AsyncRes =
        rest.postForEntity(
            url("/api/v1/public/simulations/jobs"),
            new HttpEntity<>(
                Map.of(
                    "simulationMode", "REAL_HTTP_K6",
                    "profileCode", "college-erp",
                    "executorType", "constant-vus",
                    "targetUrl", sandboxUrl,
                    "async", true,
                    "trafficParams", Map.of("virtualUsers", 3, "targetRps", 12, "durationSec", 15)),
                hdrs),
            String.class);
    assertThat(k6AsyncRes.getStatusCode()).isEqualTo(HttpStatus.OK);
    String asyncJobId =
        String.valueOf(
            objectMapper
                .<Map<String, Object>>readValue(k6AsyncRes.getBody(), new TypeReference<>() {})
                .get("jobId"));

    Thread.sleep(1400);
    ResponseEntity<String> stopRes =
        rest.postForEntity(
            url("/api/v1/public/simulations/jobs/" + asyncJobId + "/stop"),
            new HttpEntity<>(Map.of(), hdrs),
            String.class);
    assertThat(stopRes.getStatusCode()).isEqualTo(HttpStatus.OK);
    Map<String, Object> stoppedDto =
        objectMapper.readValue(stopRes.getBody(), new TypeReference<>() {});
    assertThat(stoppedDto.get("status")).isEqualTo("CANCELLED");
  }

  @Test
  @SuppressWarnings("unchecked")
  void releaseReadinessCorsHealthAndMalformedPayloadGuardsAreVerified() throws Exception {
    // 1. Verify /health reports subsystem map cleanly without exposing credentials
    ResponseEntity<String> healthRes = rest.getForEntity(url("/health"), String.class);
    assertThat(healthRes.getStatusCode()).isEqualTo(HttpStatus.OK);
    Map<String, Object> health =
        objectMapper.readValue(healthRes.getBody(), new TypeReference<>() {});
    assertThat(health.get("status")).isEqualTo("UP");
    assertThat(health.get("version")).isEqualTo("2.2.0");
    Map<String, Object> subsystems = (Map<String, Object>) health.get("subsystems");
    assertThat(subsystems)
        .containsKeys(
            "database",
            "websiteCrawler",
            "qwenAiModel",
            "grafanaK6Worker",
            "prometheusTelemetry");

    // 2. Verify configurable CORS_ALLOWED_ORIGINS allows configured production origin & rejects untrusted origin
    HttpHeaders allowedCors = new HttpHeaders();
    allowedCors.set("Origin", "https://app.meghastra.example");
    allowedCors.set("Access-Control-Request-Method", "POST");
    ResponseEntity<String> corsOk =
        rest.exchange(
            url("/api/v1/public/simulations/capabilities"),
            HttpMethod.OPTIONS,
            new HttpEntity<>(allowedCors),
            String.class);
    assertThat(corsOk.getStatusCode()).isEqualTo(HttpStatus.OK);
    assertThat(corsOk.getHeaders().getFirst("Access-Control-Allow-Origin"))
        .isEqualTo("https://app.meghastra.example");

    HttpHeaders blockedCors = new HttpHeaders();
    blockedCors.set("Origin", "https://untrusted-origin.attacker.org");
    blockedCors.set("Access-Control-Request-Method", "POST");
    ResponseEntity<String> corsBlocked =
        rest.exchange(
            url("/api/v1/public/simulations/capabilities"),
            HttpMethod.OPTIONS,
            new HttpEntity<>(blockedCors),
            String.class);
    assertThat(corsBlocked.getHeaders().getFirst("Access-Control-Allow-Origin")).isNull();

    // 3. Verify malformed JSON returns clean 400 without stack trace leakage
    HttpHeaders badJsonHdrs = publicHeaders("anon_malformed_json_tester_123456");
    ResponseEntity<String> badJsonRes =
        rest.postForEntity(
            url("/api/v1/public/simulations/jobs"),
            new HttpEntity<>("{malformed_json", badJsonHdrs),
            String.class);
    assertThat(badJsonRes.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
    assertThat(badJsonRes.getBody()).contains("Malformed or invalid JSON");
    assertThat(badJsonRes.getBody()).doesNotContain("JsonParseException");
  }

  private String login(String email, String password) throws Exception {
    ResponseEntity<String> res =
        rest.postForEntity(
            url("/api/v1/auth/login"),
            new HttpEntity<>(Map.of("email", email, "password", password), jsonHeaders()),
            String.class);
    assertThat(res.getStatusCode()).isEqualTo(HttpStatus.OK);
    return String.valueOf(
        objectMapper.<Map<String, Object>>readValue(res.getBody(), new TypeReference<>() {}).get("accessToken"));
  }

  private String url(String path) {
    return "http://127.0.0.1:" + serverPort + path;
  }

  private HttpHeaders jsonHeaders() {
    HttpHeaders h = new HttpHeaders();
    h.setContentType(MediaType.APPLICATION_JSON);
    return h;
  }

  private HttpHeaders publicHeaders(String ownerKey) {
    HttpHeaders h = jsonHeaders();
    h.set("X-Anonymous-Owner-Key", ownerKey);
    return h;
  }

  private HttpHeaders bearerHeaders(String token) {
    HttpHeaders h = jsonHeaders();
    h.setBearerAuth(token);
    return h;
  }
}
