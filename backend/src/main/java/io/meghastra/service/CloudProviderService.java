package io.meghastra.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.meghastra.domain.CloudAccountEntity;
import io.meghastra.repository.CloudAccountRepository;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Provider Abstraction Layer (AWS prioritized first, extensible to Azure, GCP, Supabase, CI/CD, IaC).
 * Never exposes cloud secrets and never fabricates live connections when external credentials are absent.
 */
@Service
public class CloudProviderService {

  public interface CloudProviderAdapter {
    String providerKey();
    String displayName();
    String category();
    List<String> requiredEnvVars();
    List<String> capabilities();
    String endpointHint();

    default boolean hasExternalCredentials() {
      return requiredEnvVars().stream()
          .allMatch(k -> {
            String val = System.getenv(k);
            return val != null && !val.isBlank();
          });
    }
  }

  private final List<CloudProviderAdapter> adapters =
      List.of(
          adapter(
              "aws",
              "Amazon Web Services (AWS)",
              "Cloud Provider",
              List.of("AWS_ACCESS_KEY_ID", "AWS_SECRET_ACCESS_KEY"),
              List.of("EC2 / ASG Discovery", "RDS Multi-AZ", "ALB Ingress", "CloudWatch Metrics", "Cost Explorer"),
              "sts.ap-south-1.amazonaws.com (IAM Role / STS)"),
          adapter(
              "azure",
              "Microsoft Azure",
              "Cloud Provider",
              List.of("AZURE_CLIENT_ID", "AZURE_TENANT_ID", "AZURE_CLIENT_SECRET"),
              List.of("VM Scale Sets", "Azure Database for PostgreSQL", "Azure Monitor", "Cost Management"),
              "management.azure.com (Entra Service Principal)"),
          adapter(
              "gcp",
              "Google Cloud Platform",
              "Cloud Provider",
              List.of("GOOGLE_APPLICATION_CREDENTIALS"),
              List.of("Compute Engine MIG", "Cloud SQL", "Cloud Monitoring", "Billing Export"),
              "compute.googleapis.com (Workload Identity)"),
          adapter(
              "supabase",
              "Supabase Managed PostgreSQL",
              "Database & Backend",
              List.of("SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY"),
              List.of("PostgreSQL 16 Storage", "Row-Level Security", "PITR Backups"),
              "db.<project>.supabase.co:5432"),
          adapter(
              "github-actions",
              "GitHub Actions",
              "CI/CD & SCM",
              List.of("GITHUB_TOKEN"),
              List.of("Workflow Webhooks (HMAC-SHA256)", "Build Logs", "Deployment Gateways"),
              "api.github.com / POST /api/v1/devops/webhooks/github"),
          adapter(
              "gitlab-ci",
              "GitLab CI/CD",
              "CI/CD & SCM",
              List.of("GITLAB_TOKEN"),
              List.of("Pipeline Webhooks", "Runner Telemetry", "Container Registry"),
              "gitlab.com/api/v4 / POST /api/v1/devops/webhooks/gitlab"),
          adapter(
              "jenkins",
              "Jenkins Automation Server",
              "CI/CD & SCM",
              List.of("JENKINS_URL", "JENKINS_API_TOKEN"),
              List.of("Declarative Pipeline Status", "Stage Failure Logs"),
              "jenkins.internal / POST /api/v1/devops/webhooks/jenkins"),
          adapter(
              "opentofu",
              "OpenTofu / Terraform IaC Engine",
              "IaC Engine",
              List.of("OPENTOFU_EXECUTION_ENABLED"),
              List.of("HCL Blueprint Generation", "Policy Pre-Check", "Dry-Run Plan Synthesis", "Drift Comparison"),
              "Canonical IRM -> HCL Synthesizer (Built-in Sandbox Ready)"));

  private final CloudAccountRepository cloudAccountRepo;
  private final ObjectMapper objectMapper;

  public CloudProviderService(
      CloudAccountRepository cloudAccountRepo, ObjectMapper objectMapper) {
    this.cloudAccountRepo = cloudAccountRepo;
    this.objectMapper = objectMapper;
  }

  @Transactional
  public List<Map<String, Object>> ensureAndListAccounts(String orgId) {
    List<CloudAccountEntity> existing =
        cloudAccountRepo.findByOrganizationIdOrderByDisplayNameAsc(orgId);
    if (existing.isEmpty()) {
      for (CloudProviderAdapter a : adapters) {
        boolean live = a.hasExternalCredentials();
        String status =
            live
                ? "connected"
                : ("opentofu".equals(a.providerKey()) ? "sandbox-simulated" : "not-connected");
        String perm =
            live
                ? "Verified external credential reference (" + String.join(", ", a.requiredEnvVars()) + ")"
                : ("opentofu".equals(a.providerKey())
                    ? "Deterministic HCL synthesis active; live cloud apply gated by provider credentials"
                    : "Blocked by missing external credentials: set " + String.join(", ", a.requiredEnvVars()));
        CloudAccountEntity entity =
            new CloudAccountEntity(
                "cld-" + a.providerKey() + "-" + orgId.substring(Math.max(0, orgId.length() - 6)),
                orgId,
                a.providerKey(),
                a.displayName(),
                a.category(),
                status,
                "env://" + String.join(",", a.requiredEnvVars()),
                perm,
                writeJson(a.capabilities()),
                a.endpointHint(),
                live || "opentofu".equals(a.providerKey()) ? Instant.now().toString() : null);
        cloudAccountRepo.save(entity);
      }
      existing = cloudAccountRepo.findByOrganizationIdOrderByDisplayNameAsc(orgId);
    }
    return existing.stream().map(this::toIntegrationDto).toList();
  }

