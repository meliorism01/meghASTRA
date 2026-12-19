package io.meghastra.service.webintel;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.meghastra.ai.InferenceService;
import io.meghastra.ai.ModelHealthService;
import io.meghastra.domain.SimulationRecordEntity;
import io.meghastra.domain.webintel.WebsiteAiAnalysisEntity;
import io.meghastra.domain.webintel.WebsiteAuditEntity;
import io.meghastra.domain.webintel.WebsiteAuditPageEntity;
import io.meghastra.domain.webintel.WebsiteAuditReportEntity;
import io.meghastra.domain.webintel.WebsiteInfrastructureFindingEntity;
import io.meghastra.domain.webintel.WebsitePerformanceFindingEntity;
import io.meghastra.domain.webintel.WebsiteQuestionnaireEntity;
import io.meghastra.domain.webintel.WebsiteQuestionnaireResponseEntity;
import io.meghastra.domain.webintel.WebsiteSecurityFindingEntity;
import io.meghastra.domain.webintel.WebsiteTechnologyFindingEntity;
import io.meghastra.repository.SimulationRecordRepository;
import io.meghastra.repository.webintel.WebsiteAiAnalysisRepository;
import io.meghastra.repository.webintel.WebsiteAuditPageRepository;
import io.meghastra.repository.webintel.WebsiteAuditReportRepository;
import io.meghastra.repository.webintel.WebsiteAuditRepository;
import io.meghastra.repository.webintel.WebsiteInfrastructureFindingRepository;
import io.meghastra.repository.webintel.WebsitePerformanceFindingRepository;
import io.meghastra.repository.webintel.WebsiteQuestionnaireRepository;
import io.meghastra.repository.webintel.WebsiteQuestionnaireResponseRepository;
import io.meghastra.repository.webintel.WebsiteSecurityFindingRepository;
import io.meghastra.repository.webintel.WebsiteTechnologyFindingRepository;
import io.meghastra.service.CanonicalIrmService;
import io.meghastra.service.DeterministicCloudEngineService;
import java.net.InetAddress;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.Executor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/**
 * End-to-End Orchestrator for the MEGHASTRA Website Intelligence Engine:
 * URL/SSRF Guard -> FastAPI Crawler -> Normalized Evidence -> Qwen Initial AI Analysis ->
 * Adaptive Conditional Questionnaire -> User Responses -> Qwen Final Infrastructure Analysis ->
 * Deterministic Cost Engine Integration -> 20-Section Persisted Report & Binary PDF Export.
 */
@Service
public class WebsiteIntelligenceService {
  private static final Logger log = LoggerFactory.getLogger(WebsiteIntelligenceService.class);

  private static final List<String> INITIAL_AI_REQUIRED_KEYS =
      List.of(
          "classifications",
          "technologyInterpretation",
          "hostingInterpretation",
          "performanceInterpretation",
          "securityInterpretation",
          "infrastructureRequirements",
          "missingInformation",
          "suggestedQuestions");

  private static final List<String> FINAL_AI_REQUIRED_KEYS =
      List.of(
          "executiveSummary",
          "architectureCharacteristics",
          "workloadCharacteristics",
          "infrastructureRecommendations",
          "scalabilityAssessment",
          "potentialBottlenecks",
          "infrastructureRisks",
          "alternativeArchitectures",
          "assumptionsAndLimitations");

  private final WebsiteAuditRepository auditRepo;
  private final WebsiteAuditPageRepository pageRepo;
  private final WebsiteTechnologyFindingRepository techRepo;
  private final WebsiteInfrastructureFindingRepository infraRepo;
  private final WebsitePerformanceFindingRepository perfRepo;
  private final WebsiteSecurityFindingRepository secRepo;
  private final WebsiteAiAnalysisRepository aiRepo;
  private final WebsiteQuestionnaireRepository questionnaireRepo;
  private final WebsiteQuestionnaireResponseRepository responseRepo;
  private final WebsiteAuditReportRepository reportRepo;
  private final InferenceService inferenceService;
  private final ModelHealthService modelHealthService;
  private final DeterministicCloudEngineService costEngine;
  private final CanonicalIrmService canonicalIrmService;
  private final SimulationRecordRepository simulationRepo;
  private final WebsiteReportPdfGenerator pdfGenerator;
  private final ObjectMapper objectMapper;
  private final Executor auditExecutor;
  private final HttpClient httpClient;

  private final String crawlerBaseUrl;
  private final String crawlerInternalKey;
  private final int crawlerTimeoutMs;

  public WebsiteIntelligenceService(
      WebsiteAuditRepository auditRepo,
      WebsiteAuditPageRepository pageRepo,
      WebsiteTechnologyFindingRepository techRepo,
      WebsiteInfrastructureFindingRepository infraRepo,
      WebsitePerformanceFindingRepository perfRepo,
      WebsiteSecurityFindingRepository secRepo,
      WebsiteAiAnalysisRepository aiRepo,
      WebsiteQuestionnaireRepository questionnaireRepo,
      WebsiteQuestionnaireResponseRepository responseRepo,
      WebsiteAuditReportRepository reportRepo,
      InferenceService inferenceService,
      ModelHealthService modelHealthService,
      DeterministicCloudEngineService costEngine,
      CanonicalIrmService canonicalIrmService,
      SimulationRecordRepository simulationRepo,
      WebsiteReportPdfGenerator pdfGenerator,
      ObjectMapper objectMapper,
      @Qualifier("websiteAuditExecutor") Executor auditExecutor,
      @Value("${meghastra.website-intelligence.crawler-base-url:http://127.0.0.1:8091}")
          String crawlerBaseUrl,
      @Value("${meghastra.website-intelligence.crawler-internal-key:}") String crawlerInternalKey,
      @Value("${meghastra.website-intelligence.crawler-timeout-ms:22000}") int crawlerTimeoutMs) {
    this.auditRepo = auditRepo;
    this.pageRepo = pageRepo;
    this.techRepo = techRepo;
    this.infraRepo = infraRepo;
    this.perfRepo = perfRepo;
    this.secRepo = secRepo;
    this.aiRepo = aiRepo;
    this.questionnaireRepo = questionnaireRepo;
    this.responseRepo = responseRepo;
    this.reportRepo = reportRepo;
    this.inferenceService = inferenceService;
    this.modelHealthService = modelHealthService;
    this.costEngine = costEngine;
    this.canonicalIrmService = canonicalIrmService;
    this.simulationRepo = simulationRepo;
    this.pdfGenerator = pdfGenerator;
    this.objectMapper = objectMapper;
    this.auditExecutor = auditExecutor;
    this.crawlerBaseUrl = crawlerBaseUrl.replaceAll("/+$", "");
    this.crawlerInternalKey = crawlerInternalKey;
    this.crawlerTimeoutMs = crawlerTimeoutMs;
    this.httpClient =
        HttpClient.newBuilder()
            .version(HttpClient.Version.HTTP_1_1)
            .connectTimeout(Duration.ofSeconds(5))
            .build();
  }

  public boolean isCrawlerServiceHealthy() {
    try {
      HttpRequest req =
          HttpRequest.newBuilder()
              .uri(URI.create(crawlerBaseUrl + "/health"))
              .timeout(Duration.ofSeconds(2))
              .GET()
              .build();
      HttpResponse<String> res = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
      return res.statusCode() == 200;
    } catch (Exception e) {
      return false;
    }
  }

