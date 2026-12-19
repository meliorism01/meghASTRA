package io.meghastra.service.sim;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.meghastra.ai.InferenceService;
import io.meghastra.domain.sim.LoadTestAuthorizationEntity;
import io.meghastra.domain.sim.SimulationAiRecommendationEntity;
import io.meghastra.domain.sim.SimulationAuditEventEntity;
import io.meghastra.domain.sim.SimulationBottleneckEntity;
import io.meghastra.domain.sim.SimulationJobEntity;
import io.meghastra.domain.sim.SimulationResultEntity;
import io.meghastra.repository.sim.LoadTestAuthorizationRepository;
import io.meghastra.repository.sim.SimulationAiRecommendationRepository;
import io.meghastra.repository.sim.SimulationAuditEventRepository;
import io.meghastra.repository.sim.SimulationBottleneckRepository;
import io.meghastra.repository.sim.SimulationJobRepository;
import io.meghastra.repository.sim.SimulationResultRepository;
import io.micrometer.core.instrument.MeterRegistry;
import java.io.BufferedReader;
import java.io.File;
import java.io.FileInputStream;
import java.io.InputStreamReader;
import java.net.InetAddress;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.Hashtable;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.Executor;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;
import javax.naming.directory.Attribute;
import javax.naming.directory.Attributes;
import javax.naming.directory.DirContext;
import javax.naming.directory.InitialDirContext;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

/**
 * Orchestrates Mode A & Mode B Simulation Jobs, Target Ownership Verification,
 * Validated Grafana k6 Worker Execution, Real-Time SSE Telemetry Streaming,
 * Prometheus/OpenTelemetry Metric Enrichment, Emergency Kill-Switch, and Qwen AI Analysis.
 */
@Service
public class LoadTestAuthorizationAndWorkerService {
  private static final Logger log =
      LoggerFactory.getLogger(LoadTestAuthorizationAndWorkerService.class);

  private static final List<String> AI_SIM_REQUIRED_KEYS =
      List.of(
          "summary",
          "detected_bottlenecks",
          "evidence",
          "recommendations",
          "cost_impact",
          "performance_tradeoffs",
          "confidence",
          "limitations");

  private static final Set<String> ALLOWED_HTTP_METHODS = Set.of("GET", "POST");
  private static final Set<Integer> ALLOWED_PORTS = Set.of(80, 443, 8080, 8443);

  private final SimulationJobRepository jobRepo;
  private final SimulationResultRepository resultRepo;
  private final SimulationBottleneckRepository bottleneckRepo;
  private final SimulationAiRecommendationRepository aiRecRepo;
  private final SimulationAuditEventRepository auditEventRepo;
  private final LoadTestAuthorizationRepository authRepo;
  private final AnalyticalSimulationAndComparisonService analyticalService;
  private final PlatformWorkloadProfileService profileService;
  private final InferenceService inferenceService;
  private final ObjectMapper objectMapper;
  private final Executor simExecutor;
  private final HttpClient httpClient;

  private final String k6BinaryPath;
  private final String prometheusUrl;
  private final String workerBaseDir;
  private final int maxConcurrentJobs;
  private final int publicMaxVus;
  private final int publicMaxRps;
  private final int publicMaxDurationSec;
  private final int orgMaxVus;
  private final int orgMaxRps;
  private final int orgMaxDurationSec;
  private final int retentionDays;
  private final int serverPort;

  private final ConcurrentHashMap<String, Process> activeProcesses = new ConcurrentHashMap<>();
  private final ConcurrentHashMap<String, Boolean> cancelledFlags = new ConcurrentHashMap<>();
  private final ConcurrentHashMap<String, CopyOnWriteArrayList<SseEmitter>> jobEmitters =
      new ConcurrentHashMap<>();
  private final ConcurrentHashMap<String, List<Map<String, Object>>> liveTickBuffers =
      new ConcurrentHashMap<>();

  private final AtomicReference<Double> gaugeActiveWorkers = new AtomicReference<>(0.0);
  private final AtomicReference<Double> gaugeLiveVus = new AtomicReference<>(0.0);
  private final AtomicReference<Double> gaugeLiveRps = new AtomicReference<>(0.0);
  private final AtomicReference<Double> gaugeLiveP95Ms = new AtomicReference<>(0.0);

  public LoadTestAuthorizationAndWorkerService(
      SimulationJobRepository jobRepo,
      SimulationResultRepository resultRepo,
      SimulationBottleneckRepository bottleneckRepo,
      SimulationAiRecommendationRepository aiRecRepo,
      SimulationAuditEventRepository auditEventRepo,
      LoadTestAuthorizationRepository authRepo,
      AnalyticalSimulationAndComparisonService analyticalService,
      PlatformWorkloadProfileService profileService,
      InferenceService inferenceService,
      ObjectMapper objectMapper,
      MeterRegistry meterRegistry,
      @Qualifier("websiteAuditExecutor") Executor simExecutor,
      @Value("${meghastra.simulation.k6-binary-path:}") String k6BinaryPath,
      @Value("${meghastra.simulation.prometheus-url:http://127.0.0.1:9090}") String prometheusUrl,
      @Value("${meghastra.simulation.worker-dir:}") String workerBaseDir,
      @Value("${meghastra.simulation.max-concurrent-jobs:2}") int maxConcurrentJobs,
      @Value("${meghastra.simulation.public-max-vus:15}") int publicMaxVus,
      @Value("${meghastra.simulation.public-max-rps:60}") int publicMaxRps,
      @Value("${meghastra.simulation.public-max-duration-sec:20}") int publicMaxDurationSec,
      @Value("${meghastra.simulation.org-max-vus:100}") int orgMaxVus,
      @Value("${meghastra.simulation.org-max-rps:400}") int orgMaxRps,
      @Value("${meghastra.simulation.org-max-duration-sec:90}") int orgMaxDurationSec,
      @Value("${meghastra.simulation.retention-days:30}") int retentionDays,
      @Value("${server.port:8080}") int serverPort) {
    this.jobRepo = jobRepo;
    this.resultRepo = resultRepo;
    this.bottleneckRepo = bottleneckRepo;
    this.aiRecRepo = aiRecRepo;
    this.auditEventRepo = auditEventRepo;
    this.authRepo = authRepo;
    this.analyticalService = analyticalService;
    this.profileService = profileService;
    this.inferenceService = inferenceService;
    this.objectMapper = objectMapper;
    this.simExecutor = simExecutor;
    this.k6BinaryPath = resolveK6BinaryPath(k6BinaryPath);
    this.prometheusUrl = prometheusUrl.replaceAll("/+$", "");
    this.workerBaseDir = resolveWorkerBaseDir(workerBaseDir);
    this.maxConcurrentJobs = maxConcurrentJobs;
    this.publicMaxVus = publicMaxVus;
    this.publicMaxRps = publicMaxRps;
    this.publicMaxDurationSec = publicMaxDurationSec;
    this.orgMaxVus = orgMaxVus;
    this.orgMaxRps = orgMaxRps;
    this.orgMaxDurationSec = orgMaxDurationSec;
    this.retentionDays = retentionDays;
    this.serverPort = serverPort;
    this.httpClient =
        HttpClient.newBuilder()
            .version(HttpClient.Version.HTTP_1_1)
            .followRedirects(HttpClient.Redirect.NEVER)
            .connectTimeout(Duration.ofSeconds(4))
            .build();

    meterRegistry.gauge("meghastra_sim_active_workers", gaugeActiveWorkers, AtomicReference::get);
    meterRegistry.gauge("meghastra_sim_live_vus", gaugeLiveVus, AtomicReference::get);
    meterRegistry.gauge("meghastra_sim_live_rps", gaugeLiveRps, AtomicReference::get);
    meterRegistry.gauge("meghastra_sim_live_p95_ms", gaugeLiveP95Ms, AtomicReference::get);
  }

  public Map<String, Object> getEngineRuntimeCapabilities() {
    boolean k6Installed = new File(k6BinaryPath).exists();
    boolean promAvailable = checkPrometheusUp();
    Map<String, Object> m = new LinkedHashMap<>();
    m.put("k6Installed", k6Installed);
    m.put("k6BinaryPath", k6Installed ? "Configured Grafana k6 v0.54+ Worker" : "Missing k6 binary");
    m.put("prometheusAvailable", promAvailable);
    m.put("prometheusEndpoint", prometheusUrl);
    m.put("openTelemetryBridge", "Micrometer OTel Bridge Active");
    m.put("activeWorkers", activeProcesses.size());
    m.put("maxConcurrentJobs", maxConcurrentJobs);
    m.put(
        "controlledSandboxTargetUrl",
        "http://127.0.0.1:" + serverPort + "/api/v1/public/sandbox-target/college-erp");
    m.put(
        "governanceLimits",
        Map.of(
            "publicMaxVus", publicMaxVus,
            "publicMaxRps", publicMaxRps,
            "publicMaxDurationSec", publicMaxDurationSec,
            "orgMaxVus", orgMaxVus,
            "orgMaxRps", orgMaxRps,
            "orgMaxDurationSec", orgMaxDurationSec));
    return m;
  }

  // ===========================================================================
  // PART 14: TARGET OWNERSHIP AUTHORIZATION & SSRF PROTECTION
  // ===========================================================================

