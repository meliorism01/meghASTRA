package io.meghastra.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import io.meghastra.domain.AiModelDeploymentEntity;
import io.meghastra.domain.AlertRuleEntity;
import io.meghastra.domain.ApprovalEntity;
import io.meghastra.domain.BudgetEntity;
import io.meghastra.domain.CicdPipelineEntity;
import io.meghastra.domain.IncidentEntity;
import io.meghastra.domain.MonitoringMetricEntity;
import io.meghastra.domain.OptimizationHistoryEntity;
import io.meghastra.domain.ProjectEntity;
import io.meghastra.domain.RecommendationEntity;
import io.meghastra.repository.AiModelDeploymentRepository;
import io.meghastra.repository.AlertRuleRepository;
import io.meghastra.repository.ApprovalRepository;
import io.meghastra.repository.BudgetRepository;
import io.meghastra.repository.CicdPipelineRepository;
import io.meghastra.repository.IncidentRepository;
import io.meghastra.repository.MonitoringMetricRepository;
import io.meghastra.repository.OptimizationHistoryRepository;
import io.meghastra.repository.RecommendationRepository;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Idempotently populates persistent SQL baseline records for any organization/project
 * (both the ABES Fictional Demonstration Organization and newly registered enterprise tenants),
 * explicitly tagging simulated/demo telemetry provenance.
 */
@Service
public class TenantOperationalSeedService {
  private final RecommendationRepository recRepo;
  private final BudgetRepository budgetRepo;
  private final OptimizationHistoryRepository optHistoryRepo;
  private final ApprovalRepository approvalRepo;
  private final MonitoringMetricRepository metricRepo;
  private final AlertRuleRepository alertRuleRepo;
  private final IncidentRepository incidentRepo;
  private final CicdPipelineRepository pipelineRepo;
  private final AiModelDeploymentRepository aiModelRepo;
  private final CloudProviderService cloudProviderService;
  private final DeterministicCloudEngineService engineService;
  private final CanonicalIrmService irmService;
  private final ObjectMapper objectMapper;

  public TenantOperationalSeedService(
      RecommendationRepository recRepo,
      BudgetRepository budgetRepo,
      OptimizationHistoryRepository optHistoryRepo,
      ApprovalRepository approvalRepo,
      MonitoringMetricRepository metricRepo,
      AlertRuleRepository alertRuleRepo,
      IncidentRepository incidentRepo,
      CicdPipelineRepository pipelineRepo,
      AiModelDeploymentRepository aiModelRepo,
      CloudProviderService cloudProviderService,
      DeterministicCloudEngineService engineService,
      CanonicalIrmService irmService,
      ObjectMapper objectMapper) {
    this.recRepo = recRepo;
    this.budgetRepo = budgetRepo;
    this.optHistoryRepo = optHistoryRepo;
    this.approvalRepo = approvalRepo;
    this.metricRepo = metricRepo;
    this.alertRuleRepo = alertRuleRepo;
    this.incidentRepo = incidentRepo;
    this.pipelineRepo = pipelineRepo;
    this.aiModelRepo = aiModelRepo;
    this.cloudProviderService = cloudProviderService;
    this.engineService = engineService;
    this.irmService = irmService;
    this.objectMapper = objectMapper;
  }

