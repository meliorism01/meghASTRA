package io.meghastra.service;

import io.meghastra.domain.AuditLogRecordEntity;
import io.meghastra.domain.DepartmentEntity;
import io.meghastra.domain.OrganizationEntity;
import io.meghastra.domain.PlatformRole;
import io.meghastra.domain.ProjectEntity;
import io.meghastra.domain.ScenarioEntity;
import io.meghastra.domain.UserAccountEntity;
import io.meghastra.domain.WorkspaceRecordEntity;
import io.meghastra.repository.AuditLogRepository;
import io.meghastra.repository.DepartmentRepository;
import io.meghastra.repository.OrganizationRepository;
import io.meghastra.repository.ProjectRepository;
import io.meghastra.repository.ScenarioRepository;
import io.meghastra.repository.UserAccountRepository;
import io.meghastra.repository.WorkspaceRepository;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Idempotently seeds the fictional ABES Demonstration Organization across ALL V1 + V2 tables:
 * Organizations, ERP Departments, 7-role demo accounts, Workspaces, Projects, Canonical IRM
 * Workloads/Architectures/Resources, Pricing Catalog, Recommendations, Budgets, Optimization History,
 * Cloud Accounts, Policies, Approvals, Demo Telemetry, Alert Rules, Incidents, CI/CD Pipelines,
 * AI Model Deployments, Scenarios, and Audit Logs.
 * Explicitly marked `is_demo = true` (fictional records only; not an official ABES system).
 */
@Component
public class AbesDemoDataInitializer implements CommandLineRunner {
  public static final String DEMO_ORG_ID = "org-abes-fictional-demo";
  public static final String DEMO_WS_ERP_ID = "ws-abes-erp-prod";
  public static final String DEMO_WS_LAB_ID = "ws-abes-ai-sandbox";
  public static final String DEMO_PROJ_ERP_ID = "proj-campus-erp";
  public static final String DEMO_PROJ_AI_ID = "proj-abes-ai-lab";

  private final OrganizationRepository orgRepo;
  private final DepartmentRepository deptRepo;
  private final WorkspaceRepository wsRepo;
  private final ProjectRepository projectRepo;
  private final UserAccountRepository userRepo;
  private final ScenarioRepository scenarioRepo;
  private final AuditLogRepository auditRepo;
  private final PasswordEncoder passwordEncoder;
  private final CanonicalIrmService irmService;
  private final TenantOperationalSeedService operationalSeedService;
  private final boolean demoSeedEnabled;

  public AbesDemoDataInitializer(
      OrganizationRepository orgRepo,
      DepartmentRepository deptRepo,
      WorkspaceRepository wsRepo,
      ProjectRepository projectRepo,
      UserAccountRepository userRepo,
      ScenarioRepository scenarioRepo,
      AuditLogRepository auditRepo,
      PasswordEncoder passwordEncoder,
      CanonicalIrmService irmService,
      TenantOperationalSeedService operationalSeedService,
      @Value("${meghastra.demo.seed-enabled:true}") boolean demoSeedEnabled) {
    this.orgRepo = orgRepo;
    this.deptRepo = deptRepo;
    this.wsRepo = wsRepo;
    this.projectRepo = projectRepo;
    this.userRepo = userRepo;
    this.scenarioRepo = scenarioRepo;
    this.auditRepo = auditRepo;
    this.passwordEncoder = passwordEncoder;
    this.irmService = irmService;
    this.operationalSeedService = operationalSeedService;
    this.demoSeedEnabled = demoSeedEnabled;
  }