  @Transactional
  public Map<String, Object> createOrVerifyTargetAuthorization(
      Map<String, Object> body,
      String organizationId,
      String anonymousOwnerHash,
      String actorEmail,
      boolean isAdminRole) {
    String rawUrl = strOr(body.get("targetUrl"), "");
    String method = strOr(body.get("verificationMethod"), "DNS_TXT").toUpperCase(Locale.ROOT);
    URI uri = parseAndValidateBaseUri(rawUrl);
    String origin = buildOriginString(uri);

    // 1. Controlled Local MEGHASTRA Sandbox Target (Safe repeatable local load-test app)
    if (isBuiltInControlledSandboxTarget(uri)) {
      LoadTestAuthorizationEntity sandboxAuth = new LoadTestAuthorizationEntity();
      sandboxAuth.setId("lta-" + UUID.randomUUID().toString().substring(0, 10));
      sandboxAuth.setOrganizationId(organizationId);
      sandboxAuth.setAnonymousOwnerHash(anonymousOwnerHash);
      sandboxAuth.setTargetOrigin(origin + "/api/v1/public/sandbox-target");
      sandboxAuth.setVerificationMethod("LOCAL_CONTROLLED_SANDBOX");
      sandboxAuth.setVerificationToken("meghastra-sandbox-" + UUID.randomUUID().toString().substring(0, 12));
      sandboxAuth.setStatus("VERIFIED");
      sandboxAuth.setMaxVusAllowed(organizationId != null ? orgMaxVus : publicMaxVus);
      sandboxAuth.setMaxRpsAllowed(organizationId != null ? orgMaxRps : publicMaxRps);
      sandboxAuth.setMaxDurationSec(organizationId != null ? orgMaxDurationSec : publicMaxDurationSec);
      sandboxAuth.setVerifiedBy(actorEmail);
      sandboxAuth.setVerifiedAt(Instant.now());
      sandboxAuth.setExpiresAt(Instant.now().plus(24, ChronoUnit.HOURS));
      authRepo.save(sandboxAuth);
      recordAudit(null, organizationId, actorEmail, "SANDBOX_TARGET_AUTHORIZED", "Authorized controlled local sandbox target " + rawUrl);
      return toAuthDto(sandboxAuth);
    }

    // 2. Public unauthenticated visitors CANNOT authorize or load-test external third-party domains!
    if (organizationId == null) {
      throw new ResponseStatusException(
          HttpStatus.FORBIDDEN,
          "Security Policy: Public unauthenticated visitors may only run Mode B real HTTP load tests against the controlled MEGHASTRA Sandbox Target. Sign in to an Organization Workspace and verify domain ownership (DNS TXT or .well-known) to test external staging/owned domains.");
    }

    // 3. Enforce strict SSRF & private/metadata IP block on external target
    validateExternalPublicIpSafety(uri);

    String token = "meghastra-loadtest-verify=" + UUID.randomUUID().toString().replace("-", "").substring(0, 20);
    LoadTestAuthorizationEntity auth = new LoadTestAuthorizationEntity();
    auth.setId("lta-" + UUID.randomUUID().toString().substring(0, 10));
    auth.setOrganizationId(organizationId);
    auth.setTargetOrigin(origin);
    auth.setVerificationMethod(method);
    auth.setVerificationToken(token);
    auth.setMaxVusAllowed(orgMaxVus);
    auth.setMaxRpsAllowed(orgMaxRps);
    auth.setMaxDurationSec(orgMaxDurationSec);
    auth.setExpiresAt(Instant.now().plus(7, ChronoUnit.DAYS));

    if ("ADMIN_SANDBOX_APPROVAL".equals(method)) {
      if (!isAdminRole) {
        throw new ResponseStatusException(
            HttpStatus.FORBIDDEN,
            "Only ORG_OWNER, ORG_ADMIN, or SUPER_ADMIN can grant explicit admin target authorization.");
      }
      // Explicitly forbid public academic/third-party production domains without DNS TXT proof
      String hostLow = uri.getHost().toLowerCase(Locale.ROOT);
      if (hostLow.contains("abes.ac.in") || hostLow.endsWith(".gov") || hostLow.endsWith(".edu")) {
        throw new ResponseStatusException(
            HttpStatus.FORBIDDEN,
            "High-volume active load testing against academic/government production domains requires cryptographic DNS_TXT ownership proof.");
      }
      auth.setStatus("VERIFIED");
      auth.setVerifiedBy(actorEmail);
      auth.setVerifiedAt(Instant.now());
      recordAudit(null, organizationId, actorEmail, "ADMIN_TARGET_APPROVED", "Admin authorized load-test origin " + origin);
    } else {
      auth.setStatus("PENDING");
      recordAudit(null, organizationId, actorEmail, "TARGET_CHALLENGE_ISSUED", "Issued " + method + " challenge for " + origin);
    }

    authRepo.save(auth);
    return toAuthDto(auth);
  }

  @Transactional
  public Map<String, Object> verifyPendingAuthorization(
      String authId, String organizationId, String actorEmail) {
    LoadTestAuthorizationEntity auth =
        authRepo
            .findById(authId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Authorization record not found."));
    if (organizationId == null || !organizationId.equals(auth.getOrganizationId())) {
      throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Cross-tenant authorization access denied.");
    }

    URI uri = URI.create(auth.getTargetOrigin());
    validateExternalPublicIpSafety(uri);

    boolean verified = false;
    if ("DNS_TXT".equals(auth.getVerificationMethod())) {
      verified = verifyDnsTxtRecord(uri.getHost(), auth.getVerificationToken());
    } else if ("WELL_KNOWN_HTTP".equals(auth.getVerificationMethod())) {
      verified = verifyWellKnownFile(auth.getTargetOrigin(), auth.getVerificationToken());
    }

    if (!verified) {
      throw new ResponseStatusException(
          HttpStatus.BAD_REQUEST,
          "Ownership challenge token '"
              + auth.getVerificationToken()
              + "' was not found via "
              + auth.getVerificationMethod()
              + " on "
              + auth.getTargetOrigin()
              + ".");
    }

    auth.setStatus("VERIFIED");
    auth.setVerifiedBy(actorEmail);
    auth.setVerifiedAt(Instant.now());
    authRepo.save(auth);
    recordAudit(null, organizationId, actorEmail, "TARGET_OWNERSHIP_VERIFIED", "Verified " + auth.getTargetOrigin() + " via " + auth.getVerificationMethod());
    return toAuthDto(auth);
  }

  public List<Map<String, Object>> listAuthorizations(String organizationId, String anonymousOwnerHash) {
    List<LoadTestAuthorizationEntity> rows =
        organizationId != null
            ? authRepo.findTop30ByOrganizationIdOrderByCreatedAtDesc(organizationId)
            : authRepo.findTop20ByAnonymousOwnerHashAndOrganizationIdIsNullOrderByCreatedAtDesc(anonymousOwnerHash);
    return rows.stream().map(this::toAuthDto).toList();
  }

  // ===========================================================================
  // PART 2 & PART 13: SIMULATION JOB CREATION & EXECUTION (MODE A + MODE B k6)
  // ===========================================================================

  @SuppressWarnings("unchecked")
  public Map<String, Object> createAndStartSimulationJob(
      Map<String, Object> body,
      String organizationId,
      String workspaceId,
      String projectId,
      String anonymousOwnerHash,
      String actorEmail) {
    String mode = strOr(body.get("simulationMode"), "THEORETICAL").toUpperCase(Locale.ROOT);
    String profileCode = strOr(body.get("profileCode"), "college-erp");
    String executorType = strOr(body.get("executorType"), "THEORETICAL".equals(mode) ? "analytical" : "ramping-vus");

    Map<String, Object> trafficParams =
        body.get("trafficParams") instanceof Map<?, ?> m
            ? new LinkedHashMap<>((Map<String, Object>) m)
            : new LinkedHashMap<>();
    Map<String, Object> appParams =
        body.get("appParams") instanceof Map<?, ?> m
            ? new LinkedHashMap<>((Map<String, Object>) m)
            : new LinkedHashMap<>();
    Map<String, Object> irmConfig =
        body.get("irmConfig") instanceof Map<?, ?> m
            ? new LinkedHashMap<>((Map<String, Object>) m)
            : new LinkedHashMap<>();

    int vus = Math.max(1, toInt(trafficParams.get("virtualUsers"), 50));
    int rps = Math.max(1, toInt(trafficParams.get("targetRps"), 120));
    int durationSec = Math.max(5, toInt(trafficParams.get("durationSec"), "REAL_HTTP_K6".equals(mode) ? 10 : 60));

    SimulationJobEntity job = new SimulationJobEntity();
    job.setId("sjob-" + UUID.randomUUID().toString().substring(0, 10));
    job.setOrganizationId(organizationId);
    job.setWorkspaceId(workspaceId);
    job.setProjectId(projectId);
    job.setAnonymousOwnerHash(anonymousOwnerHash);
    job.setAuditId(body.get("auditId") != null ? String.valueOf(body.get("auditId")) : null);
    job.setScenarioId(body.get("scenarioId") != null ? String.valueOf(body.get("scenarioId")) : null);
    job.setSimulationMode(mode);
    job.setProfileCode(profileCode);
    job.setExecutorType(executorType);
    job.setStatus("CREATED");
    job.setCurrentStage("CREATED");
    job.setVirtualUsers(vus);
    job.setTargetRps(rps);
    job.setDurationSec(durationSec);
    job.setIrmVersion(strOr(irmConfig.get("version"), "v1.0.0-irm"));
    job.setPricingVersion(AnalyticalSimulationAndComparisonService.PRICING_VERSION);

    // Strip any sensitive auth header value BEFORE persisting trafficParamsJson to database!
    String runtimeSecretHeaderName = strOr(body.get("authHeaderName"), "");
    String runtimeSecretHeaderValue = strOr(body.get("authHeaderValue"), "");
    trafficParams.remove("authHeaderValue");

    job.setTrafficParamsJson(writeJson(trafficParams));
    job.setAppParamsJson(writeJson(appParams));
    job.setIrmSnapshotJson(writeJson(irmConfig));
    job.setProvenance("REAL_HTTP_K6".equals(mode) ? "ACTUAL_MEASURED" : "SIMULATED_THEORETICAL_ESTIMATE");
    job.setCreatedBy(actorEmail);
    job.setCreatedAt(Instant.now());

    if ("THEORETICAL".equals(mode)) {
      jobRepo.save(job);
      executeModeATheoreticalJobSynchronously(job, trafficParams, appParams, irmConfig, actorEmail);
      return getFullSimulationJobDto(job);
    }

    // --- MODE B: REAL GRAFANA k6 HTTP LOAD TEST ---
    if (!"REAL_HTTP_K6".equals(mode)) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unsupported simulationMode: " + mode);
    }

    if (!new File(k6BinaryPath).exists()) {
      throw new ResponseStatusException(
          HttpStatus.SERVICE_UNAVAILABLE,
          "Grafana k6 worker binary is not installed on this server host. Mode A Theoretical Simulation remains 100% operational.");
    }

    if (activeProcesses.size() >= maxConcurrentJobs) {
      throw new ResponseStatusException(
          HttpStatus.TOO_MANY_REQUESTS,
          "Simulation worker pool at capacity (" + maxConcurrentJobs + " concurrent jobs). Wait or stop an active run.");
    }

    String targetUrl = strOr(body.get("targetUrl"), "");
    String authId = strOr(body.get("authorizationId"), "");
    updateJobState(job, "VALIDATING", "VALIDATING_TARGET_AUTHORIZATION", 5);

    LoadTestAuthorizationEntity verifiedAuth =
        validateAuthorizedLoadTestTarget(
            targetUrl, authId, organizationId, anonymousOwnerHash, vus, rps, durationSec);

    job.setTargetUrl(targetUrl);
    job.setAuthorizationId(verifiedAuth.getId());
    job.setWorkerId("k6-worker-" + UUID.randomUUID().toString().substring(0, 6));
    updateJobState(job, "QUEUED", "WORKER_ALLOCATED", 10);
    recordAudit(job.getId(), organizationId, actorEmail, "K6_JOB_QUEUED", "Queued k6 " + executorType + " job against authorized target " + targetUrl);

    boolean runAsync = body.get("async") == null || Boolean.TRUE.equals(body.get("async"));
    List<Map<String, Object>> customEndpoints =
        body.get("endpoints") instanceof List<?> el
            ? (List<Map<String, Object>>) el
            : List.of();

    if (runAsync) {
      CompletableFuture.runAsync(
          () ->
              runK6WorkerLifecycle(
                  job.getId(),
                  customEndpoints,
                  runtimeSecretHeaderName,
                  runtimeSecretHeaderValue,
                  actorEmail),
          simExecutor);
    } else {
      runK6WorkerLifecycle(
          job.getId(),
          customEndpoints,
          runtimeSecretHeaderName,
          runtimeSecretHeaderValue,
          actorEmail);
    }

    SimulationJobEntity latest = jobRepo.findById(job.getId()).orElse(job);
    return getFullSimulationJobDto(latest);
  }