  @Transactional
  public void ensureOperationalState(
      String orgId, String wsId, ProjectEntity primaryProject, String ownerEmail, boolean isDemo) {
    engineService.ensureAndListPricingCatalog();
    cloudProviderService.ensureAndListAccounts(orgId);
    irmService.ensureProjectIrm(primaryProject, ownerEmail);

    String sfx = orgId.replaceAll("[^a-zA-Z0-9]", "");
    sfx = sfx.substring(Math.max(0, sfx.length() - 6));
    String pid = primaryProject.getId();

    if (recRepo.findByOrganizationIdOrderByCreatedAtDesc(orgId).isEmpty()) {
      RecommendationEntity r1 = new RecommendationEntity();
      r1.setId("rec-prewarm-" + sfx);
      r1.setOrganizationId(orgId);
      r1.setWorkspaceId(wsId);
      r1.setProjectId(pid);
      r1.setCategory("Traffic Spike Risk");
      r1.setTitle("Pre-warm +1 compute replica at 07:00 IST before morning surge");
      r1.setDetected("24-hour diurnal RPS ramps +218% between 07:00 and 09:00 while VM cold-boot delay is 1 hour.");
      r1.setWhyItMatters("Reactive scaling requests instances at 08:00 that only come online at 09:00, risking SLA breach.");
      r1.setExpectedImpact("Eliminates cold-start SLA breach window during peak morning student/user logins.");
      r1.setRecommendedAction("Enable scheduled pre-warm rule (+1 Medium replica at 07:00) in Autoscaling Policy.");
      r1.setEstimatedSavingsInr(0L);
      r1.setPerformanceImprovement("-42% p95 tail latency during 08:00–09:00 ramp");
      r1.setConfidencePct(95);
      r1.setRiskLevel("Low");
      r1.setApprovalRequired(true);
      r1.setStatus("open");
      r1.setCurrentCostInr(20_560L);
      r1.setOptimizedCostInr(20_800L);

      RecommendationEntity r2 = new RecommendationEntity();
      r2.setId("rec-reserved-" + sfx);
      r2.setOrganizationId(orgId);
      r2.setWorkspaceId(wsId);
      r2.setProjectId(pid);
      r2.setCategory("Overprovisioning");
      r2.setTitle("Convert steady baseline compute nodes to 1-Year Reserved (40% Discount)");
      r2.setDetected("Minimum 2 compute instances run 24x7 (720 hrs/mo) at On-Demand hourly billing.");
      r2.setWhyItMatters("ABES rate card grants an immediate 40% discount on Reserved IaaS compute commitments.");
      r2.setExpectedImpact("Reduces baseline monthly compute spend by ₹4,608/mo with zero capacity reduction.");
      r2.setRecommendedAction("Convert 2x baseline Medium compute nodes from On-Demand to Reserved pricing.");
      r2.setEstimatedSavingsInr(4_608L);
      r2.setPerformanceImprovement("Identical throughput capacity (560 RPS baseline)");
      r2.setConfidencePct(97);
      r2.setRiskLevel("Low");
      r2.setApprovalRequired(true);
      r2.setStatus("open");
      r2.setCurrentCostInr(11_520L);
      r2.setOptimizedCostInr(6_912L);

      RecommendationEntity r3 = new RecommendationEntity();
      r3.setId("rec-cdn-egress-" + sfx);
      r3.setOrganizationId(orgId);
      r3.setWorkspaceId(wsId);
      r3.setProjectId(pid);
      r3.setCategory("Underutilized Resource");
      r3.setTitle("Enable immutable Cache-Control headers on S3 static assets via Edge CDN");
      r3.setDetected("41% of monthly data transfer (₹5/GB) originates from repeated static PDF and bundle fetches.");
      r3.setWhyItMatters("Unoptimized origin egress inflates monthly bandwidth charges unnecessarily.");
      r3.setExpectedImpact("Cuts origin egress volume by ~38%, saving ₹2,280/month.");
      r3.setRecommendedAction("Apply 30-day Cache-Control max-age policy on CDN distribution.");
      r3.setEstimatedSavingsInr(2_280L);
      r3.setPerformanceImprovement("-55ms static asset TTFB");
      r3.setConfidencePct(91);
      r3.setRiskLevel("Low");
      r3.setApprovalRequired(false);
      r3.setStatus("open");
      r3.setCurrentCostInr(6_000L);
      r3.setOptimizedCostInr(3_720L);

      recRepo.saveAll(List.of(r1, r2, r3));
    }

    if (budgetRepo.findByOrganizationIdOrderByUpdatedAtDesc(orgId).isEmpty()) {
      BudgetEntity b = new BudgetEntity();
      b.setId("bdg-main-" + sfx);
      b.setOrganizationId(orgId);
      b.setWorkspaceId(wsId);
      b.setProjectId(pid);
      b.setName(primaryProject.getName() + " — Monthly Cloud Budget");
      b.setMonthlyLimitInr(primaryProject.getMonthlyBudgetInr());
      b.setCurrentSpendInr(primaryProject.getMonthlySpendInr() > 0 ? primaryProject.getMonthlySpendInr() : 20_560L);
      b.setProjectedSpendInr(Math.round((primaryProject.getMonthlySpendInr() > 0 ? primaryProject.getMonthlySpendInr() : 20_560L) * 1.06));
      b.setWarningThresholdPct(80);
      b.setCriticalThresholdPct(95);
      b.setAlertEmail(ownerEmail);
      b.setSlackWebhookConfigured(isDemo);
      budgetRepo.save(b);
    }

    if (optHistoryRepo.findByOrganizationIdOrderByCreatedAtDesc(orgId).isEmpty()) {
      optHistoryRepo.saveAll(
          List.of(
              new OptimizationHistoryEntity(
                  "opt-hist-1-" + sfx,
                  orgId,
                  pid,
                  "2026-11-15",
                  "Right-sized staging PostgreSQL instance & pruned orphaned snapshots",
                  "pg-staging-replica",
                  3_200L,
                  3_410L,
                  "Verified Target Met"),
              new OptimizationHistoryEntity(
                  "opt-hist-2-" + sfx,
                  orgId,
                  pid,
                  "2026-12-02",
                  "Enabled off-peak autoscaling scale-in between 22:00 and 06:00",
                  "asg-app-compute-01",
                  5_760L,
                  5_520L,
                  "Verified Target Met")));
    }

    if (approvalRepo.findByOrganizationIdOrderByCreatedAtDesc(orgId).isEmpty()) {
      ApprovalEntity apr = new ApprovalEntity();
      apr.setId("apr-seed-" + sfx);
      apr.setOrganizationId(orgId);
      apr.setWorkspaceId(wsId);
      apr.setProjectId(pid);
      apr.setTitle("Enable 07:00 IST Predictive Pre-Warm (+1 Medium Node) & Reserved Baseline");
      apr.setProposedAction("Update ASG min_capacity schedule at 06:55 UTC+5:30 and bind 2x Reserved IaaS slots.");
      apr.setReason("Eliminates 1-hour VM cold-boot SLA breach window while reducing monthly compute TCO.");
      apr.setAffectedResourcesJson(writeJson(List.of("asg-app-compute-01", "alb-ingress-01")));
      apr.setEstimatedCostImpactInr(-4_368L);
      apr.setPerformanceImpact("Zero underprovisioned RPS hours during 08:00–10:00 peak surge");
      apr.setRiskLevel("Medium");
      apr.setRollbackStrategy("Revert ASG scheduled action to baseline v1.0.0 snapshot");
      apr.setRequester(ownerEmail);
      apr.setStage("Request Approval");
      apr.setStatus("pending");
      apr.setTerraformPlanHcl(irmService.generateOpenTofuHcl(pid, orgId));
      apr.setSimulatedExecution(true);
      approvalRepo.save(apr);
    }

    if (metricRepo.findTop48ByOrganizationIdOrderByRecordedAtAsc(orgId).isEmpty()) {
      int[] rpsSample = {42, 30, 26, 52, 145, 290, 415, 395, 360, 385, 310, 190};
      String[] labels = {"00:00", "02:00", "04:00", "06:00", "07:30", "08:30", "09:30", "11:30", "13:30", "15:30", "18:30", "21:30"};
      List<MonitoringMetricEntity> pts = new ArrayList<>();
      for (int i = 0; i < rpsSample.length; i++) {
        int rps = rpsSample[i];
        int cpu = Math.min(92, 18 + (int) Math.round(rps * 0.15));
        int mem = Math.min(88, 34 + (int) Math.round(rps * 0.10));
        pts.add(
            new MonitoringMetricEntity(
                "met-" + sfx + "-" + i,
                orgId,
                pid,
                labels[i],
                cpu,
                mem,
                220 + rps * 2,
                45 + (int) Math.round(rps * 0.55),
                rps,
                rps > 390 ? 0.42 : 0.08,
                rps > 390 ? 154 : 68 + (rps / 8),
                isDemo ? "DEMO_SEEDED" : "SIMULATED"));
      }
      metricRepo.saveAll(pts);
    }

    if (alertRuleRepo.findByOrganizationIdOrderByCreatedAtDesc(orgId).isEmpty()) {
      alertRuleRepo.saveAll(
          List.of(
              new AlertRuleEntity("alr-cpu-" + sfx, orgId, pid, "Compute Cluster CPU > 85%", "cpu_pct", 85.0, "SEV-2"),
              new AlertRuleEntity("alr-lat-" + sfx, orgId, pid, "API p95 Latency > 180ms", "p95_latency_ms", 180.0, "SEV-2"),
              new AlertRuleEntity("alr-err-" + sfx, orgId, pid, "HTTP 5xx Error Rate > 1.0%", "error_rate_pct", 1.0, "SEV-1")));
    }

    if (incidentRepo.findByOrganizationIdOrderByUpdatedAtDesc(orgId).isEmpty()) {
      IncidentEntity inc = new IncidentEntity();
      inc.setId("inc-bootlag-" + sfx);
      inc.setOrganizationId(orgId);
      inc.setProjectId(pid);
      inc.setTitle("Transient p95 Latency Elevation During 08:30 Morning Traffic Surge");
      inc.setSeverity("SEV-2");
      inc.setStatus("Mitigated");
      inc.setAssignee("Cloud SRE On-Call");
      inc.setStartedAt("2026-12-19T03:00:00Z");
      inc.setAffectedServicesJson(writeJson(List.of("asg-app-compute-01", "alb-ingress-01")));
      inc.setRootCauseHypothesis("1-hour VM provisioning delay caused temporary 88% CPU saturation before replica #3 passed health checks.");
      inc.setRecommendedActionsJson(
          writeJson(
              List.of(
                  "Approve queued 07:00 IST predictive pre-warm policy in Approval Center.",
                  "Keep Redis session cache TTL at 900s during peak login window.")));
      inc.setRelatedDeployment("v1.0.0");
      inc.setTimelineJson(
          writeJson(
              List.of(
                  Map.of("time", "08:32 IST", "message", "Alert alr-lat triggered: p95 latency crossed 180ms."),
                  Map.of("time", "08:45 IST", "message", "Pending ASG replica completed boot and joined ALB target group."),
                  Map.of("time", "08:50 IST", "message", "p95 latency stabilized at 92ms; marked Mitigated."))));
      incidentRepo.save(inc);
    }

    if (pipelineRepo.findByOrganizationIdOrderByUpdatedAtDesc(orgId).isEmpty()) {
      CicdPipelineEntity p1 = new CicdPipelineEntity();
      p1.setId("pip-core-" + sfx);
      p1.setOrganizationId(orgId);
      p1.setProjectId(pid);
      p1.setProvider("GitHub Actions");
      p1.setName("meghastra-core-service-ci");
      p1.setRepository("org/" + primaryProject.getSlug());
      p1.setBranch("main");
      p1.setBuildStatus("passing");
      p1.setDeploymentStatus("deployed");
      p1.setDurationSec(184);
      p1.setLastExecution("14m ago");
      p1.setWebhookSecretRef("env://MEGHASTRA_WEBHOOK_SECRET");

      CicdPipelineEntity p2 = new CicdPipelineEntity();
      p2.setId("pip-iac-" + sfx);
      p2.setOrganizationId(orgId);
      p2.setProjectId(pid);
      p2.setProvider("GitLab CI/CD");
      p2.setName("opentofu-irm-drift-validation");
      p2.setRepository("org/infra-irm-blueprints");
      p2.setBranch("feat/redis-tls-hardening");
      p2.setBuildStatus("failed");
      p2.setDeploymentStatus("blocked");
      p2.setDurationSec(96);
      p2.setLastExecution("42m ago");
      p2.setFailedStage("policy-compliance-gate");
      p2.setErrorSnippet("Error: POL-TLS-ENCRYPTION violation on resource meghastra_irm_cache.redis_cluster_01: transit_encryption_enabled = false");
      p2.setRootCauseHypothesis("Feature branch disabled Redis TLS in-transit flag, triggering mandatory OpenTofu policy guardrail.");
      p2.setSuggestedFix("Set transit_encryption_enabled = true and minimum_tls_version = 'TLSv1.3' in module variables.");
      p2.setConfigWarning("Deployment automatically blocked prior to production apply.");
      p2.setAiConfidencePct(96);
      p2.setWebhookSecretRef("env://MEGHASTRA_WEBHOOK_SECRET");

      pipelineRepo.saveAll(List.of(p1, p2));
    }

    if (aiModelRepo.findByOrganizationIdOrderByUpdatedAtDesc(orgId).isEmpty()) {
      AiModelDeploymentEntity m1 = new AiModelDeploymentEntity();
      m1.setId("aim-rag-" + sfx);
      m1.setOrganizationId(orgId);
      m1.setProjectId(pid);
      m1.setModelName("meghastra-finops-advisor-7b-quant");
      m1.setVersion("v2.4.1");
      m1.setPreviousVersion("v2.3.9");
      m1.setEnvironment("production");
      m1.setAccelerator("NVIDIA L4 (24 GB VRAM — Telemetry Endpoint)");
      m1.setGpuUtilPct(62);
      m1.setCpuUtilPct(44);
      m1.setMemoryUsageGb(16.4);
      m1.setMemoryTotalGb(24.0);
      m1.setP95LatencyMs(142);
      m1.setPrevLatencyMs(158);
      m1.setThroughputRps(38.5);
      m1.setFailedInferencePct(0.08);
      m1.setAvailabilityPct(99.97);
      m1.setRollbackRecommended(false);

      AiModelDeploymentEntity m2 = new AiModelDeploymentEntity();
      m2.setId("aim-anom-" + sfx);
      m2.setOrganizationId(orgId);
      m2.setProjectId(pid);
      m2.setModelName("log-anomaly-classifier-canary");
      m2.setVersion("v1.9.0-rc2");
      m2.setPreviousVersion("v1.8.4");
      m2.setEnvironment("canary");
      m2.setAccelerator("NVIDIA T4 (16 GB VRAM — Telemetry Endpoint)");
      m2.setGpuUtilPct(91);
      m2.setCpuUtilPct(78);
      m2.setMemoryUsageGb(15.2);
      m2.setMemoryTotalGb(16.0);
      m2.setP95LatencyMs(340);
      m2.setPrevLatencyMs(145);
      m2.setThroughputRps(14.2);
      m2.setFailedInferencePct(2.35);
      m2.setAvailabilityPct(99.10);
      m2.setRollbackRecommended(true);
      m2.setRollbackReason("Unbounded batch context window in v1.9.0-rc2 caused 95% VRAM pressure and +134% p95 latency regression vs v1.8.4.");

      aiModelRepo.saveAll(List.of(m1, m2));
    }
  }

  private String writeJson(Object v) {
    try {
      return objectMapper.writeValueAsString(v);
    } catch (Exception e) {
      return "[]";
    }
  }
}