  /**
   * Defense-in-depth URL & SSRF validation enforced in Spring Boot BEFORE invoking FastAPI crawler.
   */
  public String preValidateUrlSafety(String rawUrl) {
    if (rawUrl == null || rawUrl.isBlank() || rawUrl.trim().length() > 2048) {
      throw new ResponseStatusException(
          HttpStatus.BAD_REQUEST, "A valid HTTP or HTTPS website URL is required.");
    }
    URI uri;
    try {
      uri = URI.create(rawUrl.trim());
    } catch (IllegalArgumentException ex) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Malformed URL syntax.");
    }
    String scheme = uri.getScheme() == null ? "" : uri.getScheme().toLowerCase(Locale.ROOT);
    if (!Set.of("http", "https").contains(scheme)) {
      throw new ResponseStatusException(
          HttpStatus.BAD_REQUEST, "Only http:// and https:// URLs are permitted.");
    }
    if (uri.getUserInfo() != null) {
      throw new ResponseStatusException(
          HttpStatus.BAD_REQUEST, "URLs containing userinfo credentials are prohibited.");
    }
    String host = uri.getHost() == null ? "" : uri.getHost().trim().toLowerCase(Locale.ROOT);
    if (host.isBlank()) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "URL hostname is missing.");
    }
    if (Set.of("localhost", "metadata.google.internal", "metadata", "instance-data").contains(host)
        || host.endsWith(".localhost")
        || host.endsWith(".local")
        || host.endsWith(".internal")) {
      throw new ResponseStatusException(
          HttpStatus.BAD_REQUEST, "SSRF Guard: internal/local hostnames are strictly blocked.");
    }
    int port = uri.getPort();
    if (port != -1 && !Set.of(80, 443, 8080, 8443).contains(port)) {
      throw new ResponseStatusException(
          HttpStatus.BAD_REQUEST, "SSRF Guard: restricted destination port " + port + ".");
    }

    try {
      InetAddress[] addrs = InetAddress.getAllByName(host);
      for (InetAddress addr : addrs) {
        String ip = addr.getHostAddress();
        if (addr.isLoopbackAddress()
            || addr.isSiteLocalAddress()
            || addr.isLinkLocalAddress()
            || addr.isAnyLocalAddress()
            || addr.isMulticastAddress()
            || ip.startsWith("169.254.")
            || ip.startsWith("100.64.")
            || ip.startsWith("100.100.")
            || ip.startsWith("fd00:")
            || ip.startsWith("fc00:")) {
          throw new ResponseStatusException(
              HttpStatus.BAD_REQUEST,
              "SSRF Guard: destination resolves to blocked private/loopback/metadata IP (" + ip + ").");
        }
      }
    } catch (ResponseStatusException rse) {
      throw rse;
    } catch (Exception dnsEx) {
      throw new ResponseStatusException(
          HttpStatus.BAD_REQUEST, "DNS resolution failed for '" + host + "': " + dnsEx.getMessage());
    }
    return uri.toString();
  }

  public Map<String, Object> startAudit(
      String rawUrl,
      int maxPages,
      String orgId,
      String wsId,
      String projectId,
      String actorEmail,
      String anonymousOwnerHash,
      String correlationId,
      boolean runAsync) {
    String cleanUrl = preValidateUrlSafety(rawUrl);

    WebsiteAuditEntity audit = new WebsiteAuditEntity();
    audit.setId("waud-" + UUID.randomUUID().toString().substring(0, 10));
    audit.setOrganizationId(orgId);
    audit.setWorkspaceId(wsId);
    audit.setProjectId(projectId);
    audit.setCreatedByEmail(actorEmail);
    audit.setAnonymousOwnerHash(anonymousOwnerHash);
    audit.setTargetUrl(cleanUrl);
    audit.setStatus("QUEUED");
    audit.setCurrentStage("URL_VALIDATION");
    audit.setCorrelationId(correlationId);
    audit.setUpdatedAt(Instant.now());
    auditRepo.save(audit);

    int boundedPages = Math.max(1, Math.min(8, maxPages));
    if (runAsync) {
      CompletableFuture.runAsync(() -> runCrawlAndInitialAiPipeline(audit.getId(), boundedPages), auditExecutor);
    } else {
      runCrawlAndInitialAiPipeline(audit.getId(), boundedPages);
    }

    WebsiteAuditEntity latest = auditRepo.findById(audit.getId()).orElse(audit);
    return toStatusDto(latest);
  }

  /**
   * Executes Crawl Microservice call -> Persists Technical Evidence -> Runs Initial Qwen AI + Adaptive Questionnaire.
   * Ensures a failed AI call NEVER destroys collected website audit evidence!
   */
  @SuppressWarnings("unchecked")
  public void runCrawlAndInitialAiPipeline(String auditId, int maxPages) {
    WebsiteAuditEntity audit = auditRepo.findById(auditId).orElse(null);
    if (audit == null) return;

    try {
      updateAuditProgress(audit, "CRAWLING", "WEBSITE_CRAWLING", null);

      Map<String, Object> reqPayload = new LinkedHashMap<>();
      reqPayload.put("url", audit.getTargetUrl());
      reqPayload.put("max_pages", maxPages);
      reqPayload.put("max_depth", 2);
      reqPayload.put("timeout_sec", 10.0);
      reqPayload.put("correlation_id", audit.getCorrelationId());

      HttpRequest.Builder builder =
          HttpRequest.newBuilder()
              .uri(URI.create(crawlerBaseUrl + "/api/audit"))
              .timeout(Duration.ofMillis(crawlerTimeoutMs))
              .header("Content-Type", "application/json")
              .POST(HttpRequest.BodyPublishers.ofString(writeJson(reqPayload)));
      if (crawlerInternalKey != null && !crawlerInternalKey.isBlank()) {
        builder.header("X-Meghastra-Internal-Key", crawlerInternalKey);
      }

      HttpResponse<String> resp = httpClient.send(builder.build(), HttpResponse.BodyHandlers.ofString());
      if (resp.statusCode() < 200 || resp.statusCode() >= 300) {
        throw new IllegalStateException(
            "Crawler microservice HTTP " + resp.statusCode() + ": " + resp.body());
      }

      Map<String, Object> crawlerData = parseMap(resp.body());
      persistCrawlerFindingsTransactionally(auditId, crawlerData);

    } catch (Exception crawlErr) {
      String errDetail =
          crawlErr.getMessage() != null && !crawlErr.getMessage().isBlank()
              ? crawlErr.getMessage()
              : "Website Audit Crawler service ("
                  + crawlerBaseUrl
                  + ") is unreachable or not deployed. Verify CRAWLER_SERVICE_URL or use Entry B Manual Configuration.";
      log.warn("Website crawl failed for {}: {}", auditId, errDetail);
      WebsiteAuditEntity failed = auditRepo.findById(auditId).orElse(audit);
      failed.setStatus("FAILED_CRAWL");
      failed.setCurrentStage("FAILED_CRAWL");
      failed.setFailureReason(errDetail);
      failed.setUpdatedAt(Instant.now());
      auditRepo.save(failed);
      return;
    }

    // Stage 8: Run Initial Qwen AI Interpretation & Adaptive Questionnaire Generation
    runInitialAiAndGenerateQuestionnaire(auditId);
  }

  @SuppressWarnings("unchecked")
  @Transactional
  public void persistCrawlerFindingsTransactionally(String auditId, Map<String, Object> crawlerData) {
    WebsiteAuditEntity audit =
        auditRepo
            .findById(auditId)
            .orElseThrow(() -> new IllegalStateException("Audit not found: " + auditId));

    Map<String, Object> overview =
        crawlerData.get("overview") instanceof Map<?, ?> m ? (Map<String, Object>) m : Map.of();
    audit.setNormalizedUrl(str(overview.get("normalizedUrl")));
    audit.setFinalUrl(str(overview.get("finalUrl")));
    audit.setHostname(str(overview.get("hostname")));
    audit.setOverviewJson(writeJson(overview));
    audit.setNormalizedEvidenceJson(writeJson(crawlerData.getOrDefault("normalizedEvidence", List.of())));
    audit.setStageTimingsJson(writeJson(crawlerData.getOrDefault("stageTimingsMs", Map.of())));
    audit.setStatus("EVIDENCE_COLLECTED");
    audit.setCurrentStage("EVIDENCE_NORMALIZATION");
    audit.setUpdatedAt(Instant.now());
    auditRepo.save(audit);

    // Pages
    if (crawlerData.get("pages") instanceof List<?> rawPages) {
      List<WebsiteAuditPageEntity> pageEntities = new ArrayList<>();
      for (Object item : rawPages) {
        if (!(item instanceof Map<?, ?> p)) continue;
        WebsiteAuditPageEntity pe = new WebsiteAuditPageEntity();
        pe.setId("wapg-" + UUID.randomUUID().toString().substring(0, 8));
        pe.setAuditId(auditId);
        pe.setUrl(str(p.get("url")));
        pe.setFinalUrl(str(p.get("final_url")));
        pe.setDepth(toInt(p.get("depth"), 0));
        pe.setStatusCode(toInt(p.get("status_code"), 200));
        pe.setTitle(truncate(str(p.get("title")), 295));
        pe.setMetaDescription(truncate(str(p.get("meta_description")), 590));
        pe.setCanonicalUrl(p.get("canonical_url") != null ? str(p.get("canonical_url")) : null);
        pe.setHtmlBytes(toInt(p.get("html_bytes"), 0));
        pe.setTtfbMs(toDouble(p.get("ttfb_ms"), 0.0));
        pe.setResponseTimeMs(toDouble(p.get("response_time_ms"), 0.0));
        pe.setScriptCount(toInt(p.get("script_count"), 0));
        pe.setStylesheetCount(toInt(p.get("stylesheet_count"), 0));
        pe.setImageCount(toInt(p.get("image_count"), 0));
        pe.setFormCount(toInt(p.get("form_count"), 0));
        pageEntities.add(pe);
      }
      pageRepo.saveAll(pageEntities);
    }

    // Technologies
    if (crawlerData.get("technologies") instanceof List<?> rawTechs) {
      List<WebsiteTechnologyFindingEntity> techEntities = new ArrayList<>();
      for (Object item : rawTechs) {
        if (!(item instanceof Map<?, ?> t)) continue;
        WebsiteTechnologyFindingEntity te = new WebsiteTechnologyFindingEntity();
        te.setId("wtch-" + UUID.randomUUID().toString().substring(0, 8));
        te.setAuditId(auditId);
        te.setName(str(t.get("name")));
        te.setCategory(str(t.get("category")));
        te.setClassification(t.get("classification") != null ? str(t.get("classification")) : "OBSERVED");
        te.setConfidence(toDouble(t.get("confidence"), 0.9));
        te.setEvidenceJson(writeJson(t.get("evidence") != null ? t.get("evidence") : List.of()));
        techEntities.add(te);
      }
      techRepo.saveAll(techEntities);
    }

    // Hosting / DNS
    if (crawlerData.get("hosting") instanceof Map<?, ?> hRaw) {
      Map<String, Object> h = (Map<String, Object>) hRaw;
      WebsiteInfrastructureFindingEntity ie = new WebsiteInfrastructureFindingEntity();
      ie.setId("winf-" + UUID.randomUUID().toString().substring(0, 8));
      ie.setAuditId(auditId);
      ie.setHostname(str(h.getOrDefault("hostname", audit.getHostname())));
      ie.setResolvedIpsJson(writeJson(h.getOrDefault("resolved_ips", List.of())));
      ie.setDnsRecordsJson(writeJson(h.getOrDefault("dns_records", Map.of())));
      ie.setHttpProtocol(str(h.get("http_protocol")));
      ie.setServerHeader(h.get("server_header") != null ? str(h.get("server_header")) : null);
      ie.setCdnDetected(Boolean.TRUE.equals(h.get("cdn_detected")));
      ie.setCdnProvider(h.get("cdn_provider") != null ? str(h.get("cdn_provider")) : null);
      ie.setReverseProxy(h.get("reverse_proxy") != null ? str(h.get("reverse_proxy")) : null);
      ie.setCompression(str(h.get("compression")));
      ie.setCacheControl(h.get("cache_control") != null ? truncate(str(h.get("cache_control")), 250) : null);
      ie.setHostingIndicatorsJson(writeJson(h.getOrDefault("hosting_indicators", List.of())));
      ie.setTlsCertificateJson(writeJson(h.getOrDefault("tls_certificate", Map.of())));
      infraRepo.save(ie);
    }

    // Performance
    if (crawlerData.get("performance") instanceof Map<?, ?> pRaw) {
      Map<String, Object> pf = (Map<String, Object>) pRaw;
      WebsitePerformanceFindingEntity pfe = new WebsitePerformanceFindingEntity();
      pfe.setId("wprf-" + UUID.randomUUID().toString().substring(0, 8));
      pfe.setAuditId(auditId);
      pfe.setMeasurementEnvironment(str(pf.getOrDefault("measurement_environment", "Passive Probe")));
      pfe.setDnsLookupMs(toDouble(pf.get("dns_lookup_ms"), 0.0));
      pfe.setTcpConnectMs(toDouble(pf.get("tcp_connect_ms"), 0.0));
      pfe.setTlsHandshakeMs(pf.get("tls_handshake_ms") != null ? toDouble(pf.get("tls_handshake_ms"), 0.0) : null);
      pfe.setTtfbMs(toDouble(pf.get("ttfb_ms"), 0.0));
      pfe.setTotalResponseMs(toDouble(pf.get("total_response_ms"), 0.0));
      pfe.setHtmlTransferBytes(toInt(pf.get("html_transfer_bytes"), 0));
      pfe.setSampledJsBytes(toInt(pf.get("sampled_js_bytes"), 0));
      pfe.setSampledCssBytes(toInt(pf.get("sampled_css_bytes"), 0));
      pfe.setSampledImageBytes(toInt(pf.get("sampled_image_bytes"), 0));
      pfe.setTotalResourceReferences(toInt(pf.get("total_resource_references"), 0));
      pfe.setCompressionEnabled(Boolean.TRUE.equals(pf.get("compression_enabled")));
      pfe.setCachingConfigured(Boolean.TRUE.equals(pf.get("caching_configured")));
      pfe.setLighthouseJson(writeJson(pf.getOrDefault("lighthouse", Map.of())));
      perfRepo.save(pfe);
    }

    // Security
    if (crawlerData.get("security") instanceof Map<?, ?> sRaw) {
      Map<String, Object> sc = (Map<String, Object>) sRaw;
      WebsiteSecurityFindingEntity se = new WebsiteSecurityFindingEntity();
      se.setId("wsec-" + UUID.randomUUID().toString().substring(0, 8));
      se.setAuditId(auditId);
      se.setHttpsAvailable(Boolean.TRUE.equals(sc.get("https_available")));
      se.setRedirectedToHttps(Boolean.TRUE.equals(sc.get("redirected_to_https")));
      se.setTlsCertificateValid(Boolean.TRUE.equals(sc.get("tls_certificate_valid")));
      se.setHstsPresent(Boolean.TRUE.equals(sc.get("hsts_present")));
      se.setCspPresent(Boolean.TRUE.equals(sc.get("csp_present")));
      se.setxContentTypeOptionsNosniff(Boolean.TRUE.equals(sc.get("x_content_type_options_nosniff")));
      se.setReferrerPolicyPresent(Boolean.TRUE.equals(sc.get("referrer_policy_present")));
      se.setPermissionsPolicyPresent(Boolean.TRUE.equals(sc.get("permissions_policy_present")));
      se.setMixedContentDetected(Boolean.TRUE.equals(sc.get("mixed_content_detected")));
      se.setPassiveHeaderHygienePct(toInt(sc.get("passive_header_hygiene_pct"), 0));
      se.setMissingHeadersJson(writeJson(sc.getOrDefault("missing_recommended_headers", List.of())));
      se.setCookiesJson(writeJson(sc.getOrDefault("observed_cookies", List.of())));
      secRepo.save(se);
    }
  }

  /**
   * Part 6 & Part 7: Runs Initial Qwen AI Analysis on Normalized Evidence + Builds Adaptive Questionnaire.
   */
  public Map<String, Object> runInitialAiAndGenerateQuestionnaire(String auditId) {
    WebsiteAuditEntity audit =
        auditRepo
            .findById(auditId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Audit not found."));

    updateAuditProgress(audit, "RUNNING_INITIAL_AI", "AI_INTERPRETATION", null);

    Map<String, Object> findingsBundle = getAuditFindingsDto(audit);

    String systemPrompt =
        "You are MEGHASTRA's Infrastructure Intelligence Engine powered by Qwen. "
            + "Analyze ONLY the provided normalized website audit evidence. "
            + "STRICT RULES: NEVER invent traffic volume, concurrent users, server vCPU/RAM specs, database engine, or monthly cloud cost. "
            + "Distinguish OBSERVED facts from INFERRED indicators and UNKNOWN parameters. "
            + "Return ONLY a valid JSON object.";

    Map<String, Object> compactContext = new LinkedHashMap<>();
    compactContext.put("overview", findingsBundle.get("overview"));
    compactContext.put("technologies", findingsBundle.get("technologies"));
    compactContext.put("hosting", findingsBundle.get("hosting"));
    compactContext.put("performance", findingsBundle.get("performance"));
    compactContext.put("security", findingsBundle.get("security"));

    String userPrompt =
        "Audit Evidence JSON:\n"
            + writeJson(compactContext)
            + "\n\nReturn a JSON object with EXACTLY these keys:\n"
            + "1. \"classifications\": array of strings from [\"Static website\",\"Dynamic website\",\"E-commerce\",\"SaaS\",\"Enterprise application\",\"Content platform\",\"Educational platform\",\"AI application\",\"Other\"]\n"
            + "2. \"technologyInterpretation\": concise string explaining observed tech stack & infra implications\n"
            + "3. \"hostingInterpretation\": concise string distinguishing observed edge/DNS from unknown origin servers\n"
            + "4. \"performanceInterpretation\": concise string analyzing measured TTFB, response ms, compression & caching\n"
            + "5. \"securityInterpretation\": concise string analyzing TLS & missing HTTP security headers\n"
            + "6. \"infrastructureRequirements\": object with keys compute, storage, database, networking, cdn, caching, loadBalancing, monitoring, backups, availability, security (each a short evidence-backed string)\n"
            + "7. \"missingInformation\": array of strings listing unobservable internal parameters\n"
            + "8. \"suggestedQuestions\": array of objects {\"id\":string,\"question\":string,\"whyAsked\":string}";

    InferenceService.ValidatedInferenceResult aiResult =
        inferenceService.executeStructuredJsonInference(
            systemPrompt, userPrompt, INITIAL_AI_REQUIRED_KEYS);

    WebsiteAiAnalysisEntity aiEntity = new WebsiteAiAnalysisEntity();
    aiEntity.setId("waia-" + UUID.randomUUID().toString().substring(0, 8));
    aiEntity.setAuditId(auditId);
    aiEntity.setPhase("INITIAL_AUDIT");
    aiEntity.setModelProfile(aiResult.modelProfile());
    aiEntity.setModelId(aiResult.modelId());
    aiEntity.setValidationStatus(aiResult.validationStatus());
    aiEntity.setStructuredOutputJson(aiResult.structuredJson() != null ? writeJson(aiResult.structuredJson()) : null);
    aiEntity.setRawModelOutput(aiResult.rawOutput());
    aiEntity.setPromptTokens(aiResult.promptTokens());
    aiEntity.setCompletionTokens(aiResult.completionTokens());
    aiEntity.setInferenceLatencyMs(aiResult.latencyMs());
    aiEntity.setRetryCount(aiResult.retryCount());
    aiEntity.setErrorMessage(truncate(aiResult.errorMessage(), 950));
    aiRepo.save(aiEntity);

    // Build Adaptive Conditional Questionnaire (combining audit evidence triggers + Qwen suggested questions)
    List<Map<String, Object>> adaptiveQuestions =
        buildAdaptiveQuestions(findingsBundle, aiResult.structuredJson());

    WebsiteQuestionnaireEntity qEntity =
        questionnaireRepo.findByAuditId(auditId).orElseGet(WebsiteQuestionnaireEntity::new);
    if (qEntity.getId() == null) {
      qEntity.setId("wqst-" + UUID.randomUUID().toString().substring(0, 8));
      qEntity.setAuditId(auditId);
    }
    qEntity.setQuestionsJson(writeJson(adaptiveQuestions));
    qEntity.setStatus("PENDING");
    qEntity.setUpdatedAt(Instant.now());
    questionnaireRepo.save(qEntity);

    Map<String, Object> timings = parseMap(audit.getStageTimingsJson());
    timings.put("initialAiMs", aiResult.latencyMs());
    audit.setStageTimingsJson(writeJson(timings));

    if (aiResult.success()) {
      audit.setStatus("AWAITING_QUESTIONNAIRE");
      audit.setCurrentStage("ADAPTIVE_QUESTIONNAIRE");
      audit.setFailureReason(null);
    } else {
      // Collected crawl & questionnaire remain intact; AI failure is reported transparently!
      audit.setStatus("FAILED_AI");
      audit.setCurrentStage("AI_INTERPRETATION_FAILED");
      audit.setFailureReason(
          "Website audit evidence collected, but AI interpretation reported "
              + aiResult.validationStatus()
              + ": "
              + aiResult.errorMessage());
    }
    audit.setUpdatedAt(Instant.now());
    auditRepo.save(audit);

    return getFullAuditDetails(audit);
  }

  /**
   * Part 7 & Part 8 & Part 9: Saves User Questionnaire Responses, Runs Final Qwen Analysis,
   * Integrates Deterministic Cost Engine, and Persists 20-Section Website Intelligence Report.
   */
  @SuppressWarnings("unchecked")
  public Map<String, Object> submitQuestionnaireAndGenerateReport(
      WebsiteAuditEntity audit,
      List<Map<String, Object>> responses,
      String actorEmail) {
    WebsiteQuestionnaireEntity qEntity =
        questionnaireRepo
            .findByAuditId(audit.getId())
            .orElseThrow(
                () ->
                    new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "Questionnaire has not been generated for this audit yet."));

    WebsiteQuestionnaireResponseEntity respEntity = new WebsiteQuestionnaireResponseEntity();
    respEntity.setId("wqrp-" + UUID.randomUUID().toString().substring(0, 8));
    respEntity.setAuditId(audit.getId());
    respEntity.setQuestionnaireId(qEntity.getId());
    respEntity.setResponsesJson(writeJson(responses));
    respEntity.setSubmittedBy(actorEmail);
    responseRepo.save(respEntity);

    qEntity.setStatus("COMPLETED");
    qEntity.setUpdatedAt(Instant.now());
    questionnaireRepo.save(qEntity);

    // Merge USER_PROVIDED answers into normalized evidence ledger (leaving markedUnknown as UNKNOWN!)
    List<Map<String, Object>> normalized = parseMapList(audit.getNormalizedEvidenceJson());
    String nowIso = Instant.now().toString();
    Map<String, Object> answerLookup = new LinkedHashMap<>();
    for (Map<String, Object> ans : responses) {
      String qid = str(ans.get("id"));
      boolean unknown = Boolean.TRUE.equals(ans.get("unknown")) || ans.get("value") == null || String.valueOf(ans.get("value")).isBlank();
      Object val = unknown ? null : ans.get("value");
      answerLookup.put(qid, val);

      Map<String, Object> evItem = new LinkedHashMap<>();
      evItem.put("parameter", "questionnaire_" + qid);
      evItem.put("value", val);
      evItem.put("classification", unknown ? "UNKNOWN" : "USER_PROVIDED");
      evItem.put("confidence", unknown ? 0.0 : 1.0);
      evItem.put("collectionMethod", "adaptive_questionnaire_response");
      evItem.put(
          "evidence",
          List.of(
              Map.of(
                  "source", "operator_questionnaire",
                  "detail", unknown ? "Explicitly marked UNKNOWN by user" : "Provided by operator")));
      evItem.put("measuredAt", nowIso);
      normalized.add(evItem);
    }
    audit.setNormalizedEvidenceJson(writeJson(normalized));
    updateAuditProgress(audit, "RUNNING_FINAL_AI", "FINAL_INFRASTRUCTURE_ANALYSIS", null);

    // Deterministic Cost Engine Integration (ONLY when user provided sizing inputs — never invented!)
    Map<String, Object> deterministicCost = computeDeterministicCostIfSufficientEvidence(audit, answerLookup);

    Map<String, Object> findingsBundle = getAuditFindingsDto(audit);
    Map<String, Object> workloadProfile = deriveCalculatorWorkloadProfile(audit, findingsBundle, answerLookup);
    Map<String, Object> reverseIrm =
        synthesizeReverseIrmArchitecture(audit, findingsBundle, answerLookup, deterministicCost, workloadProfile);

    // Sync to authenticated project's Canonical IRM when projectId is attached and traffic is provided
    if (audit.getOrganizationId() != null
        && audit.getProjectId() != null
        && !audit.getProjectId().isBlank()
        && Boolean.TRUE.equals(workloadProfile.get("trafficKnown"))) {
      try {
        canonicalIrmService.updateWorkload(
            audit.getProjectId(), audit.getOrganizationId(), workloadProfile, true, actorEmail);
        canonicalIrmService.updateArchitecture(
            audit.getProjectId(), audit.getOrganizationId(), reverseIrm, actorEmail);
      } catch (Exception syncEx) {
        log.debug("Optional project IRM sync skipped for {}: {}", audit.getProjectId(), syncEx.getMessage());
      }
    }

    var initialAiOpt = aiRepo.findFirstByAuditIdAndPhaseOrderByCreatedAtDesc(audit.getId(), "INITIAL_AUDIT");
    Map<String, Object> initialAiJson =
        initialAiOpt.map(a -> parseMap(a.getStructuredOutputJson())).orElse(Map.of());

    String finalSystemPrompt =
        "You are MEGHASTRA's Principal Cloud Architect AI powered by Qwen. "
            + "Combine the OBSERVED website audit evidence and USER_PROVIDED questionnaire answers. "
            + "STRICT RULES: NEVER invent monthly cloud costs or unprovided metrics. Where answers are UNKNOWN, state assumptions and trade-offs explicitly. "
            + "Return ONLY a valid JSON object.";

    Map<String, Object> finalInput = new LinkedHashMap<>();
    finalInput.put("overview", findingsBundle.get("overview"));
    finalInput.put("technologies", findingsBundle.get("technologies"));
    finalInput.put("hosting", findingsBundle.get("hosting"));
    finalInput.put("performance", findingsBundle.get("performance"));
    finalInput.put("security", findingsBundle.get("security"));
    finalInput.put("questionnaireAnswers", answerLookup);
    finalInput.put(
        "deterministicCostSummary",
        deterministicCost.get("sufficientEvidence") == Boolean.TRUE
            ? Map.of(
                "recommendedServiceModel", deterministicCost.get("recommendedServiceModel"),
                "recommendedDeploymentModel", deterministicCost.get("recommendedDeploymentModel"),
                "estimatedMonthlyCostINR", deterministicCost.get("estimatedMonthlyCostINR"))
            : "INSUFFICIENT_TRAFFIC_EVIDENCE_NO_COST_COMPUTED");

    String finalUserPrompt =
        "Combined Evidence & Questionnaire JSON:\n"
            + writeJson(finalInput)
            + "\n\nReturn a JSON object with EXACTLY these keys:\n"
            + "1. \"executiveSummary\": string (3-4 sentences synthesizing findings & strategy)\n"
            + "2. \"architectureCharacteristics\": string\n"
            + "3. \"workloadCharacteristics\": string\n"
            + "4. \"infrastructureRecommendations\": array of objects {\"domain\":string,\"recommendation\":string,\"reasoning\":string,\"supportingEvidence\":string,\"confidence\":number,\"assumptions\":string,\"tradeOffs\":string,\"alternatives\":string}\n"
            + "5. \"scalabilityAssessment\": string\n"
            + "6. \"potentialBottlenecks\": array of strings\n"
            + "7. \"infrastructureRisks\": array of strings\n"
            + "8. \"alternativeArchitectures\": array of strings\n"
            + "9. \"assumptionsAndLimitations\": array of strings";

    InferenceService.ValidatedInferenceResult finalAi =
        inferenceService.executeStructuredJsonInference(
            finalSystemPrompt, finalUserPrompt, FINAL_AI_REQUIRED_KEYS);

    WebsiteAiAnalysisEntity finalAiEntity = new WebsiteAiAnalysisEntity();
    finalAiEntity.setId("waia-" + UUID.randomUUID().toString().substring(0, 8));
    finalAiEntity.setAuditId(audit.getId());
    finalAiEntity.setPhase("FINAL_INFRASTRUCTURE");
    finalAiEntity.setModelProfile(finalAi.modelProfile());
    finalAiEntity.setModelId(finalAi.modelId());
    finalAiEntity.setValidationStatus(finalAi.validationStatus());
    finalAiEntity.setStructuredOutputJson(finalAi.structuredJson() != null ? writeJson(finalAi.structuredJson()) : null);
    finalAiEntity.setRawModelOutput(finalAi.rawOutput());
    finalAiEntity.setPromptTokens(finalAi.promptTokens());
    finalAiEntity.setCompletionTokens(finalAi.completionTokens());
    finalAiEntity.setInferenceLatencyMs(finalAi.latencyMs());
    finalAiEntity.setRetryCount(finalAi.retryCount());
    finalAiEntity.setErrorMessage(truncate(finalAi.errorMessage(), 950));
    aiRepo.save(finalAiEntity);

    Map<String, Object> timings = parseMap(audit.getStageTimingsJson());
    timings.put("finalAiMs", finalAi.latencyMs());
    audit.setStageTimingsJson(writeJson(timings));

    // Build and Persist Complete 20-Section Website Intelligence Report
    List<Map<String, Object>> twentySections =
        buildTwentyReportSections(
            audit,
            findingsBundle,
            initialAiJson,
            responses,
            finalAi.structuredJson(),
            finalAi.validationStatus(),
            finalAi.errorMessage(),
            deterministicCost,
            reverseIrm);

    WebsiteAuditReportEntity report =
        reportRepo.findByAuditId(audit.getId()).orElseGet(WebsiteAuditReportEntity::new);
    if (report.getId() == null) {
      report.setId("wrpt-" + UUID.randomUUID().toString().substring(0, 8));
      report.setAuditId(audit.getId());
    }
    report.setOrganizationId(audit.getOrganizationId());
    report.setReportTitle("MEGHASTRA WEBSITE INTELLIGENCE REPORT — " + audit.getHostname());
    report.setReportStatus(finalAi.success() ? "COMPLETE" : "COMPLETE_AI_DEGRADED");
    report.setDeterministicCostJson(writeJson(deterministicCost));
    report.setReverseIrmJson(writeJson(reverseIrm));
    report.setWorkloadProfileJson(writeJson(workloadProfile));
    report.setSectionsJson(writeJson(twentySections));
    report.setGeneratedAt(Instant.now());
    reportRepo.save(report);

    if (Boolean.TRUE.equals(deterministicCost.get("sufficientEvidence"))
        && simulationRepo.findTop30ByAuditIdOrderByCreatedAtDesc(audit.getId()).isEmpty()) {
      runAuditSimulationPreset(audit, Map.of("preset", "autoscaling"), actorEmail);
    }

    audit.setStatus(finalAi.success() ? "REPORT_READY" : "FAILED_AI");
    audit.setCurrentStage("REPORT_READY");
    audit.setCompletedAt(Instant.now());
    audit.setFailureReason(finalAi.success() ? null : "Final AI stage status: " + finalAi.validationStatus() + " (" + finalAi.errorMessage() + ")");
    audit.setUpdatedAt(Instant.now());
    auditRepo.save(audit);

    return getReportDto(audit);
  }

  // --- Adaptive Conditional Questionnaire Builder (Part 7) ---

  @SuppressWarnings("unchecked")
  private List<Map<String, Object>> buildAdaptiveQuestions(
      Map<String, Object> findings, Map<String, Object> initialAi) {
    List<Map<String, Object>> questions = new ArrayList<>();
    Map<String, Object> overview = (Map<String, Object>) findings.getOrDefault("overview", Map.of());
    Map<String, Object> complexity =
        overview.get("complexityIndicators") instanceof Map<?, ?> c
            ? (Map<String, Object>) c
            : Map.of();
    List<Map<String, Object>> techs =
        findings.get("technologies") instanceof List<?> l
            ? (List<Map<String, Object>>) l
            : List.of();
    String techNamesLow =
        techs.stream().map(t -> str(t.get("name")).toLowerCase(Locale.ROOT)).reduce("", (a, b) -> a + " " + b);
    String aiClassLow =
        initialAi != null && initialAi.get("classifications") != null
            ? String.valueOf(initialAi.get("classifications")).toLowerCase(Locale.ROOT)
            : "";
    String hostLow = str(overview.get("hostname")).toLowerCase(Locale.ROOT);

    // Core unobservable workload & architecture questions
    questions.add(qDef("expected_daily_users", "Expected Daily Active Users (DAU)?", "number", List.of(), "Public website crawling cannot observe real visitor volume (classified UNKNOWN). Needed for deterministic capacity sizing.", "Traffic & Scale", "6500"));
    questions.add(qDef("concurrent_users", "Expected Peak Concurrent Users?", "number", List.of(), "Determines connection pool limits, session memory, and load balancer concurrency.", "Traffic & Scale", "850"));
    questions.add(qDef("peak_rps", "Expected Peak Requests Per Second (RPS)?", "number", List.of(), "Required by MEGHASTRA's deterministic autoscaling formula ceil(RPS / (capacity * 0.70)).", "Traffic & Scale", "380"));
    questions.add(qDef("traffic_pattern", "Is traffic steady/predictable or subject to sharp spikes?", "select", List.of("Steady business-hours curve", "Sharp diurnal / event spikes", "Unpredictable viral bursts"), "Determines whether reactive autoscaling (1-hour VM boot lag) needs predictive pre-warming.", "Traffic & Scale", "Sharp diurnal / event spikes"));
    questions.add(qDef("database_engine", "Primary Database Engine used by the backend?", "select", List.of("PostgreSQL", "MySQL / MariaDB", "MongoDB", "SQL Server / Oracle", "None (Stateless / Static)"), "Database tier is isolated from public HTTP probing and remains UNKNOWN without operator input.", "Data & Storage", "PostgreSQL"));
    questions.add(qDef("database_size_gb", "Approximate Database + Object Storage Volume (GB)?", "number", List.of(), "Determines persistent SSD storage cost (₹2/GB/mo on ABES rate card) and PITR backup window.", "Data & Storage", "500"));
    questions.add(qDef("availability_sla", "Required Application Availability SLA?", "select", List.of("99.5% (Standard Single-AZ)", "99.9% (Production)", "99.95% (Multi-AZ High Availability)", "99.99% (Mission-Critical Active-Active)"), "Determines Multi-AZ database standby and redundant load balancer requirements.", "Governance & SLA", "99.95% (Multi-AZ High Availability)"));
    questions.add(qDef("data_residency", "Do you have strict national/regional data residency requirements?", "select", List.of("Yes — India (ap-south-1) Sovereign Residency", "Yes — EU / GDPR Residency", "No strict geographic restriction"), "Drives Public Cloud vs Hybrid / Community Cloud deployment model selection.", "Governance & SLA", "Yes — India (ap-south-1) Sovereign Residency"));
    questions.add(qDef("monthly_budget_inr", "Target Monthly Cloud Infrastructure Budget (INR)?", "number", List.of(), "Enables FinOps budget guardrail comparison against deterministic TCO options.", "FinOps & Priority", "45000"));
    questions.add(qDef("primary_priority", "Highest Infrastructure Engineering Priority?", "select", List.of("Balanced Cost & Reliability", "Lowest Monthly Cost", "Low Tail Latency & High Throughput", "Maximum Security & Compliance"), "Weights trade-offs between On-Demand IaaS, Reserved IaaS, Managed PaaS, and SaaS.", "FinOps & Priority", "Balanced Cost & Reliability"));

    // Conditional Branch 1: E-Commerce / Payment Indicators
    boolean isEcommerce =
        Boolean.TRUE.equals(complexity.get("hasCommerceOrCheckoutRoutes"))
            || techNamesLow.contains("shopify")
            || techNamesLow.contains("woocommerce")
            || techNamesLow.contains("stripe")
            || techNamesLow.contains("razorpay")
            || aiClassLow.contains("e-commerce");
    if (isEcommerce) {
      questions.add(
          qDef(
              "ecom_peak_multiplier",
              "E-Commerce Detected: What peak traffic multiplier occurs during flash sales or festive checkouts?",
              "select",
              List.of("2x normal peak", "5x flash-sale surge", "10x+ seasonal mega-sale"),
              "Triggered because commerce/payment indicators were observed during crawling; checkout writes require ACID lock headroom.",
              "Conditional · E-Commerce",
              "5x flash-sale surge"));
    }

    // Conditional Branch 2: Educational / Academic ERP Indicators
    boolean isEdu =
        hostLow.endsWith(".edu")
            || hostLow.contains(".ac.")
            || aiClassLow.contains("education");
    if (isEdu) {
      questions.add(
          qDef(
              "edu_exam_concurrency",
              "Educational Platform Detected: Do semester exams or result publications create synchronized student surges?",
              "select",
              List.of("Yes — synchronized exam/result bursts", "Moderate registration surges only", "No"),
              "Triggered by academic domain/content indicators; synchronized morning exam logins require pre-warmed compute.",
              "Conditional · Educational ERP",
              "Yes — synchronized exam/result bursts"));
    }

    // Conditional Branch 3: SaaS / Authenticated App Portal Indicators
    boolean isSaas =
        Boolean.TRUE.equals(complexity.get("hasAuthOrPortalRoutes"))
            || Boolean.TRUE.equals(complexity.get("spaHydrationDetected"))
            || aiClassLow.contains("saas");
    if (isSaas) {
      questions.add(
          qDef(
              "saas_tenant_isolation",
              "Application Portal Detected: What multi-tenant isolation model is required?",
              "select",
              List.of("Shared DB with Row-Level Security (RLS)", "Isolated Schema per Tenant", "Dedicated Cluster per Enterprise Tenant", "Single-Tenant Application"),
              "Triggered by SPA/authenticated portal routes observed on the website.",
              "Conditional · Multi-Tenancy",
              "Shared DB with Row-Level Security (RLS)"));
    }

    // Conditional Branch 4: AI / Inference Question
    questions.add(
        qDef(
            "uses_ai_inference",
            "Does the backend execute AI/LLM or GPU inference workloads?",
            "select",
            List.of("No AI/GPU workloads", "External LLM API calls only", "Self-hosted GPU model serving (OS/CUDA control required)"),
            "Self-hosted GPU inference mandates OS/kernel driver control (IaaS) rather than standard PaaS.",
            "Conditional · AI & Compute",
            "No AI/GPU workloads"));

    // Append up to 2 unique AI-planned questions from Qwen if non-duplicative
    if (initialAi != null && initialAi.get("suggestedQuestions") instanceof List<?> aiQs) {
      int added = 0;
      for (Object item : aiQs) {
        if (added >= 2 || !(item instanceof Map<?, ?> mq)) continue;
        String qText = str(mq.get("question")).trim();
        if (qText.isBlank()) continue;
        questions.add(
            qDef(
                "ai_followup_" + (added + 1),
                qText,
                "text",
                List.of(),
                mq.get("whyAsked") != null
                    ? str(mq.get("whyAsked"))
                    : "Generated by Qwen model to resolve domain-specific architecture uncertainty.",
                "AI-Generated Follow-Up",
                ""));
        added++;
      }
    }

    return questions;
  }

  private Map<String, Object> qDef(
      String id,
      String question,
      String inputType,
      List<String> options,
      String whyAsked,
      String category,
      String placeholder) {
    Map<String, Object> m = new LinkedHashMap<>();
    m.put("id", id);
    m.put("question", question);
    m.put("inputType", inputType);
    m.put("options", options);
    m.put("whyAsked", whyAsked);
    m.put("category", category);
    m.put("placeholder", placeholder);
    m.put("allowUnknown", true);
    return m;
  }

  // --- Deterministic Cost Integration (Never Invents Costs When Evidence Is Insufficient!) ---

  private Map<String, Object> computeDeterministicCostIfSufficientEvidence(
      WebsiteAuditEntity audit, Map<String, Object> answers) {
    int dau = toInt(answers.get("expected_daily_users"), -1);
    int peakRps = toInt(answers.get("peak_rps"), -1);
    int concurrent = toInt(answers.get("concurrent_users"), -1);

    if (dau <= 0 && peakRps <= 0 && concurrent <= 0) {
      return Map.of(
          "sufficientEvidence", false,
          "reason",
              "User marked traffic/user parameters as UNKNOWN. In accordance with MEGHASTRA reliability rules, authoritative monthly cloud costs are NOT invented when workload volume is unknown.");
    }

    int resolvedUsers = dau > 0 ? dau : Math.max(100, concurrent * 6);
    int resolvedRps = peakRps > 0 ? peakRps : Math.max(15, (concurrent > 0 ? concurrent / 3 : resolvedUsers / 25));
    int storageGb = Math.max(50, toInt(answers.get("database_size_gb"), 250));
    int transferGb = Math.max(100, resolvedUsers / 5);

    String aiMode = str(answers.get("uses_ai_inference")).toLowerCase(Locale.ROOT);
    boolean osControl = aiMode.contains("self-hosted") || aiMode.contains("gpu");
    String residency = str(answers.get("data_residency")).toLowerCase(Locale.ROOT);
    boolean strictResidency = residency.contains("yes");

    Map<String, Object> req = new LinkedHashMap<>();
    req.put("applicationName", audit.getHostname() != null ? audit.getHostname() : audit.getTargetUrl());
    req.put("expectedUsers", resolvedUsers);
    req.put("concurrentUsers", concurrent > 0 ? concurrent : Math.max(20, resolvedUsers / 8));
    req.put("peakRps", resolvedRps);
    req.put("storageGB", storageGb);
    req.put("monthlyDataTransferGB", transferGb);
    req.put("osControlRequired", osControl);
    req.put("strictDataResidency", strictResidency);

    Map<String, Object> calc = new LinkedHashMap<>(costEngine.calculateEstimate(req));
    calc.put("sufficientEvidence", true);
    calc.put("derivedInputs", req);
    return calc;
  }

  // --- 20-Section Website Intelligence Report Synthesizer (Part 9) ---

  @SuppressWarnings("unchecked")
  private List<Map<String, Object>> buildTwentyReportSections(
      WebsiteAuditEntity audit,
      Map<String, Object> findings,
      Map<String, Object> initialAi,
      List<Map<String, Object>> responses,
      Map<String, Object> finalAi,
      String aiStatus,
      String aiError,
      Map<String, Object> detCost,
      Map<String, Object> reverseIrm) {
    Map<String, Object> ov = (Map<String, Object>) findings.getOrDefault("overview", Map.of());
    List<Map<String, Object>> techs = (List<Map<String, Object>>) findings.getOrDefault("technologies", List.of());
    Map<String, Object> host = (Map<String, Object>) findings.getOrDefault("hosting", Map.of());
    Map<String, Object> perf = (Map<String, Object>) findings.getOrDefault("performance", Map.of());
    Map<String, Object> sec = (Map<String, Object>) findings.getOrDefault("security", Map.of());
    List<Map<String, Object>> norm = parseMapList(audit.getNormalizedEvidenceJson());

    List<Map<String, Object>> s = new ArrayList<>();

    s.add(sec("01", "Executive Summary",
        finalAi != null ? str(finalAi.get("executiveSummary"))
            : "Passive technical audit completed for " + audit.getTargetUrl() + ". Review normalized evidence and deterministic cost breakdown below (AI synthesis status: " + aiStatus + ").",
        List.of("Target URL: " + audit.getTargetUrl(), "Pages Crawled: " + ov.getOrDefault("pagesCrawled", 1), "AI Validation Status: " + aiStatus)));

    s.add(sec("02", "Website Overview",
        "Entry HTTP Status " + ov.getOrDefault("entryStatusCode", 200) + " over " + ov.getOrDefault("httpVersion", "HTTP/1.1") + " (" + ov.getOrDefault("htmlBytes", 0) + " HTML bytes). Title: " + ov.getOrDefault("title", "—"),
        List.of("Final Resolved URL: " + ov.getOrDefault("finalUrl", audit.getTargetUrl()), "Internal Links Observed: " + ov.getOrDefault("internalLinksCount", 0) + " | External Links: " + ov.getOrDefault("externalLinksCount", 0), "robots.txt Present: " + ov.getOrDefault("robotsTxtPresent", false) + " | Sitemap Detected: " + ov.getOrDefault("sitemapPresent", false))));

    s.add(sec("03", "Application Classification",
        initialAi != null && initialAi.get("classifications") != null
            ? "AI-verified classifications based on DOM structure, routes, and detected SDKs: " + initialAi.get("classifications")
            : "Classified from observed crawl complexity indicators.",
        List.of("Important Routes Observed: " + ov.getOrDefault("importantRoutes", List.of()))));

    s.add(sec("04", "Technology Stack",
        initialAi != null && initialAi.get("technologyInterpretation") != null
            ? str(initialAi.get("technologyInterpretation"))
            : "Detected " + techs.size() + " evidence-backed technology component(s).",
        techs.isEmpty()
            ? List.of("No third-party SPA or CMS framework fingerprint exposed in public HTML/headers.")
            : techs.stream().map(t -> t.get("name") + " [" + t.get("category") + " · " + t.get("classification") + " · conf=" + t.get("confidence") + "]").toList()));

    s.add(sec("05", "Hosting Intelligence",
        initialAi != null && initialAi.get("hostingInterpretation") != null
            ? str(initialAi.get("hostingInterpretation"))
            : "Edge CDN Detected: " + host.getOrDefault("cdnDetected", false) + " (" + host.getOrDefault("cdnProvider", "None") + "). Internal origin server specs remain UNKNOWN.",
        List.of("Server Header: " + host.getOrDefault("serverHeader", "Not disclosed"), "Reverse Proxy: " + host.getOrDefault("reverseProxy", "Not disclosed"), "Compression: " + host.getOrDefault("compression", "none") + " | Cache-Control: " + host.getOrDefault("cacheControl", "Not set"))));

    s.add(sec("06", "DNS and Network Observations",
        "Resolved IP addresses and authoritative DNS records inspected passively via dnspython.",
        List.of("Resolved IPs: " + host.getOrDefault("resolvedIps", List.of()), "DNS Records: " + writeJson(host.getOrDefault("dnsRecords", Map.of())))));

    s.add(sec("07", "Performance Assessment",
        initialAi != null && initialAi.get("performanceInterpretation") != null
            ? str(initialAi.get("performanceInterpretation"))
            : "Measured from single-location passive socket instrumentation (" + perf.getOrDefault("measurementEnvironment", "") + ").",
        List.of("DNS Lookup: " + perf.getOrDefault("dnsLookupMs", 0) + " ms | TCP Connect: " + perf.getOrDefault("tcpConnectMs", 0) + " ms | TLS Handshake: " + perf.getOrDefault("tlsHandshakeMs", "N/A") + " ms", "TTFB: " + perf.getOrDefault("ttfbMs", 0) + " ms | Total Entry Download: " + perf.getOrDefault("totalResponseMs", 0) + " ms", "Sampled Asset Weights — HTML: " + perf.getOrDefault("htmlTransferBytes", 0) + " B, JS: " + perf.getOrDefault("sampledJsBytes", 0) + " B, CSS: " + perf.getOrDefault("sampledCssBytes", 0) + " B, Images: " + perf.getOrDefault("sampledImageBytes", 0) + " B")));

    s.add(sec("08", "Security Configuration Assessment",
        initialAi != null && initialAi.get("securityInterpretation") != null
            ? str(initialAi.get("securityInterpretation"))
            : "Passive HTTP response header and X.509 certificate inspection (HTTPS alone does not guarantee security).",
        List.of("HTTPS Enabled: " + sec.getOrDefault("httpsAvailable", false) + " | Valid TLS Certificate: " + sec.getOrDefault("tlsCertificateValid", false), "Passive Header Hygiene Score: " + sec.getOrDefault("passiveHeaderHygienePct", 0) + "%", "Missing Recommended Headers: " + sec.getOrDefault("missingHeaders", List.of()))));

    s.add(sec("09", "Application Architecture Indicators",
        finalAi != null ? str(finalAi.get("architectureCharacteristics")) : "Derived from crawled link graph, form count, and SPA hydration markers.",
        List.of("Workload Profile: " + (finalAi != null ? str(finalAi.get("workloadCharacteristics")) : "See questionnaire responses."))));

    List<String> reqBullets = new ArrayList<>();
    if (initialAi != null && initialAi.get("infrastructureRequirements") instanceof Map<?, ?> ir) {
      ir.forEach((k, v) -> reqBullets.add(k + ": " + v));
    }
    s.add(sec("10", "Infrastructure Requirements",
        "Evidence-backed requirements across compute, storage, database, networking, CDN, caching, load balancing, monitoring, backups, availability, and security.",
        reqBullets));

    s.add(sec("11", "Scalability Assessment",
        finalAi != null ? str(finalAi.get("scalabilityAssessment")) : "Evaluate horizontal stateless scaling behind an L7 load balancer with 70% target CPU utilization and 1-hour VM cold-boot pre-warming.",
        List.of()));

    s.add(sec("12", "Potential Bottlenecks",
        "Technical latency, caching, and capacity bottlenecks identified from audit measurements and workload responses.",
        finalAi != null && finalAi.get("potentialBottlenecks") instanceof List<?> pb ? pb.stream().map(String::valueOf).toList() : List.of("Uncompressed or uncached origin responses can saturate bandwidth under burst RPS.")));

    s.add(sec("13", "Infrastructure Risks",
        "Operational, security, availability, and single-point-of-failure risks.",
        finalAi != null && finalAi.get("infrastructureRisks") instanceof List<?> irk ? irk.stream().map(String::valueOf).toList() : List.of("Missing CSP/HSTS headers increase browser-side downgrade and XSS exposure.")));

    List<String> unknowns =
        norm.stream()
            .filter(item -> "UNKNOWN".equals(item.get("classification")))
            .map(item -> String.valueOf(item.get("parameter")))
            .toList();
    s.add(sec("14", "Missing Information",
        "Parameters remaining UNKNOWN after passive crawling and operator questionnaire submission (never converted into fabricated facts).",
        unknowns.isEmpty() ? List.of("All core sizing parameters were supplied via questionnaire.") : unknowns));

    s.add(sec("15", "Questionnaire Responses",
        "Operator-supplied answers collected via MEGHASTRA Adaptive Questionnaire.",
        responses.stream().map(r -> r.get("id") + " = " + (Boolean.TRUE.equals(r.get("unknown")) ? "UNKNOWN" : r.get("value"))).toList()));

    s.add(sec("16", "AI Infrastructure Analysis",
        "Structured interpretation generated by configured Qwen Apache-2.0 model (Validation: " + aiStatus + (aiError != null ? " — " + aiError : "") + ").",
        List.of("Authoritative financial figures are strictly delegated to MEGHASTRA DeterministicCloudEngineService.")));

    List<String> compBullets = new ArrayList<>();
    if (finalAi != null && finalAi.get("infrastructureRecommendations") instanceof List<?> recs) {
      for (Object ro : recs) {
        if (ro instanceof Map<?, ?> rm) {
          compBullets.add(
              str(rm.get("domain"))
                  + ": "
                  + str(rm.get("recommendation"))
                  + " (Confidence: "
                  + (rm.get("confidence") != null ? rm.get("confidence") : 0.85)
                  + " | Evidence: "
                  + str(rm.get("supportingEvidence"))
                  + ")");
        } else {
          compBullets.add(String.valueOf(ro));
        }
      }
    }
    if (Boolean.TRUE.equals(detCost.get("sufficientEvidence"))) {
      compBullets.add(
          "Deterministic TCO Sizing ("
              + detCost.get("pricingSource")
              + "): Recommended "
              + detCost.get("recommendedServiceModel")
              + " on "
              + detCost.get("recommendedDeploymentModel")
              + " at INR "
              + detCost.get("estimatedMonthlyCostINR")
              + "/month (3-Year TCO: INR "
              + detCost.getOrDefault("threeYearTcoINR", "—")
              + " | 5-Year TCO: INR "
              + detCost.getOrDefault("fiveYearTcoINR", "—")
              + ").");
    } else {
      compBullets.add("Deterministic Cost Engine Note: " + str(detCost.get("reason")));
    }
    if (reverseIrm != null && reverseIrm.get("resources") instanceof List<?> irmNodes) {
      for (Object no : irmNodes) {
        if (no instanceof Map<?, ?> nm && !"users".equals(nm.get("category"))) {
          compBullets.add(
              "IRM Component ["
                  + nm.get("category")
                  + "] "
                  + nm.get("name")
                  + " — Reason: "
                  + (nm.get("reason") != null
                      ? nm.get("reason")
                      : "Proposed in reverse canonical topology."));
        }
      }
    }
    s.add(sec("17", "Recommended Infrastructure Components",
        "Recommended architecture tiers and deterministic TCO integration.",
        compBullets));

    s.add(sec("18", "Alternative Architecture Considerations",
        "Trade-offs across alternative service and deployment models.",
        finalAi != null && finalAi.get("alternativeArchitectures") instanceof List<?> alts ? alts.stream().map(String::valueOf).toList() : List.of("Compare On-Demand IaaS vs 40%-discounted Reserved IaaS vs Managed PaaS.")));

    s.add(sec("19", "Assumptions and Limitations",
        "Epistemic boundaries of passive external website analysis and single-vantage-point socket timing.",
        finalAi != null && finalAi.get("assumptionsAndLimitations") instanceof List<?> lims ? lims.stream().map(String::valueOf).toList() : List.of("Passive HTTP/DNS inspection cannot observe private VPC topology, database indexes, or internal IAM policies.")));

    long obsCount = norm.stream().filter(i -> "OBSERVED".equals(i.get("classification"))).count();
    long infCount = norm.stream().filter(i -> "INFERRED".equals(i.get("classification"))).count();
    long usrCount = norm.stream().filter(i -> "USER_PROVIDED".equals(i.get("classification"))).count();
    long unkCount = norm.stream().filter(i -> "UNKNOWN".equals(i.get("classification"))).count();
    s.add(sec("20", "Evidence and Confidence Appendix",
        "Summary of " + norm.size() + " normalized findings classified under OBSERVED, INFERRED, USER_PROVIDED, and UNKNOWN.",
        List.of("OBSERVED: " + obsCount, "INFERRED: " + infCount, "USER_PROVIDED: " + usrCount, "UNKNOWN: " + unkCount)));

    return s;
  }

  private Map<String, Object> sec(String number, String title, String summary, List<String> bullets) {
    Map<String, Object> m = new LinkedHashMap<>();
    m.put("number", number);
    m.put("title", title);
    m.put("summary", summary);
    m.put("bullets", bullets);
    return m;
  }

  // --- Read / DTO Builders ---

  public Map<String, Object> toStatusDto(WebsiteAuditEntity a) {
    Map<String, Object> m = new LinkedHashMap<>();
    m.put("auditId", a.getId());
    m.put("targetUrl", a.getTargetUrl());
    m.put("normalizedUrl", a.getNormalizedUrl());
    m.put("finalUrl", a.getFinalUrl());
    m.put("hostname", a.getHostname());
    m.put("status", a.getStatus());
    m.put("currentStage", a.getCurrentStage());
    m.put("stageTimingsMs", parseMap(a.getStageTimingsJson()));
    m.put("retryCount", a.getRetryCount());
    m.put("failureReason", a.getFailureReason());
    m.put("createdAt", a.getCreatedAt().toString());
    m.put("updatedAt", a.getUpdatedAt().toString());
    m.put("completedAt", a.getCompletedAt() != null ? a.getCompletedAt().toString() : null);
    return m;
  }

  public Map<String, Object> getAuditFindingsDto(WebsiteAuditEntity audit) {
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("auditId", audit.getId());
    out.put("status", audit.getStatus());
    out.put("overview", parseMap(audit.getOverviewJson()));
    out.put("pages", pageRepo.findByAuditIdOrderByDepthAsc(audit.getId()));
    out.put(
        "technologies",
        techRepo.findByAuditIdOrderByConfidenceDesc(audit.getId()).stream()
            .map(
                t ->
                    Map.of(
                        "id", t.getId(),
                        "name", t.getName(),
                        "category", t.getCategory(),
                        "classification", t.getClassification(),
                        "confidence", t.getConfidence(),
                        "evidence", parseMapList(t.getEvidenceJson())))
            .toList());

    infraRepo
        .findByAuditId(audit.getId())
        .ifPresent(
            inf -> {
              Map<String, Object> hm = new LinkedHashMap<>();
              hm.put("hostname", inf.getHostname());
              hm.put("resolvedIps", parseList(inf.getResolvedIpsJson()));
              hm.put("dnsRecords", parseMap(inf.getDnsRecordsJson()));
              hm.put("httpProtocol", inf.getHttpProtocol());
              hm.put("serverHeader", inf.getServerHeader());
              hm.put("cdnDetected", inf.isCdnDetected());
              hm.put("cdnProvider", inf.getCdnProvider());
              hm.put("reverseProxy", inf.getReverseProxy());
              hm.put("compression", inf.getCompression());
              hm.put("cacheControl", inf.getCacheControl());
              hm.put("hostingIndicators", parseMapList(inf.getHostingIndicatorsJson()));
              hm.put("tlsCertificate", parseMap(inf.getTlsCertificateJson()));
              out.put("hosting", hm);
            });

    perfRepo
        .findByAuditId(audit.getId())
        .ifPresent(
            pf -> {
              Map<String, Object> pm = new LinkedHashMap<>();
              pm.put("measurementEnvironment", pf.getMeasurementEnvironment());
              pm.put("dnsLookupMs", pf.getDnsLookupMs());
              pm.put("tcpConnectMs", pf.getTcpConnectMs());
              pm.put("tlsHandshakeMs", pf.getTlsHandshakeMs());
              pm.put("ttfbMs", pf.getTtfbMs());
              pm.put("totalResponseMs", pf.getTotalResponseMs());
              pm.put("htmlTransferBytes", pf.getHtmlTransferBytes());
              pm.put("sampledJsBytes", pf.getSampledJsBytes());
              pm.put("sampledCssBytes", pf.getSampledCssBytes());
              pm.put("sampledImageBytes", pf.getSampledImageBytes());
              pm.put("totalResourceReferences", pf.getTotalResourceReferences());
              pm.put("compressionEnabled", pf.isCompressionEnabled());
              pm.put("cachingConfigured", pf.isCachingConfigured());
              pm.put("lighthouse", parseMap(pf.getLighthouseJson()));
              out.put("performance", pm);
            });

    secRepo
        .findByAuditId(audit.getId())
        .ifPresent(
            sc -> {
              Map<String, Object> sm = new LinkedHashMap<>();
              sm.put("httpsAvailable", sc.isHttpsAvailable());
              sm.put("redirectedToHttps", sc.isRedirectedToHttps());
              sm.put("tlsCertificateValid", sc.isTlsCertificateValid());
              sm.put("hstsPresent", sc.isHstsPresent());
              sm.put("cspPresent", sc.isCspPresent());
              sm.put("xContentTypeOptionsNosniff", sc.isxContentTypeOptionsNosniff());
              sm.put("referrerPolicyPresent", sc.isReferrerPolicyPresent());
              sm.put("permissionsPolicyPresent", sc.isPermissionsPolicyPresent());
              sm.put("mixedContentDetected", sc.isMixedContentDetected());
              sm.put("passiveHeaderHygienePct", sc.getPassiveHeaderHygienePct());
              sm.put("missingHeaders", parseList(sc.getMissingHeadersJson()));
              sm.put("cookies", parseMapList(sc.getCookiesJson()));
              out.put("security", sm);
            });

    out.put("normalizedEvidence", parseMapList(audit.getNormalizedEvidenceJson()));
    return out;
  }

  public Map<String, Object> getQuestionnaireDto(WebsiteAuditEntity audit) {
    WebsiteQuestionnaireEntity q =
        questionnaireRepo
            .findByAuditId(audit.getId())
            .orElseThrow(
                () ->
                    new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Questionnaire not yet available for audit " + audit.getId()));
    var latestResp = responseRepo.findFirstByAuditIdOrderBySubmittedAtDesc(audit.getId());

    Map<String, Object> out = new LinkedHashMap<>();
    out.put("questionnaireId", q.getId());
    out.put("auditId", audit.getId());
    out.put("status", q.getStatus());
    out.put("questions", parseMapList(q.getQuestionsJson()));
    out.put(
        "savedResponses",
        latestResp.map(r -> parseMapList(r.getResponsesJson())).orElse(List.of()));
    return out;
  }

  public Map<String, Object> getFullAuditDetails(WebsiteAuditEntity audit) {
    Map<String, Object> out = new LinkedHashMap<>(toStatusDto(audit));
    out.put("findings", getAuditFindingsDto(audit));

    aiRepo
        .findFirstByAuditIdAndPhaseOrderByCreatedAtDesc(audit.getId(), "INITIAL_AUDIT")
        .ifPresent(a -> out.put("initialAiAnalysis", toAiDto(a)));

    aiRepo
        .findFirstByAuditIdAndPhaseOrderByCreatedAtDesc(audit.getId(), "FINAL_INFRASTRUCTURE")
        .ifPresent(a -> out.put("finalAiAnalysis", toAiDto(a)));

    questionnaireRepo
        .findByAuditId(audit.getId())
        .ifPresent(q -> out.put("questionnaire", getQuestionnaireDto(audit)));

    reportRepo
        .findByAuditId(audit.getId())
        .ifPresent(
            r -> {
              out.put("report", toReportDto(audit, r));
              out.put("reverseIrm", parseMap(r.getReverseIrmJson()));
              out.put("workloadProfile", parseMap(r.getWorkloadProfileJson()));
            });
    out.put("simulations", listAuditSimulations(audit));

    return out;
  }

  public Map<String, Object> getReportDto(WebsiteAuditEntity audit) {
    WebsiteAuditReportEntity report =
        reportRepo
            .findByAuditId(audit.getId())
            .orElseThrow(
                () ->
                    new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Website Intelligence Report has not been generated yet. Complete the questionnaire first."));
    return toReportDto(audit, report);
  }

  public byte[] exportReportPdf(WebsiteAuditEntity audit) {
    Map<String, Object> reportDto = getReportDto(audit);
    return pdfGenerator.renderReportPdf(reportDto);
  }

  private Map<String, Object> toReportDto(WebsiteAuditEntity audit, WebsiteAuditReportEntity report) {
    var finalAi = aiRepo.findFirstByAuditIdAndPhaseOrderByCreatedAtDesc(audit.getId(), "FINAL_INFRASTRUCTURE");
    String modelSummary =
        finalAi
            .map(a -> a.getModelProfile() + " · " + a.getModelId() + " (" + a.getValidationStatus() + ")")
            .orElseGet(
                () -> {
                  Map<String, Object> st = modelHealthService.getComprehensiveModelStatus();
                  return st.get("activeProfile") + " · " + st.get("activeModelId");
                });

    Map<String, Object> m = new LinkedHashMap<>();
    m.put("reportId", report.getId());
    m.put("reportTitle", report.getReportTitle());
    m.put("auditId", audit.getId());
    m.put("targetUrl", audit.getTargetUrl());
    m.put("finalUrl", audit.getFinalUrl());
    m.put("hostname", audit.getHostname());
    m.put("auditDate", audit.getCreatedAt().toString());
    m.put("generatedAt", report.getGeneratedAt().toString());
    m.put("auditStatus", audit.getStatus());
    m.put("reportStatus", report.getReportStatus());
    m.put("modelSummary", modelSummary);
    m.put("deterministicCost", parseMap(report.getDeterministicCostJson()));
    m.put("reverseIrm", parseMap(report.getReverseIrmJson()));
    m.put("workloadProfile", parseMap(report.getWorkloadProfileJson()));
    m.put("simulations", listAuditSimulations(audit));
    m.put("sections", parseMapList(report.getSectionsJson()));
    m.put("findings", getAuditFindingsDto(audit));
    m.put("normalizedEvidence", parseMapList(audit.getNormalizedEvidenceJson()));
    finalAi.ifPresent(a -> m.put("finalAiAnalysis", toAiDto(a)));
    return m;
  }

  // --- Reverse Canonical IRM Architecture, Workload Profile & Linked Simulations (Phase 5) ---

  @SuppressWarnings("unchecked")
  public Map<String, Object> deriveCalculatorWorkloadProfile(
      WebsiteAuditEntity audit, Map<String, Object> findings, Map<String, Object> answers) {
    Map<String, Object> ov = (Map<String, Object>) findings.getOrDefault("overview", Map.of());
    Map<String, Object> perf = (Map<String, Object>) findings.getOrDefault("performance", Map.of());
    List<Map<String, Object>> techs =
        (List<Map<String, Object>>) findings.getOrDefault("technologies", List.of());

    String host = audit.getHostname() != null ? audit.getHostname() : "assessed-website";
    String hostLow = host.toLowerCase(Locale.ROOT);
    String techLow =
        techs.stream().map(t -> str(t.get("name")).toLowerCase(Locale.ROOT)).reduce("", (a, b) -> a + " " + b);

    boolean isEdu = hostLow.endsWith(".edu") || hostLow.contains(".ac.");
    boolean isEcom =
        techLow.contains("shopify")
            || techLow.contains("woocommerce")
            || techLow.contains("stripe")
            || techLow.contains("razorpay");

    String templateId = isEdu ? "college-erp" : (isEcom ? "ecommerce" : "saas-app");
    String appType = isEdu ? "Enterprise Portal" : (isEcom ? "Microservices Platform" : "Web Application");
    String appCategory = isEdu ? "Education" : (isEcom ? "Retail E-Commerce" : "General");

    int dau = toInt(answers.get("expected_daily_users"), -1);
    int concurrent = toInt(answers.get("concurrent_users"), -1);
    int peakRps = toInt(answers.get("peak_rps"), -1);
    boolean trafficKnown = dau > 0 || concurrent > 0 || peakRps > 0;

    int resolvedUsers = trafficKnown ? (dau > 0 ? dau : Math.max(100, concurrent * 6)) : 0;
    int resolvedConcurrent =
        trafficKnown ? (concurrent > 0 ? concurrent : Math.max(20, resolvedUsers / 8)) : 0;
    int resolvedPeakRps =
        trafficKnown
            ? (peakRps > 0 ? peakRps : Math.max(15, resolvedConcurrent / 3))
            : 0;

    int storageGb = Math.max(50, toInt(answers.get("database_size_gb"), 250));
    int transferGb = trafficKnown ? Math.max(100, resolvedUsers / 5) : 100;
    long budgetInr = Math.max(5000L, (long) toInt(answers.get("monthly_budget_inr"), 45000));

    String aiMode = str(answers.get("uses_ai_inference")).toLowerCase(Locale.ROOT);
    boolean osControl = aiMode.contains("self-hosted") || aiMode.contains("gpu") || techLow.contains("asp.net");
    String residencyRaw = str(answers.get("data_residency"));
    boolean strictResidency =
        residencyRaw.toLowerCase(Locale.ROOT).contains("yes") || hostLow.endsWith(".in");
    String region =
        residencyRaw.toLowerCase(Locale.ROOT).contains("eu")
            ? "eu-central-1 (Frankfurt)"
            : (strictResidency ? "ap-south-1 (Mumbai)" : "us-east-1 (N. Virginia)");

    String slaRaw = str(answers.get("availability_sla"));
    double slaPct =
        slaRaw.contains("99.99")
            ? 99.99
            : (slaRaw.contains("99.95") ? 99.95 : (slaRaw.contains("99.5") ? 99.5 : 99.9));

    int observedTtfb = Math.max(80, (int) Math.round(toDouble(perf.get("ttfbMs"), 150.0)));
    int maxLatencyMs = Math.min(300, Math.max(110, observedTtfb + 60));

    // Build deterministic 24-hour curve scaled to resolvedPeakRps (or baseline 100 RPS shape if unknown)
    int curvePeak = trafficKnown ? resolvedPeakRps : 120;
    String patternLow = str(answers.get("traffic_pattern")).toLowerCase(Locale.ROOT);
    boolean sharpSpikes =
        patternLow.contains("sharp")
            || patternLow.contains("burst")
            || str(answers.get("edu_exam_concurrency")).toLowerCase(Locale.ROOT).contains("yes");
    double[] weights =
        sharpSpikes
            ? new double[] {
              0.08, 0.06, 0.05, 0.05, 0.06, 0.12, 0.28, 0.58, 0.92, 1.00, 0.96, 0.88,
              0.78, 0.84, 0.90, 0.82, 0.68, 0.55, 0.44, 0.36, 0.28, 0.22, 0.15, 0.10
            }
            : new double[] {
              0.18, 0.14, 0.12, 0.12, 0.15, 0.22, 0.38, 0.62, 0.82, 0.95, 1.00, 0.98,
              0.92, 0.94, 0.96, 0.92, 0.84, 0.72, 0.60, 0.50, 0.42, 0.34, 0.26, 0.20
            };
    List<Integer> hourlyCurve = new ArrayList<>();
    for (double w : weights) {
      hourlyCurve.add(Math.max(1, (int) Math.round(curvePeak * w)));
    }

    Map<String, Object> wl = new LinkedHashMap<>();
    wl.put("auditId", audit.getId());
    wl.put("trafficKnown", trafficKnown);
    wl.put("appName", str(ov.getOrDefault("title", "")).isBlank() ? host : host + " (" + ov.get("title") + ")");
    wl.put("templateId", templateId);
    wl.put("appType", appType);
    wl.put("appCategory", appCategory);
    wl.put("description", "Derived from passive Website Intelligence audit of " + audit.getTargetUrl());
    wl.put("expectedUsers", resolvedUsers);
    wl.put("concurrentUsers", resolvedConcurrent);
    wl.put("peakRps", resolvedPeakRps);
    wl.put("storageGB", storageGb);
    wl.put("monthlyDataTransferGB", transferGb);
    wl.put("osControlRequired", osControl);
    wl.put("strictDataResidency", strictResidency);
    wl.put("dataResidencyRegion", region);
    wl.put("monthlyBudgetINR", budgetInr);
    wl.put("availabilityTargetPct", slaPct);
    wl.put("maxLatencyMs", maxLatencyMs);
    wl.put("hourlyTrafficRps", hourlyCurve);
    return wl;
  }

  @SuppressWarnings("unchecked")
  public Map<String, Object> synthesizeReverseIrmArchitecture(
      WebsiteAuditEntity audit,
      Map<String, Object> findings,
      Map<String, Object> answers,
      Map<String, Object> detCost,
      Map<String, Object> workloadProfile) {
    Map<String, Object> host = (Map<String, Object>) findings.getOrDefault("hosting", Map.of());
    Map<String, Object> sec = (Map<String, Object>) findings.getOrDefault("security", Map.of());
    Map<String, Object> perf = (Map<String, Object>) findings.getOrDefault("performance", Map.of());
    List<Map<String, Object>> techs =
        (List<Map<String, Object>>) findings.getOrDefault("technologies", List.of());

    boolean sufficientCost = Boolean.TRUE.equals(detCost.get("sufficientEvidence"));
    boolean osControl = Boolean.TRUE.equals(workloadProfile.get("osControlRequired"));
    boolean strictResidency = Boolean.TRUE.equals(workloadProfile.get("strictDataResidency"));
    String appCategory = str(workloadProfile.getOrDefault("appCategory", "General"));
    double slaPct = toDouble(workloadProfile.get("availabilityTargetPct"), 99.95);

    String serviceModel =
        sufficientCost
            ? str(detCost.get("recommendedServiceModel"))
            : (osControl ? "IaaS" : "PaaS");
    String deploymentModel =
        sufficientCost
            ? str(detCost.get("recommendedDeploymentModel"))
            : (strictResidency
                ? ("Education".equalsIgnoreCase(appCategory) ? "Community Cloud" : "Hybrid Cloud")
                : "Public Cloud");

    String region = str(workloadProfile.getOrDefault("dataResidencyRegion", "ap-south-1 (Mumbai)"));
    boolean multiAz = slaPct >= 99.95;
    boolean cdnObserved = Boolean.TRUE.equals(host.get("cdnDetected"));
    String cdnProvider = str(host.getOrDefault("cdnProvider", ""));
    boolean cdnEnabled = true;
    List<Object> missingHeaders =
        sec.get("missingHeaders") instanceof List<?> mh ? (List<Object>) mh : List.of();
    boolean wafEnabled = true;

    String dbEngine = str(answers.getOrDefault("database_engine", "PostgreSQL"));
    boolean hasDatabase = !dbEngine.toLowerCase(Locale.ROOT).contains("none");
    int peakRps = Math.max(40, toInt(workloadProfile.get("peakRps"), 180));
    int storageGb = Math.max(50, toInt(workloadProfile.get("storageGB"), 250));
    int transferGb = Math.max(100, toInt(workloadProfile.get("monthlyDataTransferGB"), 200));

    List<Object> cookies = sec.get("cookies") instanceof List<?> ck ? (List<Object>) ck : List.of();
    boolean cacheEnabled = !cookies.isEmpty() || peakRps >= 80 || hasDatabase;
    boolean automatedBackups = hasDatabase;
    boolean monitoringEnabled = true;
    boolean predictivePrewarm =
        str(answers.get("edu_exam_concurrency")).toLowerCase(Locale.ROOT).contains("yes")
            || str(answers.get("ecom_peak_multiplier")).toLowerCase(Locale.ROOT).contains("5x")
            || str(answers.get("ecom_peak_multiplier")).toLowerCase(Locale.ROOT).contains("10x");

    String instanceTier = peakRps <= 160 ? "small" : (peakRps <= 600 ? "medium" : "large");
    int computeReplicas = Math.max(multiAz ? 2 : 1, (int) Math.ceil(peakRps / 196.0));
    long computeMonthly =
        "IaaS".equals(serviceModel)
            ? computeReplicas * ("small".equals(instanceTier) ? 4L : ("large".equals(instanceTier) ? 16L : 8L)) * 720L
            : Math.max(1, (int) Math.ceil(peakRps / 140.0)) * 6L * 720L;

    String detectedStackLabel =
        techs.isEmpty()
            ? "Web Application Runtime"
            : techs.stream().limit(2).map(t -> str(t.get("name"))).reduce((a, b) -> a + " + " + b).orElse("App Runtime");

    String sfx = audit.getId().substring(Math.max(0, audit.getId().length() - 6)).replaceAll("[^a-zA-Z0-9]", "");
    String projId = audit.getProjectId() != null ? audit.getProjectId() : "public-calc-irm";
    String wsId = audit.getWorkspaceId() != null ? audit.getWorkspaceId() : "public-workspace";

    List<Map<String, Object>> resources = new ArrayList<>();
    List<Map<String, Object>> relationships = new ArrayList<>();

    String idUsers = "irm-users-" + sfx;
    String idDns = "irm-dns-" + sfx;
    String idCdn = "irm-cdn-" + sfx;
    String idWaf = "irm-waf-" + sfx;
    String idLb = "irm-lb-" + sfx;
    String idApp = "irm-app-" + sfx;
    String idCache = "irm-cache-" + sfx;
    String idDb = "irm-db-" + sfx;
    String idObj = "irm-obj-" + sfx;
    String idBkp = "irm-bkp-" + sfx;
    String idMon = "irm-mon-" + sfx;

    resources.add(irmNode(idUsers, "End-User & Browser Traffic", "users", serviceModel, region, projId, wsId, null, 1, null, null, null, peakRps, 0L, 40, 220, List.of(idDns, idCdn),
        "Models external HTTPS client requests entering " + audit.getHostname() + "."));

    resources.add(irmNode(idDns, "Authoritative DNS & Health Routing", "dns", serviceModel, region, projId, wsId, null, 1, null, null, null, 10000, 450L, 230, 110, List.of(idWaf),
        "Observed DNS resolution (" + host.getOrDefault("resolvedIps", List.of()) + "); adds health-checked DNS failover."));

    resources.add(irmNode(idCdn, cdnObserved ? cdnProvider + " Edge CDN" : "Global Edge CDN Distribution", "cdn", serviceModel, region, projId, wsId, null, 1, null, null, null, 5000, Math.round(transferGb * 2.5), 230, 310, List.of(idWaf),
        cdnObserved
            ? "Preserves observed " + cdnProvider + " edge proxy and enforces static JS/CSS/image cache headers."
            : "Offloads static HTML/JS/image transfer (" + perf.getOrDefault("htmlTransferBytes", 0) + " B entry HTML) to edge PoPs."));

    resources.add(irmNode(idWaf, "L7 WAF & Security Header Gateway", "security", serviceModel, region, projId, wsId, null, 1, null, null, null, 5000, 1200L, 430, 220, List.of(idLb),
        missingHeaders.isEmpty()
            ? "Enforces TLS 1.3 inspection and L7 rate-limiting in front of origin ingress."
            : "Remediates observed passive header gaps (" + missingHeaders + ") and protects public routes."));

    resources.add(irmNode(idLb, "Multi-AZ L7 Load Balancer", "load-balancer", serviceModel, region, projId, wsId, null, multiAz ? 2 : 1, 2, 4, null, 3000, 1800L, 630, 220, List.of(idApp),
        "Distributes HTTPS traffic across " + computeReplicas + " stateless application replica(s) with 15s health probes."));

    List<String> appDeps = new ArrayList<>();
    if (cacheEnabled) appDeps.add(idCache);
    if (hasDatabase) appDeps.add(idDb);
    appDeps.add(idObj);
    appDeps.add(idMon);

    resources.add(irmNode(idApp, ("IaaS".equals(serviceModel) ? "Autoscaled VM Cluster — " : "Managed PaaS Runtime — ") + detectedStackLabel,
        "IaaS".equals(serviceModel) ? "compute" : "app-server", serviceModel, region, projId, wsId, instanceTier, computeReplicas,
        "large".equals(instanceTier) ? 8 : 4, "large".equals(instanceTier) ? 16 : 8, 40, computeReplicas * 280, computeMonthly, 850, 220, appDeps,
        "Sized for observed stack (" + detectedStackLabel + ") with 70% target utilization autoscaling and 1-hour cold-boot guard."));

    if (cacheEnabled) {
      resources.add(irmNode(idCache, "Managed Redis Session & Query Cache", "cache", serviceModel, region, projId, wsId, "small", multiAz ? 2 : 1, 2, 8, 20, 4000, 2160L, 1080, 100, List.of(),
          !cookies.isEmpty()
              ? "Externalizes observed session cookie state (" + cookies.size() + " cookie(s)) so app nodes remain stateless during scale-out."
              : "Offloads ~72% of repetitive read queries to keep TTFB below " + workloadProfile.get("maxLatencyMs") + " ms."));
    }

    if (hasDatabase) {
      long dbMonthly = multiAz ? 8640L : 4320L;
      resources.add(irmNode(idDb, dbEngine + (multiAz ? " Multi-AZ Primary + Standby" : " Managed Relational Instance"), "database", serviceModel, region, projId, wsId, "medium", multiAz ? 2 : 1, 4, 16, Math.max(40, storageGb / 2), 1400, dbMonthly, 1080, 240, List.of(idBkp, idMon),
          "Selected from operator questionnaire (" + dbEngine + ", " + storageGb + " GB) aligned to " + slaPct + "% availability SLA."));
    }

    resources.add(irmNode(idObj, "Encrypted Object Storage Vault", "storage", serviceModel, region, projId, wsId, null, 1, null, null, storageGb, null, storageGb * 2L, 1080, 380, List.of(),
        "Stores static media, user uploads, and immutable artifacts (" + storageGb + " GB @ ₹2/GB/mo)."));

    if (automatedBackups) {
      resources.add(irmNode(idBkp, "Automated PITR Backup Vault", "backup", serviceModel, region, projId, wsId, null, 1, null, null, storageGb, null, 950L, 1300, 240, List.of(),
          "Continuous WAL point-in-time recovery and daily snapshots for " + dbEngine + "."));
    }

    resources.add(irmNode(idMon, "OpenTelemetry & SLO Alert Collector", "monitoring", serviceModel, region, projId, wsId, "small", 1, 2, 4, 50, null, 850L, 850, 410, List.of(),
        "Tracks measured TTFB baseline (" + perf.getOrDefault("ttfbMs", 0) + " ms), TLS expiry, and autoscaling SLA breach alerts."));

    for (Map<String, Object> srcNode : resources) {
      String srcId = str(srcNode.get("id"));
      List<String> deps = (List<String>) srcNode.getOrDefault("dependencies", List.of());
      for (String dstId : deps) {
        relationships.add(
            Map.of(
                "id", "rel-" + srcId + "-" + dstId,
                "source", srcId,
                "target", dstId,
                "protocol", dstId.contains("-db-") ? "TLS/DB-Pool" : (dstId.contains("-cache-") ? "RESP/6379" : "HTTPS/TLS1.3")));
      }
    }

    Map<String, Object> autoscaling = new LinkedHashMap<>();
    autoscaling.put("enabled", true);
    autoscaling.put("minInstances", multiAz ? 2 : 1);
    autoscaling.put("maxInstances", Math.max(6, computeReplicas * 3));
    autoscaling.put("targetUtilizationPct", 70);
    autoscaling.put("scaleUpDelayHours", 1);
    autoscaling.put("cooldownMinutes", 15);
    autoscaling.put("instanceTier", instanceTier);
    autoscaling.put("predictivePrewarm", predictivePrewarm);

    Map<String, Object> irm = new LinkedHashMap<>();
    irm.put("auditId", audit.getId());
    irm.put("version", "v1.0.0-reverse-irm");
    irm.put("updatedAt", Instant.now().toString());
    irm.put("serviceModel", serviceModel);
    irm.put("deploymentModel", deploymentModel);
    irm.put("primaryProvider", "aws");
    irm.put("primaryRegion", region);
    irm.put("multiAz", multiAz);
    irm.put("cdnEnabled", cdnEnabled);
    irm.put("wafEnabled", wafEnabled);
    irm.put("cacheEnabled", cacheEnabled);
    irm.put("automatedBackups", automatedBackups);
    irm.put("monitoringEnabled", monitoringEnabled);
    irm.put("autoscaling", autoscaling);
    irm.put("resources", resources);
    irm.put("relationships", relationships);
    irm.put("openTofuHcl", renderReverseIrmHcl(audit, serviceModel, deploymentModel, region, multiAz, resources));
    return irm;
  }

  private Map<String, Object> irmNode(
      String id,
      String name,
      String category,
      String serviceModel,
      String region,
      String projectId,
      String workspaceId,
      String tier,
      int replicas,
      Integer vcpu,
      Integer memoryGb,
      Integer storageGb,
      Integer capacityRps,
      long monthlyCostInr,
      int x,
      int y,
      List<String> dependencies,
      String reason) {
    Map<String, Object> n = new LinkedHashMap<>();
    n.put("id", id);
    n.put("name", name);
    n.put("resourceId", id);
    n.put("category", category);
    n.put("provider", "aws");
    n.put("region", region);
    n.put("projectId", projectId);
    n.put("workspaceId", workspaceId);
    n.put("environment", "simulation");
    n.put("serviceModel", serviceModel);
    if (tier != null) n.put("tier", tier);
    n.put("replicas", replicas);
    if (vcpu != null) n.put("vcpu", vcpu);
    if (memoryGb != null) n.put("memoryGB", memoryGb);
    if (storageGb != null) n.put("storageGB", storageGb);
    if (capacityRps != null) n.put("capacityRps", capacityRps);
    n.put("status", "simulated");
    n.put("health", "simulated");
    n.put("utilizationPct", 58);
    n.put("monthlyCostINR", monthlyCostInr);
    n.put("dependencies", dependencies);
    n.put("position", Map.of("x", x, "y", y));
    n.put("reason", reason);
    n.put("config", Map.of("replicas", replicas, "reason", reason));
    n.put("isSimulated", true);
    return n;
  }

  private String renderReverseIrmHcl(
      WebsiteAuditEntity audit,
      String serviceModel,
      String deploymentModel,
      String region,
      boolean multiAz,
      List<Map<String, Object>> resources) {
    StringBuilder sb = new StringBuilder();
    sb.append("# MEGHASTRA Reverse Canonical IRM -> OpenTofu Blueprint\n");
    sb.append("# Source Website Audit: ").append(audit.getTargetUrl()).append(" (").append(audit.getId()).append(")\n");
    sb.append("# Service Model: ").append(serviceModel).append(" | Deployment: ").append(deploymentModel).append("\n\n");
    sb.append("terraform {\n  required_version = \">= 1.6.0\"\n}\n\n");
    sb.append("provider \"aws\" {\n  region = \"").append(region.split(" ")[0]).append("\"\n}\n\n");
    for (Map<String, Object> r : resources) {
      String cat = str(r.get("category"));
      if ("users".equals(cat)) continue;
      String tfId = str(r.get("id")).toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9_]", "_");
      sb.append("# Reason: ").append(r.getOrDefault("reason", "")).append("\n");
      sb.append("resource \"meghastra_irm_").append(cat.replace('-', '_')).append("\" \"").append(tfId).append("\" {\n");
      sb.append("  name               = \"").append(r.get("name")).append("\"\n");
      sb.append("  service_model      = \"").append(serviceModel).append("\"\n");
      sb.append("  replicas           = ").append(r.getOrDefault("replicas", 1)).append("\n");
      sb.append("  multi_az           = ").append(multiAz).append("\n");
      sb.append("  estimated_cost_inr = ").append(r.getOrDefault("monthlyCostINR", 0)).append("\n");
      sb.append("}\n\n");
    }
    return sb.toString();
  }

  public Map<String, Object> getReverseArchitectureDto(WebsiteAuditEntity audit) {
    WebsiteAuditReportEntity report =
        reportRepo
            .findByAuditId(audit.getId())
            .orElseThrow(
                () ->
                    new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Reverse IRM architecture has not been generated yet. Complete the questionnaire first."));
    Map<String, Object> irm = parseMap(report.getReverseIrmJson());
    if (irm.isEmpty()) {
      Map<String, Object> findings = getAuditFindingsDto(audit);
      Map<String, Object> wl = parseMap(report.getWorkloadProfileJson());
      Map<String, Object> cost = parseMap(report.getDeterministicCostJson());
      irm = synthesizeReverseIrmArchitecture(audit, findings, Map.of(), cost, wl);
      report.setReverseIrmJson(writeJson(irm));
      reportRepo.save(report);
    }
    return irm;
  }

  @SuppressWarnings("unchecked")
  @Transactional
  public Map<String, Object> updateReverseArchitecture(
      WebsiteAuditEntity audit, Map<String, Object> patch, String actorEmail) {
    WebsiteAuditReportEntity report =
        reportRepo
            .findByAuditId(audit.getId())
            .orElseThrow(
                () ->
                    new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Reverse IRM architecture not found. Complete the questionnaire first."));

    Map<String, Object> irm = new LinkedHashMap<>(getReverseArchitectureDto(audit));
    if (patch.get("serviceModel") != null) irm.put("serviceModel", str(patch.get("serviceModel")));
    if (patch.get("deploymentModel") != null) irm.put("deploymentModel", str(patch.get("deploymentModel")));
    if (patch.get("primaryRegion") != null) irm.put("primaryRegion", str(patch.get("primaryRegion")));
    if (patch.get("multiAz") != null) irm.put("multiAz", Boolean.TRUE.equals(patch.get("multiAz")));
    if (patch.get("cdnEnabled") != null) irm.put("cdnEnabled", Boolean.TRUE.equals(patch.get("cdnEnabled")));
    if (patch.get("wafEnabled") != null) irm.put("wafEnabled", Boolean.TRUE.equals(patch.get("wafEnabled")));
    if (patch.get("cacheEnabled") != null) irm.put("cacheEnabled", Boolean.TRUE.equals(patch.get("cacheEnabled")));
    if (patch.get("automatedBackups") != null) irm.put("automatedBackups", Boolean.TRUE.equals(patch.get("automatedBackups")));
    if (patch.get("monitoringEnabled") != null) irm.put("monitoringEnabled", Boolean.TRUE.equals(patch.get("monitoringEnabled")));

    if (patch.get("autoscaling") instanceof Map<?, ?> asPatch) {
      Map<String, Object> existingAs =
          irm.get("autoscaling") instanceof Map<?, ?> m
              ? new LinkedHashMap<>((Map<String, Object>) m)
              : new LinkedHashMap<>();
      existingAs.putAll((Map<String, Object>) asPatch);
      irm.put("autoscaling", existingAs);
    }

    List<Map<String, Object>> resources =
        patch.get("resources") instanceof List<?> rawList
            ? new ArrayList<>((List<Map<String, Object>>) rawList)
            : new ArrayList<>((List<Map<String, Object>>) irm.getOrDefault("resources", List.of()));

    // Filter toggled optional categories unless custom resources array was explicitly supplied
    if (patch.get("resources") == null) {
      boolean keepCdn = Boolean.TRUE.equals(irm.get("cdnEnabled"));
      boolean keepWaf = Boolean.TRUE.equals(irm.get("wafEnabled"));
      boolean keepCache = Boolean.TRUE.equals(irm.get("cacheEnabled"));
      boolean keepBkp = Boolean.TRUE.equals(irm.get("automatedBackups"));
      boolean keepMon = Boolean.TRUE.equals(irm.get("monitoringEnabled"));
      resources.removeIf(
          r -> {
            String c = str(r.get("category"));
            if ("cdn".equals(c) && !keepCdn) return true;
            if ("security".equals(c) && !keepWaf) return true;
            if ("cache".equals(c) && !keepCache) return true;
            if ("backup".equals(c) && !keepBkp) return true;
            if ("monitoring".equals(c) && !keepMon) return true;
            return false;
          });
    }

    List<Map<String, Object>> relationships = new ArrayList<>();
    Set<String> validIds =
        resources.stream().map(r -> str(r.get("id"))).collect(java.util.stream.Collectors.toSet());
    for (Map<String, Object> srcNode : resources) {
      String srcId = str(srcNode.get("id"));
      if (srcNode.get("dependencies") instanceof List<?> deps) {
        for (Object d : deps) {
          String dstId = str(d);
          if (validIds.contains(dstId)) {
            relationships.add(
                Map.of("id", "rel-" + srcId + "-" + dstId, "source", srcId, "target", dstId, "protocol", "HTTPS/TLS"));
          }
        }
      }
    }

    irm.put("resources", resources);
    irm.put("relationships", relationships);
    irm.put("updatedAt", Instant.now().toString());
    irm.put(
        "openTofuHcl",
        renderReverseIrmHcl(
            audit,
            str(irm.get("serviceModel")),
            str(irm.get("deploymentModel")),
            str(irm.get("primaryRegion")),
            Boolean.TRUE.equals(irm.get("multiAz")),
            resources));

    report.setReverseIrmJson(writeJson(irm));
    reportRepo.save(report);

    if (audit.getOrganizationId() != null && audit.getProjectId() != null && !audit.getProjectId().isBlank()) {
      try {
        canonicalIrmService.updateArchitecture(
            audit.getProjectId(), audit.getOrganizationId(), irm, actorEmail);
      } catch (Exception ignored) {
      }
    }
    return irm;
  }

  @SuppressWarnings("unchecked")
  public Map<String, Object> runAuditSimulationPreset(
      WebsiteAuditEntity audit, Map<String, Object> req, String actorEmail) {
    WebsiteAuditReportEntity report = reportRepo.findByAuditId(audit.getId()).orElse(null);
    Map<String, Object> wl =
        report != null ? parseMap(report.getWorkloadProfileJson()) : new LinkedHashMap<>();
    Map<String, Object> irm =
        report != null ? parseMap(report.getReverseIrmJson()) : new LinkedHashMap<>();
    Map<String, Object> autoscaling =
        irm.get("autoscaling") instanceof Map<?, ?> m ? (Map<String, Object>) m : Map.of();

    String preset = str(req.getOrDefault("preset", "normal")).trim().toLowerCase(Locale.ROOT);
    int baseRps = Math.max(25, toInt(req.getOrDefault("peakRps", wl.get("peakRps")), 180));
    int baseUsers = Math.max(100, toInt(req.getOrDefault("expectedUsers", wl.get("expectedUsers")), 2500));
    int baseConcurrent = Math.max(25, toInt(req.getOrDefault("concurrentUsers", wl.get("concurrentUsers")), 350));
    int storageGb = Math.max(50, toInt(req.getOrDefault("storageGB", wl.get("storageGB")), 250));
    boolean multiAz = irm.get("multiAz") == null || Boolean.TRUE.equals(irm.get("multiAz"));
    boolean cacheEnabled = irm.get("cacheEnabled") == null || Boolean.TRUE.equals(irm.get("cacheEnabled"));
    String instanceTier = str(autoscaling.getOrDefault("instanceTier", "medium"));
    int maxInstances = Math.max(6, toInt(autoscaling.get("maxInstances"), 12));
    boolean prewarm =
        req.get("predictivePrewarm") != null
            ? Boolean.TRUE.equals(req.get("predictivePrewarm"))
            : Boolean.TRUE.equals(autoscaling.get("predictivePrewarm"));

    List<Integer> baseCurve =
        wl.get("hourlyTrafficRps") instanceof List<?> raw && raw.size() == 24
            ? raw.stream().map(v -> Math.max(1, toInt(v, 30))).toList()
            : List.of(20, 15, 12, 12, 16, 30, 65, 110, 155, 180, 175, 165, 150, 160, 170, 155, 130, 105, 85, 70, 55, 45, 32, 24);

    Map<String, Object> simParams = new LinkedHashMap<>();
    simParams.put("expectedUsers", baseUsers);
    simParams.put("concurrentUsers", baseConcurrent);
    simParams.put("peakRps", baseRps);
    simParams.put("storageGB", storageGb);
    simParams.put("multiAz", multiAz);
    simParams.put("cacheEnabled", cacheEnabled);
    simParams.put("instanceTier", instanceTier);
    simParams.put("minInstances", multiAz ? 2 : 1);
    simParams.put("maxInstances", maxInstances);
    simParams.put("targetUtilizationPct", 70);
    simParams.put("scaleUpDelayHours", 1);
    simParams.put("predictivePrewarm", prewarm);
    simParams.put("hourlyTrafficRps", baseCurve);

    String engineType;
    switch (preset) {
      case "traffic-5x", "5x" -> {
        engineType = "performance";
        simParams.put("peakRps", baseRps * 5);
        simParams.put("replicas", Math.min(maxInstances, Math.max(2, (int) Math.ceil((baseRps * 5) / 196.0))));
      }
      case "traffic-10x", "10x" -> {
        engineType = "performance";
        simParams.put("peakRps", baseRps * 10);
        simParams.put("replicas", Math.min(maxInstances, Math.max(2, (int) Math.ceil((baseRps * 10) / 196.0))));
      }
      case "traffic-20x", "20x" -> {
        engineType = "performance";
        simParams.put("peakRps", baseRps * 20);
        simParams.put("replicas", maxInstances);
      }
      case "exam-day-spike", "exam-spike" -> {
        engineType = "autoscaling";
        List<Integer> examCurve = new ArrayList<>();
        for (int h = 0; h < 24; h++) {
          int mult = (h >= 8 && h <= 11) ? 8 : (h == 7 || h == 12 ? 3 : 1);
          examCurve.add(Math.max(5, baseCurve.get(h) * mult));
        }
        simParams.put("hourlyTrafficRps", examCurve);
        simParams.put("maxInstances", Math.max(maxInstances, 24));
      }
      case "database-failure", "db-failure" -> {
        engineType = "failure";
        simParams.put("faultType", "db-overload");
        simParams.put("replicas", Math.max(2, (int) Math.ceil(baseRps / 196.0)));
      }
      case "az-failure" -> {
        engineType = "failure";
        simParams.put("faultType", "az-outage");
        simParams.put("replicas", Math.max(2, (int) Math.ceil(baseRps / 196.0)));
      }
      case "storage-growth" -> {
        engineType = "capacity";
        simParams.put("horizonMonths", 24);
        simParams.put("monthlyGrowthPct", toDouble(req.get("monthlyGrowthPct"), 10.0));
        simParams.put("monthlyBudgetINR", toInt(wl.get("monthlyBudgetINR"), 45000));
      }
      case "autoscaling" -> engineType = "autoscaling";
      default -> {
        engineType = "workload";
        simParams.put("burstMultiplier", 1.0);
      }
    }

    Map<String, Object> out =
        new LinkedHashMap<>(
            costEngine.runAuditLinkedSimulation(
                audit.getId(),
                engineType,
                simParams,
                audit.getOrganizationId(),
                audit.getProjectId(),
                actorEmail));
    out.put("preset", preset);
    return out;
  }

  public List<Map<String, Object>> listAuditSimulations(WebsiteAuditEntity audit) {
    return simulationRepo.findTop30ByAuditIdOrderByCreatedAtDesc(audit.getId()).stream()
        .map(
            s -> {
              Map<String, Object> m = new LinkedHashMap<>();
              m.put("simulationId", s.getId());
              m.put("auditId", s.getAuditId());
              m.put("simulationType", s.getSimulationType());
              m.put("provenance", "SIMULATED_THEORETICAL_ESTIMATE");
              m.put("inputs", parseMap(s.getInputsJson()));
              m.put("assumptions", parseMap(s.getAssumptionsJson()));
              m.put("results", parseMap(s.getResultsJson()));
              m.put("slaBreachCount", s.getSlaBreachCount());
              m.put("estimatedMonthlyINR", s.getEstimatedMonthlyInr());
              m.put("executedAt", s.getCreatedAt().toString());
              return m;
            })
        .toList();
  }

  private Map<String, Object> toAiDto(WebsiteAiAnalysisEntity a) {
    Map<String, Object> m = new LinkedHashMap<>();
    m.put("id", a.getId());
    m.put("phase", a.getPhase());
    m.put("modelProfile", a.getModelProfile());
    m.put("modelId", a.getModelId());
    m.put("validationStatus", a.getValidationStatus());
    m.put("structuredOutput", parseMap(a.getStructuredOutputJson()));
    m.put("promptTokens", a.getPromptTokens());
    m.put("completionTokens", a.getCompletionTokens());
    m.put("inferenceLatencyMs", a.getInferenceLatencyMs());
    m.put("retryCount", a.getRetryCount());
    m.put("errorMessage", a.getErrorMessage());
    m.put("createdAt", a.getCreatedAt().toString());
    return m;
  }

  private void updateAuditProgress(
      WebsiteAuditEntity audit, String status, String stage, String failure) {
    audit.setStatus(status);
    audit.setCurrentStage(stage);
    if (failure != null) audit.setFailureReason(failure);
    audit.setUpdatedAt(Instant.now());
    auditRepo.save(audit);
  }

  private String writeJson(Object val) {
    try {
      return objectMapper.writeValueAsString(val);
    } catch (Exception ex) {
      return "{}";
    }
  }

  private Map<String, Object> parseMap(String json) {
    if (json == null || json.isBlank()) return new LinkedHashMap<>();
    try {
      return objectMapper.readValue(json, new TypeReference<LinkedHashMap<String, Object>>() {});
    } catch (Exception ex) {
      return new LinkedHashMap<>();
    }
  }

  private List<Map<String, Object>> parseMapList(String json) {
    if (json == null || json.isBlank()) return new ArrayList<>();
    try {
      return objectMapper.readValue(json, new TypeReference<ArrayList<Map<String, Object>>>() {});
    } catch (Exception ex) {
      return new ArrayList<>();
    }
  }

  private List<Object> parseList(String json) {
    if (json == null || json.isBlank()) return List.of();
    try {
      return objectMapper.readValue(json, new TypeReference<List<Object>>() {});
    } catch (Exception ex) {
      return List.of();
    }
  }

  private String str(Object o) {
    return o == null ? "" : String.valueOf(o);
  }

  private String truncate(String s, int max) {
    if (s == null) return null;
    return s.length() <= max ? s : s.substring(0, max);
  }

  private int toInt(Object val, int fallback) {
    if (val instanceof Number n) return n.intValue();
    if (val != null) {
      try {
        return Integer.parseInt(String.valueOf(val).trim());
      } catch (Exception ignored) {
      }
    }
    return fallback;
  }

  private double toDouble(Object val, double fallback) {
    if (val instanceof Number n) return n.doubleValue();
    if (val != null) {
      try {
        return Double.parseDouble(String.valueOf(val).trim());
      } catch (Exception ignored) {
      }
    }
    return fallback;
  }
}