  private void executeModeATheoreticalJobSynchronously(
      SimulationJobEntity job,
      Map<String, Object> trafficParams,
      Map<String, Object> appParams,
      Map<String, Object> irmConfig,
      String actorEmail) {
    job.setStartedAt(Instant.now());
    updateJobState(job, "RUNNING", "COMPUTING_ANALYTICAL_MODEL", 50);

    Map<String, Object> simOut =
        analyticalService.executeTheoreticalSimulation(
            job.getProfileCode(), trafficParams, appParams, irmConfig);

    updateJobState(job, "ANALYZING", "DETECTING_BOTTLENECKS", 85);
    SimulationResultEntity res = persistResultFromMap(job, simOut);
    List<SimulationBottleneckEntity> bns =
        analyticalService.detectBottlenecks(job.getId(), simOut, irmConfig, false);
    bottleneckRepo.saveAll(bns);

    job.setElapsedSec(job.getDurationSec());
    job.setCompletedAt(Instant.now());
    updateJobState(job, "COMPLETED", "COMPLETED", 100);
    recordAudit(
        job.getId(),
        job.getOrganizationId(),
        actorEmail,
        "THEORETICAL_SIM_COMPLETED",
        "Completed Mode A simulation (" + res.getPerformanceStatus() + ", P95=" + res.getP95LatencyMs() + "ms).");
  }

  @SuppressWarnings("unchecked")
  private void runK6WorkerLifecycle(
      String jobId,
      List<Map<String, Object>> customEndpoints,
      String secretHeaderName,
      String secretHeaderValue,
      String actorEmail) {
    SimulationJobEntity job = jobRepo.findById(jobId).orElse(null);
    if (job == null) return;

    Path jobDir = null;
    try {
      File k6Bin = new File(k6BinaryPath);
      if (!k6Bin.exists()) {
        throw new IllegalStateException("Grafana k6 binary not found at configured path: " + k6BinaryPath);
      }

      // Re-resolve target right before worker start to prevent DNS rebinding!
      URI targetUri = parseAndValidateBaseUri(job.getTargetUrl());
      if (!isBuiltInControlledSandboxTarget(targetUri)) {
        validateExternalPublicIpSafety(targetUri);
      }

      job.setStartedAt(Instant.now());
      updateJobState(job, "INITIALIZING", "GENERATING_VALIDATED_K6_SCRIPT", 15);
      emitSse(jobId, "status", toJobSummaryDto(job));

      Files.createDirectories(Path.of(workerBaseDir));
      jobDir = Files.createTempDirectory(Path.of(workerBaseDir), jobId + "-");
      Path scriptFile = jobDir.resolve("meghastra_k6_workload.js");
      Path streamJsonl = jobDir.resolve("k6_stream.jsonl");
      Path summaryJson = jobDir.resolve("k6_summary.json");

      Map<String, Object> trafficParams = parseMap(job.getTrafficParamsJson());
      Map<String, Object> irmConfig = parseMap(job.getIrmSnapshotJson());
      String k6Script =
          generateValidatedK6Script(job, targetUri, trafficParams, customEndpoints, !secretHeaderName.isBlank());
      Files.writeString(scriptFile, k6Script, StandardCharsets.UTF_8);

      ProcessBuilder pb =
          new ProcessBuilder(
              k6Bin.getAbsolutePath(),
              "run",
              "--no-usage-report",
              "--no-color",
              "--out",
              "json=" + streamJsonl.toAbsolutePath(),
              "--summary-export=" + summaryJson.toAbsolutePath(),
              scriptFile.toAbsolutePath().toString());
      pb.directory(jobDir.toFile());
      pb.redirectErrorStream(true);
      if (!secretHeaderName.isBlank() && !secretHeaderValue.isBlank()) {
        pb.environment().put("MEGHASTRA_AUTH_HDR_NAME", secretHeaderName);
        pb.environment().put("MEGHASTRA_AUTH_HDR_VAL", secretHeaderValue);
      }

      Process proc = pb.start();
      activeProcesses.put(jobId, proc);
      liveTickBuffers.put(jobId, Collections.synchronizedList(new ArrayList<>()));
      gaugeActiveWorkers.set((double) activeProcesses.size());

      updateJobState(job, "RUNNING", "EXECUTING_K6_HTTP_TRAFFIC", 25);
      emitSse(jobId, "status", toJobSummaryDto(job));

      // Drain stdout in background so pipe never blocks
      StringBuilder k6Stdout = new StringBuilder();
      CompletableFuture.runAsync(
          () -> {
            try (BufferedReader r =
                new BufferedReader(new InputStreamReader(proc.getInputStream(), StandardCharsets.UTF_8))) {
              String line;
              while ((line = r.readLine()) != null) {
                if (k6Stdout.length() < 8000) k6Stdout.append(line).append('\n');
              }
            } catch (Exception ignored) {
            }
          });

      boolean isInstrumentableLocalTarget = isBuiltInControlledSandboxTarget(targetUri);
      long startMs = System.currentTimeMillis();
      long hardTimeoutMs = (job.getDurationSec() + 18L) * 1000L;
      long byteOffset = 0L;
      int tickSeq = 0;

      while (proc.isAlive()) {
        if (Boolean.TRUE.equals(cancelledFlags.get(jobId))) {
          proc.destroyForcibly();
          break;
        }
        long elapsedMs = System.currentTimeMillis() - startMs;
        if (elapsedMs > hardTimeoutMs) {
          proc.destroyForcibly();
          job.setCompletedAt(Instant.now());
          job.setFailureReason("Execution exceeded hard timeout (" + (hardTimeoutMs / 1000) + "s) and was terminated.");
          updateJobState(job, "TIMED_OUT", "TIMED_OUT", 100);
          emitSse(jobId, "status", toJobSummaryDto(job));
          recordAudit(jobId, job.getOrganizationId(), actorEmail, "K6_JOB_TIMED_OUT", job.getFailureReason());
          return;
        }

        Thread.sleep(650);
        int elapsedSec = (int) Math.min(job.getDurationSec(), Math.max(1, elapsedMs / 1000L));
        int pct = Math.min(88, 20 + (int) Math.round((elapsedSec * 68.0) / Math.max(1, job.getDurationSec())));
        job.setElapsedSec(elapsedSec);
        job.setProgressPct(pct);
        jobRepo.save(job);

        // Parse newly appended k6 JSONL lines for live SSE telemetry
        if (Files.exists(streamJsonl)) {
          byteOffset = tailK6JsonlBucket(jobId, streamJsonl, byteOffset, ++tickSeq, elapsedSec, isInstrumentableLocalTarget);
        }
      }

      proc.waitFor(5, TimeUnit.SECONDS);

      if (Boolean.TRUE.equals(cancelledFlags.get(jobId))) {
        job.setCompletedAt(Instant.now());
        job.setFailureReason("Stopped immediately by operator emergency STOP control.");
        updateJobState(job, "CANCELLED", "WORKER_TERMINATED", job.getProgressPct());
        emitSse(jobId, "status", toJobSummaryDto(job));
        recordAudit(jobId, job.getOrganizationId(), actorEmail, "K6_EMERGENCY_STOP", "Operator stopped k6 worker " + job.getWorkerId());
        return;
      }

      // Finalize metrics collection
      updateJobState(job, "COLLECTING_METRICS", "PARSING_K6_SUMMARY_AND_PROMETHEUS", 92);
      emitSse(jobId, "status", toJobSummaryDto(job));

      if (Files.exists(streamJsonl)) {
        tailK6JsonlBucket(jobId, streamJsonl, byteOffset, ++tickSeq, job.getDurationSec(), isInstrumentableLocalTarget);
      }

      if (!Files.exists(summaryJson)) {
        throw new IllegalStateException(
            "k6 exited (code " + proc.exitValue() + ") without summary output: " + k6Stdout);
      }

      Map<String, Object> rawSummary =
          objectMapper.readValue(Files.readString(summaryJson, StandardCharsets.UTF_8), new TypeReference<>() {});
      Map<String, Object> finalResultMap =
          buildActualMeasuredResultFromK6Summary(job, rawSummary, irmConfig, isInstrumentableLocalTarget);

      updateJobState(job, "ANALYZING", "RUNNING_BOTTLENECK_DETECTION", 96);
      SimulationResultEntity savedRes = persistResultFromMap(job, finalResultMap);
      List<SimulationBottleneckEntity> bns =
          analyticalService.detectBottlenecks(
              jobId, finalResultMap, irmConfig, isInstrumentableLocalTarget);
      bottleneckRepo.deleteByJobId(jobId);
      bottleneckRepo.saveAll(bns);

      job.setElapsedSec(job.getDurationSec());
      job.setCompletedAt(Instant.now());
      updateJobState(job, "COMPLETED", "COMPLETED", 100);
      recordAudit(
          jobId,
          job.getOrganizationId(),
          actorEmail,
          "K6_JOB_COMPLETED",
          "Completed k6 run: totalReqs=" + savedRes.getTotalRequests() + ", P95=" + savedRes.getP95LatencyMs() + "ms.");

      emitSse(jobId, "complete", getFullSimulationJobDto(job));
      completeAllEmitters(jobId);

    } catch (Exception ex) {
      log.warn("k6 worker failed for {}: {}", jobId, ex.getMessage());
      SimulationJobEntity failed = jobRepo.findById(jobId).orElse(job);
      failed.setCompletedAt(Instant.now());
      failed.setFailureReason(truncate(ex.getMessage(), 950));
      updateJobState(failed, "FAILED", "FAILED", failed.getProgressPct());
      emitSse(jobId, "status", toJobSummaryDto(failed));
      completeAllEmitters(jobId);
    } finally {
      activeProcesses.remove(jobId);
      cancelledFlags.remove(jobId);
      gaugeActiveWorkers.set((double) activeProcesses.size());
      if (activeProcesses.isEmpty()) {
        gaugeLiveVus.set(0.0);
        gaugeLiveRps.set(0.0);
      }
      if (jobDir != null) {
        cleanupTempDirQuietly(jobDir);
      }
    }
  }