  @Transactional
  public Map<String, Object> verifyProviderConnection(String orgId, String accountId) {
    CloudAccountEntity entity =
        cloudAccountRepo
            .findById(accountId)
            .filter(c -> orgId.equals(c.getOrganizationId()))
            .orElseThrow(() -> new IllegalArgumentException("Cloud integration record not found."));

    CloudProviderAdapter matched =
        adapters.stream()
            .filter(a -> a.providerKey().equalsIgnoreCase(entity.getProviderKey()))
            .findFirst()
            .orElse(adapters.get(0));

    boolean live = matched.hasExternalCredentials();
    if (live) {
      entity.setConnectionStatus("connected");
      entity.setPermissionsStatus("Verified live credential reference via environment variables.");
      entity.setLastSyncAt(Instant.now().toString());
    } else if ("opentofu".equalsIgnoreCase(entity.getProviderKey())) {
      entity.setConnectionStatus("sandbox-simulated");
      entity.setPermissionsStatus("HCL Plan Synthesizer operational in sandbox mode.");
      entity.setLastSyncAt(Instant.now().toString());
    } else {
      entity.setConnectionStatus("not-connected");
      entity.setPermissionsStatus(
          "BLOCKED_BY_EXTERNAL_CREDENTIALS — Missing env vars: "
              + String.join(", ", matched.requiredEnvVars()));
    }
    entity.setUpdatedAt(Instant.now());
    cloudAccountRepo.save(entity);

    Map<String, Object> out = toIntegrationDto(entity);
    out.put("liveCredentialsPresent", live);
    out.put("missingEnvironmentVariables", live ? List.of() : matched.requiredEnvVars());
    return out;
  }

  public Map<String, Object> discoverResources(String providerKey) {
    String clean = providerKey == null ? "aws" : providerKey.trim().toLowerCase(Locale.ROOT);
    CloudProviderAdapter matched =
        adapters.stream()
            .filter(a -> a.providerKey().equals(clean))
            .findFirst()
            .orElse(adapters.get(0));
    boolean live = matched.hasExternalCredentials();

    Map<String, Object> out = new LinkedHashMap<>();
    out.put("provider", matched.providerKey());
    out.put("displayName", matched.displayName());
    out.put(
        "mode",
        live ? "LIVE_PROVIDER_DISCOVERY" : "BLOCKED_BY_EXTERNAL_CREDENTIALS_SANDBOX_FALLBACK");
    out.put("missingEnvironmentVariables", live ? List.of() : matched.requiredEnvVars());
    out.put(
        "message",
        live
            ? "Provider credentials detected; ready for read-only resource inventory sync."
            : "External cloud credentials ("
                + String.join(", ", matched.requiredEnvVars())
                + ") are not configured in this environment. Returning Canonical IRM sandbox state without fabricating live cloud API calls.");
    return out;
  }

  public Map<String, Object> toIntegrationDto(CloudAccountEntity c) {
    Map<String, Object> m = new LinkedHashMap<>();
    m.put("id", c.getId());
    m.put("providerKey", c.getProviderKey());
    m.put("name", c.getDisplayName());
    m.put("category", c.getCategory());
    m.put("status", c.getConnectionStatus());
    m.put("lastSync", c.getLastSyncAt());
    m.put("permissionsStatus", c.getPermissionsStatus());
    m.put("capabilities", parseStringList(c.getCapabilitiesJson()));
    m.put("endpointHint", c.getEndpointHint());
    m.put("credentialReference", c.getCredentialReference());
    return m;
  }

  private static CloudProviderAdapter adapter(
      String key,
      String name,
      String cat,
      List<String> envVars,
      List<String> caps,
      String hint) {
    return new CloudProviderAdapter() {
      @Override public String providerKey() { return key; }
      @Override public String displayName() { return name; }
      @Override public String category() { return cat; }
      @Override public List<String> requiredEnvVars() { return envVars; }
      @Override public List<String> capabilities() { return caps; }
      @Override public String endpointHint() { return hint; }
    };
  }

  private String writeJson(Object v) {
    try {
      return objectMapper.writeValueAsString(v);
    } catch (Exception e) {
      return "[]";
    }
  }

  private List<String> parseStringList(String json) {
    try {
      return objectMapper.readValue(json, new TypeReference<List<String>>() {});
    } catch (Exception e) {
      return List.of();
    }
  }
}