  @Override
  @Transactional
  public void run(String... args) {
    if (!demoSeedEnabled) {
      return;
    }
    if (!orgRepo.existsById(DEMO_ORG_ID)) {
      OrganizationEntity org =
          new OrganizationEntity(
              DEMO_ORG_ID,
              "ABES Fictional Campus & Enterprise Cloud (Demo Environment)",
              "abes-fictional-cloud-demo",
              "Enterprise Demo",
              true);
      orgRepo.save(org);

      wsRepo.saveAll(
          List.of(
              new WorkspaceRecordEntity(
                  DEMO_WS_ERP_ID,
                  DEMO_ORG_ID,
                  "ABES Academic & ERP Production",
                  "abes-erp-prod",
                  "Simulation",
                  "Strict Org + RLS Tenant Boundary"),
              new WorkspaceRecordEntity(
                  DEMO_WS_LAB_ID,
                  DEMO_ORG_ID,
                  "ABES Research & AI Workload Lab",
                  "abes-ai-lab",
                  "Simulation",
                  "Strict Org + RLS Tenant Boundary")));

      deptRepo.saveAll(
          List.of(
              new DepartmentEntity(
                  "dept-abes-erp",
                  DEMO_ORG_ID,
                  "Academic ERP & Examination Cell",
                  "ACA-ERP",
                  "Dr. R. Sharma (Fictional)",
                  45_000L,
                  20_560L,
                  3),
              new DepartmentEntity(
                  "dept-abes-csai",
                  DEMO_ORG_ID,
                  "Computer Science & AI Compute Cluster",
                  "CSE-AI",
                  "Prof. A. Verma (Fictional)",
                  85_000L,
                  52_400L,
                  4),
              new DepartmentEntity(
                  "dept-abes-adm",
                  DEMO_ORG_ID,
                  "Admissions & Student Lifecycle Portal",
                  "ADM-PRT",
                  "N. Gupta (Fictional)",
                  30_000L,
                  14_512L,
                  2),
              new DepartmentEntity(
                  "dept-abes-lib",
                  DEMO_ORG_ID,
                  "Digital Library & Media CDN",
                  "DIG-LIB",
                  "K. Nair (Fictional)",
                  22_000L,
                  11_200L,
                  2),
              new DepartmentEntity(
                  "dept-abes-fin",
                  DEMO_ORG_ID,
                  "Finance, Payroll & FinOps Governance",
                  "FIN-GOV",
                  "S. Kulkarni (Fictional)",
                  28_000L,
                  9_800L,
                  1)));

      String demoHash = passwordEncoder.encode("Demo@Meghastra2026!");
      userRepo.saveAll(
          List.of(
              new UserAccountEntity(
                  "usr-abes-super",
                  "superadmin@abes-demo.meghastra.local",
                  "Aarav Khanna (Super Admin Demo)",
                  demoHash,
                  PlatformRole.SUPER_ADMIN,
                  DEMO_ORG_ID,
                  DEMO_WS_ERP_ID,
                  "Platform Governance"),
              new UserAccountEntity(
                  "usr-abes-owner",
                  "owner@abes-demo.meghastra.local",
                  "Manik Mehra (Org Owner Demo)",
                  demoHash,
                  PlatformRole.ORG_OWNER,
                  DEMO_ORG_ID,
                  DEMO_WS_ERP_ID,
                  "Academic ERP & Examination Cell"),
              new UserAccountEntity(
                  "usr-abes-admin",
                  "admin@abes-demo.meghastra.local",
                  "Priya Deshmukh (Org Admin Demo)",
                  demoHash,
                  PlatformRole.ORG_ADMIN,
                  DEMO_ORG_ID,
                  DEMO_WS_ERP_ID,
                  "Admissions & Student Lifecycle Portal"),
              new UserAccountEntity(
                  "usr-abes-arch",
                  "architect@abes-demo.meghastra.local",
                  "Rohan Iyer (Cloud Architect Demo)",
                  demoHash,
                  PlatformRole.CLOUD_ARCHITECT,
                  DEMO_ORG_ID,
                  DEMO_WS_ERP_ID,
                  "Computer Science & AI Compute Cluster"),
              new UserAccountEntity(
                  "usr-abes-dev",
                  "developer@abes-demo.meghastra.local",
                  "Dev Patel (Developer Demo)",
                  demoHash,
                  PlatformRole.DEVELOPER,
                  DEMO_ORG_ID,
                  DEMO_WS_LAB_ID,
                  "Computer Science & AI Compute Cluster"),
              new UserAccountEntity(
                  "usr-abes-finops",
                  "finops@abes-demo.meghastra.local",
                  "Sneha Kulkarni (Finance Manager Demo)",
                  demoHash,
                  PlatformRole.FINANCE_MANAGER,
                  DEMO_ORG_ID,
                  DEMO_WS_ERP_ID,
                  "Finance, Payroll & FinOps Governance"),
              new UserAccountEntity(
                  "usr-abes-viewer",
                  "viewer@abes-demo.meghastra.local",
                  "Ananya Rao (Read-Only Viewer Demo)",
                  demoHash,
                  PlatformRole.VIEWER,
                  DEMO_ORG_ID,
                  DEMO_WS_ERP_ID,
                  "Digital Library & Media CDN")));

      ScenarioEntity erpBaseline = new ScenarioEntity();
      erpBaseline.setId("scn-abes-erp-baseline");
      erpBaseline.setName("ABES CampusOne ERP — Semester Exam Surge Baseline (Demo)");
      erpBaseline.setDescription(
          "Fictional demonstration scenario modeling 6,500 students, 420 peak RPS, and 1-hour VM boot delay.");
      erpBaseline.setOwnerUserId("usr-abes-arch");
      erpBaseline.setOrganizationId(DEMO_ORG_ID);
      erpBaseline.setWorkspaceId(DEMO_WS_ERP_ID);
      erpBaseline.setVisibility("ORG");
      erpBaseline.setRecommendedModel("PaaS");
      erpBaseline.setDeploymentModel("Community Cloud");
      erpBaseline.setEstimatedMonthlyInr(20_560L);
      erpBaseline.setWorkloadJson(
          "{\"appName\":\"ABES CampusOne ERP (Demo)\",\"expectedUsers\":6500,\"concurrentUsers\":950,\"peakRps\":420,\"storageGB\":800,\"monthlyDataTransferGB\":1200}");
      scenarioRepo.save(erpBaseline);

      auditRepo.saveAll(
          List.of(
              new AuditLogRecordEntity(
                  "aud-demo-1",
                  DEMO_ORG_ID,
                  DEMO_WS_ERP_ID,
                  "architect@abes-demo.meghastra.local",
                  PlatformRole.CLOUD_ARCHITECT.name(),
                  "Architecture",
                  "Synthesized Community Cloud PaaS topology for ABES Fictional ERP",
                  DEMO_PROJ_ERP_ID,
                  "Success"),
              new AuditLogRecordEntity(
                  "aud-demo-2",
                  DEMO_ORG_ID,
                  DEMO_WS_ERP_ID,
                  "finops@abes-demo.meghastra.local",
                  PlatformRole.FINANCE_MANAGER.name(),
                  "FinOps",
                  "Configured ₹45,000/mo department budget cap with 80% warning alert",
                  "dept-abes-erp",
                  "Success"),
              new AuditLogRecordEntity(
                  "aud-demo-3",
                  DEMO_ORG_ID,
                  DEMO_WS_ERP_ID,
                  "owner@abes-demo.meghastra.local",
                  PlatformRole.ORG_OWNER.name(),
                  "Orchestration",
                  "Queued 07:00 IST +1 node pre-warm rule to eliminate 1-hour boot-lag SLA breach",
                  "asg-app-compute-01",
                  "Pending Approval")));
    }

    // Idempotently seed V2 Projects, Canonical IRM, FinOps, Monitoring, DevOps & AI records
    if (!projectRepo.existsById(DEMO_PROJ_ERP_ID)) {
      ProjectEntity erpProj =
          projectRepo.save(
              new ProjectEntity(
                  DEMO_PROJ_ERP_ID,
                  DEMO_ORG_ID,
                  DEMO_WS_ERP_ID,
                  "ABES CampusOne ERP (Fictional Demo)",
                  "abes-campus-erp",
                  "Simulation",
                  "ap-south-1 (Mumbai)",
                  45_000L,
                  20_560L,
                  11,
                  "Fictional demonstration ERP workload modeling 6,500 students, attendance, and exam portals."));
      ProjectEntity aiProj =
          projectRepo.save(
              new ProjectEntity(
                  DEMO_PROJ_AI_ID,
                  DEMO_ORG_ID,
                  DEMO_WS_LAB_ID,
                  "ABES AI Research Inference Gateway (Demo)",
                  "abes-ai-inference",
                  "Simulation",
                  "ap-south-1 (Mumbai)",
                  85_000L,
                  32_400L,
                  11,
                  "Fictional demonstration AI/RAG inference cluster for academic research workloads."));
      irmService.ensureProjectIrm(erpProj, "architect@abes-demo.meghastra.local");
      irmService.ensureProjectIrm(aiProj, "developer@abes-demo.meghastra.local");
      operationalSeedService.ensureOperationalState(
          DEMO_ORG_ID, DEMO_WS_ERP_ID, erpProj, "owner@abes-demo.meghastra.local", true);
    }
  }
}