  public Map<String, Object> stopRunningJob(String jobId, String actorEmail) {
    SimulationJobEntity job =
        jobRepo
            .findById(jobId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Simulation job not found."));
    cancelledFlags.put(jobId, Boolean.TRUE);
    Process proc = activeProcesses.get(jobId);
    if (proc != null && proc.isAlive()) {
      proc.descendants().forEach(ProcessHandle::destroyForcibly);
      proc.destroyForcibly();
    }
    if (!Set.of("COMPLETED", "FAILED", "TIMED_OUT").contains(job.getStatus())) {
      job.setCompletedAt(Instant.now());
      job.setFailureReason("Stopped immediately by operator emergency STOP control.");
      updateJobState(job, "CANCELLED", "WORKER_TERMINATED", job.getProgressPct());
      recordAudit(jobId, job.getOrganizationId(), actorEmail, "K6_EMERGENCY_STOP", "Emergency stop invoked on " + jobId);
    }
    emitSse(jobId, "status", toJobSummaryDto(job));
    completeAllEmitters(jobId);
    return getFullSimulationJobDto(job);
  }

  public SseEmitter subscribeJobStream(SimulationJobEntity job) {
    SseEmitter emitter = new SseEmitter(180_000L);
    jobEmitters.computeIfAbsent(job.getId(), k -> new CopyOnWriteArrayList<>()).add(emitter);
    emitter.onCompletion(() -> removeEmitter(job.getId(), emitter));
    emitter.onTimeout(() -> removeEmitter(job.getId(), emitter));
    emitter.onError(e -> removeEmitter(job.getId(), emitter));

    try {
      emitter.send(SseEmitter.event().name("status").data(toJobSummaryDto(job)));
      List<Map<String, Object>> history = liveTickBuffers.get(job.getId());
      if (history != null && !history.isEmpty()) {
        emitter.send(SseEmitter.event().name("history").data(new ArrayList<>(history)));
      }
      if (Set.of("COMPLETED", "FAILED", "CANCELLED", "TIMED_OUT").contains(job.getStatus())) {
        emitter.send(SseEmitter.event().name("complete").data(getFullSimulationJobDto(job)));
        emitter.complete();
      }
    } catch (Exception ignored) {
    }
    return emitter;
  }

  // ===========================================================================
  // PART 9: QWEN3-4B VALIDATED JSON SIMULATION & BOTTLENECK INTERPRETATION
  // ===========================================================================

  @Transactional
  public Map<String, Object> runQwenSimulationOptimizationAnalysis(SimulationJobEntity job) {
    SimulationResultEntity res =
        resultRepo
            .findByJobId(job.getId())
            .orElseThrow(
                () ->
                    new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "Simulation job has no completed results yet."));
    List<SimulationBottleneckEntity> bottlenecks =
        bottleneckRepo.findByJobIdOrderByCreatedAtAsc(job.getId());

    Map<String, Object> evidencePayload = new LinkedHashMap<>();
    evidencePayload.put("simulationId", job.getId());
    evidencePayload.put("simulationMode", job.getSimulationMode());
    evidencePayload.put("provenance", res.getProvenance());
    evidencePayload.put("profileCode", job.getProfileCode());
    evidencePayload.put("irmConfiguration", parseMap(job.getIrmSnapshotJson()));
    evidencePayload.put(
        "metrics",
        Map.of(
            "performanceStatus", res.getPerformanceStatus(),
            "avgLatencyMs", res.getAvgLatencyMs(),
            "p95LatencyMs", res.getP95LatencyMs(),
            "p99LatencyMs", res.getP99LatencyMs(),
            "achievedRps", res.getAchievedRps(),
            "errorRatePct", res.getErrorRatePct(),
            "cpuUtilizationPct", res.getCpuUtilizationPct() != null ? res.getCpuUtilizationPct() : "UNAVAILABLE_EXTERNAL_ONLY",
            "dbConnUtilizationPct", res.getDbConnUtilizationPct() != null ? res.getDbConnUtilizationPct() : "UNAVAILABLE_EXTERNAL_ONLY",
            "maxSustainableRps", res.getMaxSustainableRps(),
            "estimatedMonthlyCostINR", res.getEstimatedMonthlyCostInr()));
    evidencePayload.put("detectedBottlenecks", bottlenecks);
    evidencePayload.put("costBreakdown", parseMap(res.getCostBreakdownJson()));

    String sysPrompt =
        "You are MEGHASTRA's Principal Performance & FinOps Architect powered by Qwen. "
            + "Interpret ONLY the provided verified simulation evidence and deterministic bottlenecks. "
            + "STRICT RULES: NEVER invent monthly cloud costs or claim theoretical estimates are actual measurements. "
            + "Return ONLY a valid JSON object.";

    String usrPrompt =
        "Simulation Evidence JSON:\n"
            + writeJson(evidencePayload)
            + "\n\nReturn a JSON object with EXACTLY these keys:\n"
            + "1. \"summary\": concise 2-3 sentence executive interpretation\n"
            + "2. \"detected_bottlenecks\": array of strings explaining latency/throughput bottlenecks\n"
            + "3. \"evidence\": array of strings citing exact metrics and provenance (" + res.getProvenance() + ")\n"
            + "4. \"recommendations\": array of actionable scaling & architecture optimizations\n"
            + "5. \"cost_impact\": object {\"baselineMonthlyINR\":number, \"optimizationNote\":string}\n"
            + "6. \"performance_tradeoffs\": array of strings explaining cost vs latency/reliability trade-offs\n"
            + "7. \"confidence\": string (e.g. \"HIGH (88%)\" or \"MODERATE (78% — analytical estimate)\")\n"
            + "8. \"limitations\": array of strings";

    InferenceService.ValidatedInferenceResult aiOut =
        inferenceService.executeStructuredJsonInference(sysPrompt, usrPrompt, AI_SIM_REQUIRED_KEYS);

    SimulationAiRecommendationEntity entity = new SimulationAiRecommendationEntity();
    entity.setId("saia-" + UUID.randomUUID().toString().substring(0, 8));
    entity.setJobId(job.getId());
    entity.setModelProfile(aiOut.modelProfile());
    entity.setModelId(aiOut.modelId());
    entity.setValidationStatus(aiOut.validationStatus());
    entity.setStructuredJson(aiOut.structuredJson() != null ? writeJson(aiOut.structuredJson()) : null);
    entity.setRawModelOutput(aiOut.rawOutput());
    entity.setLatencyMs(aiOut.latencyMs());
    entity.setErrorMessage(truncate(aiOut.errorMessage(), 880));
    aiRecRepo.save(entity);

    return toAiRecDto(entity);
  }

  // ===========================================================================
  // VALIDATED K6 SCRIPT COMPILER & JSONL / SUMMARY PARSERS
  // ===========================================================================

  private String generateValidatedK6Script(
      SimulationJobEntity job,
      URI baseUri,
      Map<String, Object> trafficParams,
      List<Map<String, Object>> customEndpoints,
      boolean hasEnvAuthHeader) {
    int vus = job.getVirtualUsers();
    int rps = job.getTargetRps();
    int dur = job.getDurationSec();
    int rampUp = Math.max(1, Math.min(dur / 3, toInt(trafficParams.get("rampUpSec"), 2)));
    int rampDown = Math.max(1, Math.min(dur / 3, toInt(trafficParams.get("rampDownSec"), 2)));
    int steady = Math.max(1, dur - rampUp - rampDown);
    double thinkSec = Math.max(0.05, Math.min(5.0, toDouble(trafficParams.get("thinkTimeSec"), 0.25)));
    double maxErrRate = Math.min(0.90, Math.max(0.01, toDouble(trafficParams.get("maxErrorThresholdPct"), 25.0) / 100.0));

    List<Map<String, Object>> cleanEps = new ArrayList<>();
    String baseOrigin = buildOriginString(baseUri);
    String defaultPath = baseUri.getRawPath() == null || baseUri.getRawPath().isBlank() ? "/" : baseUri.getRawPath();
    if (baseUri.getRawQuery() != null && !baseUri.getRawQuery().isBlank()) {
      defaultPath += "?" + baseUri.getRawQuery();
    }

    if (customEndpoints != null && !customEndpoints.isEmpty()) {
      for (Map<String, Object> ep : customEndpoints) {
        String m = strOr(ep.get("method"), "GET").toUpperCase(Locale.ROOT);
        if (!ALLOWED_HTTP_METHODS.contains(m)) continue;
        String p = strOr(ep.get("path"), defaultPath);
        if (!p.startsWith("/")) p = "/" + p;
        cleanEps.add(
            Map.of(
                "method", m,
                "url", baseOrigin + p,
                "weight", Math.max(1, toInt(ep.get("weightPct"), 25)),
                "body", strOr(ep.get("body"), "{\"probe\":\"meghastra-k6\"}")));
      }
    }
    if (cleanEps.isEmpty()) {
      String m = strOr(trafficParams.get("httpMethod"), "GET").toUpperCase(Locale.ROOT);
      if (!ALLOWED_HTTP_METHODS.contains(m)) m = "GET";
      cleanEps.add(
          Map.of(
              "method", m,
              "url", job.getTargetUrl(),
              "weight", 100,
              "body", strOr(trafficParams.get("requestBody"), "{\"probe\":\"meghastra-k6\"}")));
    }

    String scenarioJson;
    String exec = job.getExecutorType().toLowerCase(Locale.ROOT);
    switch (exec) {
      case "constant-arrival-rate" ->
          scenarioJson =
              writeJson(
                  Map.of(
                      "default",
                      Map.of(
                          "executor", "constant-arrival-rate",
                          "rate", rps,
                          "timeUnit", "1s",
                          "duration", dur + "s",
                          "preAllocatedVUs", Math.max(2, vus),
                          "maxVUs", Math.max(4, vus * 2))));
      case "ramping-arrival-rate", "stress" ->
          scenarioJson =
              writeJson(
                  Map.of(
                      "default",
                      Map.of(
                          "executor", "ramping-arrival-rate",
                          "startRate", Math.max(1, rps / 4),
                          "timeUnit", "1s",
                          "preAllocatedVUs", Math.max(2, vus),
                          "maxVUs", Math.max(4, vus * 2),
                          "stages",
                          List.of(
                              Map.of("target", rps, "duration", rampUp + "s"),
                              Map.of("target", "stress".equals(exec) ? (int) Math.round(rps * 1.5) : rps, "duration", steady + "s"),
                              Map.of("target", 1, "duration", rampDown + "s")))));
      case "spike" ->
          scenarioJson =
              writeJson(
                  Map.of(
                      "default",
                      Map.of(
                          "executor", "ramping-vus",
                          "startVUs", 1,
                          "stages",
                          List.of(
                              Map.of("target", Math.max(1, vus / 3), "duration", Math.max(1, dur / 4) + "s"),
                              Map.of("target", vus, "duration", Math.max(2, dur / 2) + "s"),
                              Map.of("target", 1, "duration", Math.max(1, dur - (dur / 4) - (dur / 2)) + "s")))));
      case "smoke" ->
          scenarioJson =
              writeJson(
                  Map.of(
                      "default",
                      Map.of(
                          "executor", "constant-vus",
                          "vus", Math.min(2, vus),
                          "duration", Math.min(8, dur) + "s")));
      case "breakpoint" ->
          scenarioJson =
              writeJson(
                  Map.of(
                      "default",
                      Map.of(
                          "executor", "ramping-arrival-rate",
                          "startRate", Math.max(2, rps / 3),
                          "timeUnit", "1s",
                          "preAllocatedVUs", Math.max(2, vus),
                          "maxVUs", Math.max(4, vus * 2),
                          "stages",
                          List.of(Map.of("target", rps * 2, "duration", dur + "s")))));
      case "constant-vus", "soak" ->
          scenarioJson =
              writeJson(
                  Map.of(
                      "default",
                      Map.of("executor", "constant-vus", "vus", vus, "duration", dur + "s")));
      default -> // ramping-vus
          scenarioJson =
              writeJson(
                  Map.of(
                      "default",
                      Map.of(
                          "executor", "ramping-vus",
                          "startVUs", 1,
                          "stages",
                          List.of(
                              Map.of("target", vus, "duration", rampUp + "s"),
                              Map.of("target", vus, "duration", steady + "s"),
                              Map.of("target", 0, "duration", rampDown + "s")))));
    }

    boolean abortOnFail = "breakpoint".equals(exec);
    String endpointsLiteral = writeJson(cleanEps);

    return """
        import http from 'k6/http';
        import { check, sleep } from 'k6';

        const ENDPOINTS = %s;
        const TOTAL_WEIGHT = ENDPOINTS.reduce((acc, e) => acc + e.weight, 0);

        export const options = {
          scenarios: %s,
          maxRedirects: 0,
          userAgent: 'MEGHASTRA-Authorized-k6-Worker/2.2',
          thresholds: {
            http_req_failed: [{ threshold: 'rate<%s', abortOnFail: %s }]
          }
        };

        function pickEndpoint() {
          let r = Math.random() * TOTAL_WEIGHT;
          for (const ep of ENDPOINTS) {
            if (r < ep.weight) return ep;
            r -= ep.weight;
          }
          return ENDPOINTS[0];
        }

        export default function () {
          const ep = pickEndpoint();
          const headers = { 'Content-Type': 'application/json', 'X-Meghastra-Job': %s };
          if (__ENV.MEGHASTRA_AUTH_HDR_NAME && __ENV.MEGHASTRA_AUTH_HDR_VAL) {
            headers[__ENV.MEGHASTRA_AUTH_HDR_NAME] = __ENV.MEGHASTRA_AUTH_HDR_VAL;
          }
          const params = { headers, timeout: '5s' };
          const res = ep.method === 'POST'
            ? http.post(ep.url, ep.body, params)
            : http.get(ep.url, params);

          check(res, {
            'status is 2xx or 3xx': (r) => r.status >= 200 && r.status < 400
          });
          sleep(%s);
        }
        """.formatted(
            endpointsLiteral,
            scenarioJson,
            maxErrRate,
            abortOnFail,
            writeJson(job.getId()),
            thinkSec);
  }

  @SuppressWarnings("unchecked")
  private long tailK6JsonlBucket(
      String jobId,
      Path jsonlPath,
      long startOffset,
      int seq,
      int elapsedSec,
      boolean queryPrometheus) {
    List<Double> durations = new ArrayList<>();
    int reqCount = 0;
    int errCount = 0;
    long bytesRecv = 0L;
    int latestVus = 0;
    long newOffset = startOffset;

    try (FileInputStream fis = new FileInputStream(jsonlPath.toFile())) {
      fis.skip(startOffset);
      byte[] chunk = fis.readAllBytes();
      newOffset = startOffset + chunk.length;
      String text = new String(chunk, StandardCharsets.UTF_8);
      for (String line : text.split("\n")) {
        if (line.isBlank() || !line.startsWith("{")) continue;
        try {
          Map<String, Object> ev = objectMapper.readValue(line, new TypeReference<>() {});
          if (!"Point".equals(ev.get("type"))) continue;
          String metric = strOr(ev.get("metric"), "");
          Map<String, Object> data = (Map<String, Object>) ev.get("data");
          if (data == null) continue;
          double val = toDouble(data.get("value"), 0.0);

          switch (metric) {
            case "http_req_duration" -> durations.add(val);
            case "http_reqs" -> reqCount += (int) val;
            case "http_req_failed" -> {
              if (val > 0) errCount++;
            }
            case "data_received" -> bytesRecv += (long) val;
            case "vus" -> latestVus = Math.max(latestVus, (int) val);
          }
        } catch (Exception ignored) {
        }
      }
    } catch (Exception ignored) {
    }

    if (reqCount == 0 && durations.isEmpty() && latestVus == 0) {
      return newOffset;
    }

    durations.sort(Comparator.naturalOrder());
    double avgMs =
        durations.isEmpty()
            ? 0.0
            : round1(durations.stream().mapToDouble(Double::doubleValue).average().orElse(0.0));
    double p95Ms = durations.isEmpty() ? 0.0 : round1(percentile(durations, 0.95));
    double p99Ms = durations.isEmpty() ? 0.0 : round1(percentile(durations, 0.99));
    double rps = round1(reqCount / 0.65);
    double errPct = reqCount > 0 ? round2((errCount * 100.0) / reqCount) : 0.0;
    double mbps = round2((bytesRecv * 8.0) / (0.65 * 1_000_000.0));

    gaugeLiveVus.set((double) latestVus);
    gaugeLiveRps.set(rps);
    gaugeLiveP95Ms.set(p95Ms);

    Map<String, Object> tick = new LinkedHashMap<>();
    tick.put("seq", seq);
    tick.put("second", elapsedSec);
    tick.put("label", elapsedSec + "s");
    tick.put("provenance", "ACTUAL_MEASURED");
    tick.put("vus", latestVus);
    tick.put("rps", rps);
    tick.put("avgLatencyMs", avgMs);
    tick.put("p95LatencyMs", p95Ms);
    tick.put("p99LatencyMs", p99Ms);
    tick.put("errorRatePct", errPct);
    tick.put("throughputMbps", mbps);

    if (queryPrometheus) {
      Map<String, Double> prom = queryLocalPrometheusSnapshot();
      tick.put("cpuUtilPct", prom.get("cpuPct"));
      tick.put("memoryUtilPct", prom.get("memPct"));
      tick.put("dbConnUtilPct", prom.get("dbConnPct"));
    }

    List<Map<String, Object>> buf = liveTickBuffers.get(jobId);
    if (buf != null) {
      buf.add(tick);
    }
    emitSse(jobId, "tick", tick);
    return newOffset;
  }

  @SuppressWarnings("unchecked")
  private Map<String, Object> buildActualMeasuredResultFromK6Summary(
      SimulationJobEntity job,
      Map<String, Object> rawSummary,
      Map<String, Object> irmConfig,
      boolean localInstrumented) {
    Map<String, Object> metrics =
        rawSummary.get("metrics") instanceof Map<?, ?> m
            ? (Map<String, Object>) m
            : Map.of();

    Map<String, Object> dur = metricMap(metrics, "http_req_duration");
    Map<String, Object> reqs = metricMap(metrics, "http_reqs");
    Map<String, Object> failed = metricMap(metrics, "http_req_failed");
    Map<String, Object> dropped = metricMap(metrics, "dropped_iterations");
    Map<String, Object> checks = metricMap(metrics, "checks");
    Map<String, Object> dataRecv = metricMap(metrics, "data_received");

    double avgMs = round2(toDouble(dur.get("avg"), 0.0));
    double minMs = round2(toDouble(dur.get("min"), 0.0));
    double maxMs = round2(toDouble(dur.get("max"), 0.0));
    double p50Ms = round2(toDouble(dur.get("med"), avgMs));
    double p90Ms = round2(toDouble(dur.get("p(90)"), avgMs * 1.2));
    double p95Ms = round2(toDouble(dur.get("p(95)"), p90Ms));
    double p99Ms = round2(toDouble(dur.get("p(99)"), Math.max(p95Ms, maxMs * 0.92)));

    long totalReqs = (long) toDouble(reqs.get("count"), 0.0);
    double achievedRps = round2(toDouble(reqs.get("rate"), 0.0));
    long failedReqs = (long) toDouble(failed.get("passes"), 0.0); // In k6 http_req_failed, passes == failed requests!
    long successReqs = Math.max(0L, totalReqs - failedReqs);
    double errorRatePct = totalReqs > 0 ? round2((failedReqs * 100.0) / totalReqs) : 0.0;
    long droppedCount = (long) toDouble(dropped.get("count"), 0.0);
    long checksPassed = (long) toDouble(checks.get("passes"), successReqs);
    long checksFailed = (long) toDouble(checks.get("fails"), failedReqs);
    double recvRateBytesSec = toDouble(dataRecv.get("rate"), 0.0);
    double throughputMbps = round2((recvRateBytesSec * 8.0) / 1_000_000.0);

    Double cpuPct = null;
    Double memPct = null;
    Double dbConnPct = null;
    String telemetryNotice;
    if (localInstrumented) {
      Map<String, Double> prom = queryLocalPrometheusSnapshot();
      cpuPct = prom.get("cpuPct");
      memPct = prom.get("memPct");
      dbConnPct = prom.get("dbConnPct");
      telemetryNotice =
          cpuPct != null
              ? "ACTUAL_MEASURED HTTP metrics from Grafana k6 + live internal JVM/DB metrics scraped via Prometheus (" + prometheusUrl + ") & OpenTelemetry."
              : "ACTUAL_MEASURED HTTP metrics from Grafana k6 (Prometheus scrape warming up).";
    } else {
      telemetryNotice =
          "Internal infrastructure telemetry unavailable — external HTTP measurements only.";
    }

    String provider = strOr(irmConfig.get("provider"), "aws");
    String serviceModel = strOr(irmConfig.get("serviceModel"), "PaaS");
    String deploymentModel = strOr(irmConfig.get("deploymentModel"), "Public Cloud");
    String pricingModel = strOr(irmConfig.get("pricingModel"), "ON_DEMAND");
    String tier = strOr(irmConfig.get("instanceTier"), "medium");
    int instances = Math.max(1, toInt(irmConfig.get("instances"), 2));
    boolean multiAz = irmConfig.get("multiAz") == null || Boolean.TRUE.equals(irmConfig.get("multiAz"));
    boolean cache = irmConfig.get("cacheEnabled") == null || Boolean.TRUE.equals(irmConfig.get("cacheEnabled"));
    boolean cdn = irmConfig.get("cdnEnabled") == null || Boolean.TRUE.equals(irmConfig.get("cdnEnabled"));
    int storageGb = Math.max(50, toInt(irmConfig.get("storageGB"), 400));

    Map<String, Object> cost =
        analyticalService.calculateDetailedConfigCost(
            provider,
            serviceModel,
            deploymentModel,
            pricingModel,
            tier,
            instances,
            multiAz,
            cache,
            cdn,
            storageGb,
            Math.max(100, (int) Math.round(throughputMbps * 20.0)),
            Math.max(100, job.getVirtualUsers() * 10),
            Math.max(10.0, achievedRps));

    int maxCapRps = instances * ("small".equals(tier) ? 120 : ("large".equals(tier) ? 620 : 280));
    double headroom = Math.max(0.0, round1(((maxCapRps - achievedRps) * 100.0) / Math.max(1.0, maxCapRps)));
    String perfStatus =
        errorRatePct > 5.0
            ? "FAILED"
            : (errorRatePct > 1.0 || p95Ms > 400.0
                ? "DEGRADED"
                : (headroom < 20.0 ? "NEAR_CAPACITY" : "HEALTHY"));

    List<Map<String, Object>> ticks =
        new ArrayList<>(liveTickBuffers.getOrDefault(job.getId(), List.of()));

    Map<String, Object> out = new LinkedHashMap<>();
    out.put("provenance", "ACTUAL_MEASURED");
    out.put("performanceStatus", perfStatus);
    out.put("avgLatencyMs", avgMs);
    out.put("minLatencyMs", minMs);
    out.put("maxLatencyMs", maxMs);
    out.put("p50LatencyMs", p50Ms);
    out.put("p90LatencyMs", p90Ms);
    out.put("p95LatencyMs", p95Ms);
    out.put("p99LatencyMs", p99Ms);
    out.put("achievedRps", achievedRps);
    out.put("totalRequests", totalReqs);
    out.put("successfulRequests", successReqs);
    out.put("failedRequests", failedReqs);
    out.put("http2xx", successReqs);
    out.put("http3xx", 0L);
    out.put("http4xx", 0L);
    out.put("http5xx", failedReqs);
    out.put("timeoutCount", 0L);
    out.put("connectionFailures", 0L);
    out.put("droppedIterations", droppedCount);
    out.put("checksPassed", checksPassed);
    out.put("checksFailed", checksFailed);
    out.put("networkThroughputMbps", throughputMbps);
    out.put("cpuUtilizationPct", cpuPct);
    out.put("memoryUtilizationPct", memPct);
    out.put("dbUtilizationPct", dbConnPct);
    out.put("dbConnUtilizationPct", dbConnPct);
    out.put("cacheHitRatioPct", null);
    out.put("queueDepth", null);
    out.put("errorRatePct", errorRatePct);
    out.put("capacityHeadroomPct", headroom);
    out.put("maxSustainableRps", maxCapRps);
    out.put("estimatedMonthlyCostINR", cost.get("totalMonthlyINR"));
    out.put("internalTelemetryAvailable", localInstrumented && cpuPct != null);
    out.put("telemetryNotice", telemetryNotice);
    out.put("timeSeries", ticks);
    out.put("costBreakdown", cost);
    out.put(
        "limitations",
        List.of(
            "HTTP latency, RPS, and status counts are ACTUAL_MEASURED by Grafana k6 from this development host.",
            localInstrumented
                ? "Local development laptop capacity (i5-13420H / 16GB RAM) bounds peak local RPS; use isolated regional k6 workers in production."
                : "Internal infrastructure telemetry unavailable — external HTTP measurements only."));
    return out;
  }

  // ===========================================================================
  // PROMETHEUS QUERY, TARGET VERIFICATION & PERSISTENCE HELPERS
  // ===========================================================================

  private boolean checkPrometheusUp() {
    try {
      HttpRequest req =
          HttpRequest.newBuilder()
              .uri(URI.create(prometheusUrl + "/-/healthy"))
              .timeout(Duration.ofSeconds(2))
              .GET()
              .build();
      HttpResponse<String> res = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
      return res.statusCode() == 200;
    } catch (Exception e) {
      return false;
    }
  }

  public Map<String, Double> queryLocalPrometheusSnapshot() {
    Map<String, Double> out = new LinkedHashMap<>();
    Double cpuRatio = queryPromScalar("process_cpu_usage{application=\"meghastra-backend\"}");
    Double jvmUsed = queryPromScalar("sum(jvm_memory_used_bytes{application=\"meghastra-backend\",area=\"heap\"})");
    Double jvmMax = queryPromScalar("sum(jvm_memory_max_bytes{application=\"meghastra-backend\",area=\"heap\"})");
    Double hkActive = queryPromScalar("hikaricp_connections_active{application=\"meghastra-backend\"}");
    Double hkMax = queryPromScalar("hikaricp_connections_max{application=\"meghastra-backend\"}");

    if (cpuRatio != null) out.put("cpuPct", round1(Math.min(100.0, cpuRatio * 100.0)));
    if (jvmUsed != null && jvmMax != null && jvmMax > 0) {
      out.put("memPct", round1(Math.min(100.0, (jvmUsed * 100.0) / jvmMax)));
    }
    if (hkActive != null && hkMax != null && hkMax > 0) {
      out.put("dbConnPct", round1(Math.min(100.0, (hkActive * 100.0) / hkMax)));
    }
    return out;
  }

  @SuppressWarnings("unchecked")
  private Double queryPromScalar(String promQl) {
    try {
      String encoded = URLEncoder.encode(promQl, StandardCharsets.UTF_8);
      HttpRequest req =
          HttpRequest.newBuilder()
              .uri(URI.create(prometheusUrl + "/api/v1/query?query=" + encoded))
              .timeout(Duration.ofMillis(1500))
              .GET()
              .build();
      HttpResponse<String> res = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
      if (res.statusCode() != 200) return null;
      Map<String, Object> parsed = objectMapper.readValue(res.body(), new TypeReference<>() {});
      Map<String, Object> data = (Map<String, Object>) parsed.get("data");
      if (data == null) return null;
      List<Map<String, Object>> result = (List<Map<String, Object>>) data.get("result");
      if (result == null || result.isEmpty()) return null;
      List<Object> valPair = (List<Object>) result.get(0).get("value");
      if (valPair == null || valPair.size() < 2) return null;
      return Double.parseDouble(String.valueOf(valPair.get(1)));
    } catch (Exception e) {
      return null;
    }
  }

  private LoadTestAuthorizationEntity validateAuthorizedLoadTestTarget(
      String targetUrl,
      String authorizationId,
      String organizationId,
      String anonymousOwnerHash,
      int vus,
      int rps,
      int durationSec) {
    URI uri = parseAndValidateBaseUri(targetUrl);
    boolean isLocalSandbox = isBuiltInControlledSandboxTarget(uri);

    if (!isLocalSandbox) {
      if (organizationId == null) {
        throw new ResponseStatusException(
            HttpStatus.FORBIDDEN,
            "Public unauthenticated users cannot execute live HTTP load tests against external domains. Use Mode A Theoretical Simulation or the Controlled Local Sandbox Target.");
      }
      validateExternalPublicIpSafety(uri);
    }

    LoadTestAuthorizationEntity auth;
    if (!authorizationId.isBlank()) {
      auth =
          authRepo
              .findById(authorizationId)
              .orElseThrow(
                  () ->
                      new ResponseStatusException(
                          HttpStatus.FORBIDDEN, "Target authorization record not found."));
    } else if (isLocalSandbox) {
      // Auto-provision scoped sandbox token for controlled local test endpoint
      Map<String, Object> created =
          createOrVerifyTargetAuthorization(
              Map.of("targetUrl", targetUrl, "verificationMethod", "LOCAL_CONTROLLED_SANDBOX"),
              organizationId,
              anonymousOwnerHash,
              organizationId != null ? "org-operator" : "public-sandbox-user",
              false);
      auth = authRepo.findById(String.valueOf(created.get("authorizationId"))).orElseThrow();
    } else {
      String origin = buildOriginString(uri);
      auth =
          authRepo
              .findFirstByTargetOriginAndStatusOrderByCreatedAtDesc(origin, "VERIFIED")
              .orElseThrow(
                  () ->
                      new ResponseStatusException(
                          HttpStatus.FORBIDDEN,
                          "Target origin '"
                              + origin
                              + "' is NOT authorized for active load testing. Complete DNS TXT or .well-known ownership verification first."));
    }

    if (!"VERIFIED".equals(auth.getStatus()) || auth.getExpiresAt().isBefore(Instant.now())) {
      throw new ResponseStatusException(
          HttpStatus.FORBIDDEN, "Target load-test authorization is not VERIFIED or has expired.");
    }
    if (organizationId != null && auth.getOrganizationId() != null && !organizationId.equals(auth.getOrganizationId())) {
      throw new ResponseStatusException(
          HttpStatus.FORBIDDEN, "Cross-tenant load-test authorization usage is strictly prohibited.");
    }
    if (!targetUrl.startsWith(auth.getTargetOrigin())) {
      throw new ResponseStatusException(
          HttpStatus.FORBIDDEN,
          "Target URL '" + targetUrl + "' does not match authorized origin '" + auth.getTargetOrigin() + "'.");
    }
    if (vus > auth.getMaxVusAllowed() || rps > auth.getMaxRpsAllowed() || durationSec > auth.getMaxDurationSec()) {
      throw new ResponseStatusException(
          HttpStatus.BAD_REQUEST,
          "Requested load ("
              + vus
              + " VUs, "
              + rps
              + " RPS, "
              + durationSec
              + "s) exceeds governance limits ("
              + auth.getMaxVusAllowed()
              + " VUs, "
              + auth.getMaxRpsAllowed()
              + " RPS, "
              + auth.getMaxDurationSec()
              + "s).");
    }
    return auth;
  }

  private URI parseAndValidateBaseUri(String rawUrl) {
    if (rawUrl == null || rawUrl.isBlank() || rawUrl.length() > 1024) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Valid HTTP/HTTPS targetUrl is required.");
    }
    URI uri;
    try {
      uri = URI.create(rawUrl.trim());
    } catch (Exception e) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Malformed targetUrl syntax.");
    }
    String scheme = uri.getScheme() == null ? "" : uri.getScheme().toLowerCase(Locale.ROOT);
    if (!Set.of("http", "https").contains(scheme)) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only http:// and https:// schemes are permitted.");
    }
    if (uri.getUserInfo() != null) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Credentials in targetUrl are prohibited.");
    }
    if (uri.getHost() == null || uri.getHost().isBlank()) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Target hostname is missing.");
    }
    int port = uri.getPort();
    if (port != -1 && !ALLOWED_PORTS.contains(port) && !isBuiltInControlledSandboxTarget(uri)) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Restricted target port: " + port);
    }
    return uri;
  }

  private boolean isBuiltInControlledSandboxTarget(URI uri) {
    String h = uri.getHost() == null ? "" : uri.getHost().toLowerCase(Locale.ROOT);
    String path = uri.getRawPath() == null ? "" : uri.getRawPath();
    boolean isLocalHost = "127.0.0.1".equals(h) || "localhost".equals(h);
    return isLocalHost && path.startsWith("/api/v1/public/sandbox-target");
  }

  private void validateExternalPublicIpSafety(URI uri) {
    String host = uri.getHost().toLowerCase(Locale.ROOT);
    if (Set.of("localhost", "metadata.google.internal", "metadata", "instance-data").contains(host)
        || host.endsWith(".localhost")
        || host.endsWith(".local")
        || host.endsWith(".internal")) {
      throw new ResponseStatusException(
          HttpStatus.BAD_REQUEST, "SSRF Guard: internal/local hostnames are blocked.");
    }
    try {
      InetAddress[] addrs = InetAddress.getAllByName(host);
      for (InetAddress a : addrs) {
        String ip = a.getHostAddress();
        if (a.isLoopbackAddress()
            || a.isSiteLocalAddress()
            || a.isLinkLocalAddress()
            || a.isAnyLocalAddress()
            || a.isMulticastAddress()
            || ip.startsWith("169.254.")
            || ip.startsWith("100.64.")
            || ip.startsWith("100.100.")
            || ip.startsWith("fc00:")
            || ip.startsWith("fd00:")) {
          throw new ResponseStatusException(
              HttpStatus.BAD_REQUEST,
              "SSRF Guard: target resolves to blocked private/loopback/metadata IP (" + ip + ").");
        }
      }
    } catch (ResponseStatusException rse) {
      throw rse;
    } catch (Exception dnsErr) {
      throw new ResponseStatusException(
          HttpStatus.BAD_REQUEST, "DNS resolution failed for '" + host + "'.");
    }
  }

  private boolean verifyDnsTxtRecord(String host, String expectedToken) {
    for (String qName : List.of("_meghastra-loadtest." + host, host)) {
      try {
        Hashtable<String, String> env = new Hashtable<>();
        env.put("java.naming.factory.initial", "com.sun.jndi.dns.DnsContextFactory");
        env.put("com.sun.jndi.dns.timeout.initial", "2000");
        DirContext ctx = new InitialDirContext(env);
        Attributes attrs = ctx.getAttributes(qName, new String[] {"TXT"});
        Attribute txt = attrs.get("TXT");
        if (txt != null) {
          for (int i = 0; i < txt.size(); i++) {
            String v = String.valueOf(txt.get(i)).replace("\"", "");
            if (v.contains(expectedToken)) return true;
          }
        }
      } catch (Exception ignored) {
      }
    }
    return false;
  }

  private boolean verifyWellKnownFile(String origin, String expectedToken) {
    try {
      HttpRequest req =
          HttpRequest.newBuilder()
              .uri(URI.create(origin + "/.well-known/meghastra-verify.txt"))
              .timeout(Duration.ofSeconds(4))
              .GET()
              .build();
      HttpResponse<String> res = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
      return res.statusCode() == 200 && res.body() != null && res.body().contains(expectedToken);
    } catch (Exception e) {
      return false;
    }
  }

  @SuppressWarnings("unchecked")
  private SimulationResultEntity persistResultFromMap(
      SimulationJobEntity job, Map<String, Object> m) {
    SimulationResultEntity r = resultRepo.findByJobId(job.getId()).orElseGet(SimulationResultEntity::new);
    if (r.getId() == null) r.setId("sres-" + UUID.randomUUID().toString().substring(0, 8));
    r.setJobId(job.getId());
    r.setProvenance(strOr(m.get("provenance"), job.getProvenance()));
    r.setPerformanceStatus(strOr(m.get("performanceStatus"), "HEALTHY"));
    r.setAvgLatencyMs(toDouble(m.get("avgLatencyMs"), 0.0));
    r.setMinLatencyMs(toDouble(m.get("minLatencyMs"), 0.0));
    r.setMaxLatencyMs(toDouble(m.get("maxLatencyMs"), 0.0));
    r.setP50LatencyMs(toDouble(m.get("p50LatencyMs"), 0.0));
    r.setP90LatencyMs(toDouble(m.get("p90LatencyMs"), 0.0));
    r.setP95LatencyMs(toDouble(m.get("p95LatencyMs"), 0.0));
    r.setP99LatencyMs(toDouble(m.get("p99LatencyMs"), 0.0));
    r.setAchievedRps(toDouble(m.get("achievedRps"), 0.0));
    r.setTotalRequests((long) toDouble(m.get("totalRequests"), 0.0));
    r.setSuccessfulRequests((long) toDouble(m.get("successfulRequests"), 0.0));
    r.setFailedRequests((long) toDouble(m.get("failedRequests"), 0.0));
    r.setHttp2xx((long) toDouble(m.get("http2xx"), 0.0));
    r.setHttp3xx((long) toDouble(m.get("http3xx"), 0.0));
    r.setHttp4xx((long) toDouble(m.get("http4xx"), 0.0));
    r.setHttp5xx((long) toDouble(m.get("http5xx"), 0.0));
    r.setTimeoutCount((long) toDouble(m.get("timeoutCount"), 0.0));
    r.setConnectionFailures((long) toDouble(m.get("connectionFailures"), 0.0));
    r.setDroppedIterations((long) toDouble(m.get("droppedIterations"), 0.0));
    r.setChecksPassed((long) toDouble(m.get("checksPassed"), 0.0));
    r.setChecksFailed((long) toDouble(m.get("checksFailed"), 0.0));
    r.setNetworkThroughputMbps(toDouble(m.get("networkThroughputMbps"), 0.0));
    r.setCpuUtilizationPct(m.get("cpuUtilizationPct") instanceof Number n ? n.doubleValue() : null);
    r.setMemoryUtilizationPct(m.get("memoryUtilizationPct") instanceof Number n ? n.doubleValue() : null);
    r.setDbUtilizationPct(m.get("dbUtilizationPct") instanceof Number n ? n.doubleValue() : null);
    r.setDbConnUtilizationPct(m.get("dbConnUtilizationPct") instanceof Number n ? n.doubleValue() : null);
    r.setCacheHitRatioPct(m.get("cacheHitRatioPct") instanceof Number n ? n.doubleValue() : null);
    r.setQueueDepth(m.get("queueDepth") instanceof Number n ? n.doubleValue() : null);
    r.setErrorRatePct(toDouble(m.get("errorRatePct"), 0.0));
    r.setCapacityHeadroomPct(toDouble(m.get("capacityHeadroomPct"), 0.0));
    r.setMaxSustainableRps(toInt(m.get("maxSustainableRps"), 0));
    r.setEstimatedMonthlyCostInr((long) toDouble(m.get("estimatedMonthlyCostINR"), 0.0));
    r.setInternalTelemetryAvailable(Boolean.TRUE.equals(m.get("internalTelemetryAvailable")));
    r.setTelemetryNotice(strOr(m.get("telemetryNotice"), ""));
    r.setTimeSeriesJson(writeJson(m.getOrDefault("timeSeries", List.of())));
    r.setCostBreakdownJson(writeJson(m.getOrDefault("costBreakdown", Map.of())));
    r.setLimitationsJson(writeJson(m.getOrDefault("limitations", List.of())));
    r.setCreatedAt(Instant.now());
    return resultRepo.save(r);
  }

  public Map<String, Object> getFullSimulationJobDto(SimulationJobEntity job) {
    Map<String, Object> out = new LinkedHashMap<>(toJobSummaryDto(job));
    out.put("trafficParams", parseMap(job.getTrafficParamsJson()));
    out.put("appParams", parseMap(job.getAppParamsJson()));
    out.put("irmConfig", parseMap(job.getIrmSnapshotJson()));
    resultRepo.findByJobId(job.getId()).ifPresent(r -> out.put("results", toResultDto(r)));
    out.put("bottlenecks", bottleneckRepo.findByJobIdOrderByCreatedAtAsc(job.getId()));
    aiRecRepo.findFirstByJobIdOrderByCreatedAtDesc(job.getId()).ifPresent(a -> out.put("aiAnalysis", toAiRecDto(a)));
    out.put("auditEvents", auditEventRepo.findTop50ByJobIdOrderByCreatedAtDesc(job.getId()));
    return out;
  }

  public Map<String, Object> toJobSummaryDto(SimulationJobEntity j) {
    Map<String, Object> m = new LinkedHashMap<>();
    m.put("jobId", j.getId());
    m.put("simulationMode", j.getSimulationMode());
    m.put("profileCode", j.getProfileCode());
    m.put("executorType", j.getExecutorType());
    m.put("status", j.getStatus());
    m.put("currentStage", j.getCurrentStage());
    m.put("targetUrl", j.getTargetUrl());
    m.put("workerId", j.getWorkerId());
    m.put("virtualUsers", j.getVirtualUsers());
    m.put("targetRps", j.getTargetRps());
    m.put("durationSec", j.getDurationSec());
    m.put("elapsedSec", j.getElapsedSec());
    m.put("remainingSec", Math.max(0, j.getDurationSec() - j.getElapsedSec()));
    m.put("progressPct", j.getProgressPct());
    m.put("irmVersion", j.getIrmVersion());
    m.put("pricingVersion", j.getPricingVersion());
    m.put("provenance", j.getProvenance());
    m.put("failureReason", j.getFailureReason());
    m.put("createdAt", j.getCreatedAt().toString());
    m.put("completedAt", j.getCompletedAt() != null ? j.getCompletedAt().toString() : null);
    return m;
  }

  private Map<String, Object> toResultDto(SimulationResultEntity r) {
    Map<String, Object> m = new LinkedHashMap<>();
    m.put("provenance", r.getProvenance());
    m.put("performanceStatus", r.getPerformanceStatus());
    m.put("avgLatencyMs", r.getAvgLatencyMs());
    m.put("minLatencyMs", r.getMinLatencyMs());
    m.put("maxLatencyMs", r.getMaxLatencyMs());
    m.put("p50LatencyMs", r.getP50LatencyMs());
    m.put("p90LatencyMs", r.getP90LatencyMs());
    m.put("p95LatencyMs", r.getP95LatencyMs());
    m.put("p99LatencyMs", r.getP99LatencyMs());
    m.put("achievedRps", r.getAchievedRps());
    m.put("totalRequests", r.getTotalRequests());
    m.put("successfulRequests", r.getSuccessfulRequests());
    m.put("failedRequests", r.getFailedRequests());
    m.put("http2xx", r.getHttp2xx());
    m.put("http3xx", r.getHttp3xx());
    m.put("http4xx", r.getHttp4xx());
    m.put("http5xx", r.getHttp5xx());
    m.put("timeoutCount", r.getTimeoutCount());
    m.put("connectionFailures", r.getConnectionFailures());
    m.put("droppedIterations", r.getDroppedIterations());
    m.put("checksPassed", r.getChecksPassed());
    m.put("checksFailed", r.getChecksFailed());
    m.put("networkThroughputMbps", r.getNetworkThroughputMbps());
    m.put("cpuUtilizationPct", r.getCpuUtilizationPct());
    m.put("memoryUtilizationPct", r.getMemoryUtilizationPct());
    m.put("dbUtilizationPct", r.getDbUtilizationPct());
    m.put("dbConnUtilizationPct", r.getDbConnUtilizationPct());
    m.put("cacheHitRatioPct", r.getCacheHitRatioPct());
    m.put("queueDepth", r.getQueueDepth());
    m.put("errorRatePct", r.getErrorRatePct());
    m.put("capacityHeadroomPct", r.getCapacityHeadroomPct());
    m.put("maxSustainableRps", r.getMaxSustainableRps());
    m.put("estimatedMonthlyCostINR", r.getEstimatedMonthlyCostInr());
    m.put("internalTelemetryAvailable", r.isInternalTelemetryAvailable());
    m.put("telemetryNotice", r.getTelemetryNotice());
    m.put("timeSeries", parseList(r.getTimeSeriesJson()));
    m.put("costBreakdown", parseMap(r.getCostBreakdownJson()));
    m.put("limitations", parseList(r.getLimitationsJson()));
    return m;
  }

  private Map<String, Object> toAiRecDto(SimulationAiRecommendationEntity a) {
    Map<String, Object> m = new LinkedHashMap<>();
    m.put("id", a.getId());
    m.put("modelProfile", a.getModelProfile());
    m.put("modelId", a.getModelId());
    m.put("validationStatus", a.getValidationStatus());
    m.put("structuredOutput", parseMap(a.getStructuredJson()));
    m.put("latencyMs", a.getLatencyMs());
    m.put("errorMessage", a.getErrorMessage());
    m.put("createdAt", a.getCreatedAt().toString());
    return m;
  }

  private Map<String, Object> toAuthDto(LoadTestAuthorizationEntity a) {
    Map<String, Object> m = new LinkedHashMap<>();
    m.put("authorizationId", a.getId());
    m.put("targetOrigin", a.getTargetOrigin());
    m.put("verificationMethod", a.getVerificationMethod());
    m.put("verificationToken", a.getVerificationToken());
    m.put("status", a.getStatus());
    m.put("maxVusAllowed", a.getMaxVusAllowed());
    m.put("maxRpsAllowed", a.getMaxRpsAllowed());
    m.put("maxDurationSec", a.getMaxDurationSec());
    m.put("expiresAt", a.getExpiresAt().toString());
    m.put(
        "instructions",
        "VERIFIED".equals(a.getStatus())
            ? "Target origin verified and ready for governed Grafana k6 execution."
            : ("DNS_TXT".equals(a.getVerificationMethod())
                ? "Add DNS TXT record on _meghastra-loadtest.<domain> with value: " + a.getVerificationToken()
                : "Host plain-text file at " + a.getTargetOrigin() + "/.well-known/meghastra-verify.txt containing: " + a.getVerificationToken()));
    return m;
  }

  @Scheduled(fixedDelay = 3_600_000L)
  @Transactional
  public void enforceSimulationDataRetention() {
    Instant cutoff = Instant.now().minus(retentionDays, ChronoUnit.DAYS);
    jobRepo.deleteByCreatedAtBefore(cutoff);
  }

  private void updateJobState(SimulationJobEntity j, String status, String stage, int pct) {
    j.setStatus(status);
    j.setCurrentStage(stage);
    j.setProgressPct(pct);
    jobRepo.save(j);
  }

  private void recordAudit(String jobId, String orgId, String actor, String type, String detail) {
    auditEventRepo.save(
        new SimulationAuditEventEntity(
            "saev-" + UUID.randomUUID().toString().substring(0, 8),
            jobId,
            orgId,
            actor != null ? actor : "anonymous",
            type,
            truncate(detail, 780)));
  }

  private void emitSse(String jobId, String eventName, Object data) {
    CopyOnWriteArrayList<SseEmitter> list = jobEmitters.get(jobId);
    if (list == null) return;
    for (SseEmitter em : list) {
      try {
        em.send(SseEmitter.event().name(eventName).data(data));
      } catch (Exception e) {
        list.remove(em);
      }
    }
  }

  private void completeAllEmitters(String jobId) {
    CopyOnWriteArrayList<SseEmitter> list = jobEmitters.remove(jobId);
    if (list == null) return;
    for (SseEmitter em : list) {
      try {
        em.complete();
      } catch (Exception ignored) {
      }
    }
  }

  private void removeEmitter(String jobId, SseEmitter em) {
    CopyOnWriteArrayList<SseEmitter> list = jobEmitters.get(jobId);
    if (list != null) list.remove(em);
  }

  private static String buildOriginString(URI u) {
    String p =
        (u.getPort() == -1
                || ("http".equalsIgnoreCase(u.getScheme()) && u.getPort() == 80)
                || ("https".equalsIgnoreCase(u.getScheme()) && u.getPort() == 443))
            ? ""
            : ":" + u.getPort();
    return u.getScheme().toLowerCase(Locale.ROOT) + "://" + u.getHost().toLowerCase(Locale.ROOT) + p;
  }

  @SuppressWarnings("unchecked")
  private static Map<String, Object> metricMap(Map<String, Object> metrics, String key) {
    Object raw = metrics.get(key);
    if (!(raw instanceof Map<?, ?> m)) return Map.of();
    if (m.get("values") instanceof Map<?, ?> vals) return (Map<String, Object>) vals;
    return (Map<String, Object>) m;
  }

  private static double percentile(List<Double> sorted, double q) {
    if (sorted.isEmpty()) return 0.0;
    int idx = Math.min(sorted.size() - 1, Math.max(0, (int) Math.ceil(q * sorted.size()) - 1));
    return sorted.get(idx);
  }

  private void cleanupTempDirQuietly(Path dir) {
    try (var walk = Files.walk(dir)) {
      walk.sorted(Comparator.reverseOrder()).map(Path::toFile).forEach(File::delete);
    } catch (Exception ignored) {
    }
  }

  private String writeJson(Object v) {
    try {
      return objectMapper.writeValueAsString(v);
    } catch (Exception e) {
      return "{}";
    }
  }

  private Map<String, Object> parseMap(String j) {
    if (j == null || j.isBlank()) return new LinkedHashMap<>();
    try {
      return objectMapper.readValue(j, new TypeReference<LinkedHashMap<String, Object>>() {});
    } catch (Exception e) {
      return new LinkedHashMap<>();
    }
  }

  private List<Object> parseList(String j) {
    if (j == null || j.isBlank()) return List.of();
    try {
      return objectMapper.readValue(j, new TypeReference<List<Object>>() {});
    } catch (Exception e) {
      return List.of();
    }
  }

  private static String strOr(Object v, String fb) {
    return v == null || String.valueOf(v).isBlank() ? fb : String.valueOf(v).trim();
  }

  private static String truncate(String s, int max) {
    if (s == null) return null;
    return s.length() <= max ? s : s.substring(0, max);
  }

  private static int toInt(Object v, int fb) {
    if (v instanceof Number n) return n.intValue();
    if (v != null) {
      try {
        return Integer.parseInt(String.valueOf(v).trim());
      } catch (Exception ignored) {
      }
    }
    return fb;
  }

  private static double toDouble(Object v, double fb) {
    if (v instanceof Number n) return n.doubleValue();
    if (v != null) {
      try {
        return Double.parseDouble(String.valueOf(v).trim());
      } catch (Exception ignored) {
      }
    }
    return fb;
  }

  private static double round1(double v) {
    return Math.round(v * 10.0) / 10.0;
  }

  private static double round2(double v) {
    return Math.round(v * 100.0) / 100.0;
  }

  private static String resolveK6BinaryPath(String configured) {
    if (configured != null && !configured.isBlank() && new File(configured.trim()).exists()) {
      return configured.trim();
    }
    String home = System.getProperty("user.home", "");
    List<Path> candidates =
        new ArrayList<>(
            List.of(
                Path.of(home, ".meghastra-models", "tools", "k6", "k6.exe"),
                Path.of(home, ".meghastra-models", "tools", "k6", "k6"),
                Path.of("/usr/local/bin/k6"),
                Path.of("/usr/bin/k6"),
                Path.of("/bin/k6")));
    String sysPath = System.getenv("PATH");
    if (sysPath != null) {
      for (String dir : sysPath.split(File.pathSeparator)) {
        if (dir == null || dir.isBlank()) continue;
        candidates.add(Path.of(dir.trim(), "k6.exe"));
        candidates.add(Path.of(dir.trim(), "k6"));
      }
    }
    for (Path p : candidates) {
      if (Files.isRegularFile(p)) {
        return p.toAbsolutePath().toString();
      }
    }
    return configured != null && !configured.isBlank() ? configured.trim() : "k6";
  }

  private static String resolveWorkerBaseDir(String configured) {
    if (configured != null && !configured.isBlank()) {
      return configured.trim();
    }
    return Path.of(System.getProperty("java.io.tmpdir", "."), "meghastra-sim-workers")
        .toAbsolutePath()
        .toString();
  }
}
