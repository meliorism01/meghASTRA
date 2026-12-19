# MEGHASTRA — Normalized PostgreSQL / SQL Database Schema

MEGHASTRA uses **Flyway** versioned migrations (`backend/src/main/resources/db/migration/`) to manage **33 normalized, indexed, foreign-key-constrained relational tables** compatible with PostgreSQL 16+, Supabase PostgreSQL, and H2 PostgreSQL-compatibility mode.

---

## Migration History

| Version | Script | Summary |
|---|---|---|
| `V1` | `V1__meghastra_schema.sql` | Core Identity, Organizations, ERP Departments, Workspaces, Refresh Tokens, Password Reset Tokens, Scenarios, and Audit Logs (`8` tables). |
| `V2` | `V2__enterprise_irm_and_platform_domains.sql` | Non-destructive expansion adding Sessions, Invitations, API Keys, Projects, Canonical IRM (Workloads, Architectures, Resources, Relationships, Version History), Pricing Catalog, Recommendations, Budgets, Optimization History, Simulations, Cloud Accounts, Policies, Approvals, Deployments, Monitoring Metrics, Alert Rules, Incidents, CI/CD Pipelines, AI Model Deployments, and AI Request Logs (`25` tables). |

---

## Domain Table Map (33 Tables)

### 1. Identity & Access Management
- **`users`**: `id` (PK), `email` (UNIQUE), `full_name`, `password_hash` (BCrypt), `role` (7-role RBAC), `organization_id` (FK), `default_workspace_id`, `department_name`, `active`, `created_at`.
- **`refresh_tokens`**: `id` (PK), `token_hash` (SHA-256 UNIQUE), `user_id` (FK), `family_id` (replay-detection token family), `revoked`, `expires_at`, `created_at`.
- **`password_reset_tokens`**: `id` (PK), `token_hash` (SHA-256 UNIQUE), `user_id` (FK), `used`, `expires_at`, `created_at`.
- **`user_sessions`**: `id` (PK), `user_id` (FK), `organization_id` (FK), `ip_address`, `user_agent`, `active`, `expires_at`, `created_at`.
- **`invitations`**: `id` (PK), `organization_id` (FK), `workspace_id` (FK), `email`, `full_name`, `role`, `invited_by_email`, `status`, `token_hash` (SHA-256 UNIQUE), `expires_at`, `created_at`.
- **`api_keys`**: `id` (PK), `organization_id` (FK), `user_id` (FK), `name`, `key_prefix`, `key_hash` (SHA-256 UNIQUE), `scopes`, `revoked`, `last_used_at`, `created_at`.

### 2. Multi-Tenant Organizations, Workspaces & Projects
- **`organizations`**: `id` (PK), `name`, `slug` (UNIQUE), `plan`, `is_demo` (flags fictional ABES demonstration dataset), `created_at`.
- **`departments`**: `id` (PK), `organization_id` (FK), `name`, `code`, `head_name`, `monthly_budget_inr`, `current_spend_inr`, `active_projects_count`, `created_at`.
- **`workspaces`**: `id` (PK), `organization_id` (FK), `name`, `slug`, `environment`, `isolation_mode`, `created_at`.
- **`projects`**: `id` (PK), `organization_id` (FK), `workspace_id` (FK), `name`, `slug`, `environment`, `region`, `monthly_budget_inr`, `monthly_spend_inr`, `resource_count`, `description`, `archived` (soft-archive), `created_at`, `updated_at`.

### 3. Canonical Infrastructure Resource Model (IRM)
- **`workloads`**: `id` (PK), `organization_id` (FK), `workspace_id` (FK), `project_id` (UNIQUE FK), `app_name`, `template_id`, `app_type`, `app_category`, `description`, `expected_users`, `concurrent_users`, `peak_rps`, `storage_gb`, `monthly_transfer_gb`, `os_control_required`, `strict_data_residency`, `residency_region`, `monthly_budget_inr`, `availability_target_pct`, `max_latency_ms`, `hourly_traffic_json`, `version_number`, `updated_at`.
- **`workload_versions`**: `id` (PK), `workload_id` (FK), `organization_id` (FK), `version_number`, `snapshot_json`, `changed_by`, `created_at`.
- **`architectures`**: `id` (PK), `organization_id` (FK), `workspace_id` (FK), `project_id` (UNIQUE FK), `version_tag`, `service_model`, `deployment_model`, `primary_provider`, `primary_region`, `multi_az`, `cdn_enabled`, `waf_enabled`, `cache_enabled`, `automated_backups`, `monitoring_enabled`, `scaling_policy_json`, `updated_at`.
- **`architecture_versions`**: `id` (PK), `architecture_id` (FK), `organization_id` (FK), `version_tag`, `irm_snapshot_json`, `changed_by`, `created_at`.
- **`infrastructure_resources`**: `id` (PK), `architecture_id` (FK), `organization_id` (FK), `workspace_id` (FK), `project_id` (FK), `resource_key`, `name`, `category`, `provider`, `region`, `environment`, `service_model`, `tier`, `replicas`, `vcpu`, `memory_gb`, `storage_gb`, `capacity_rps`, `status`, `health`, `utilization_pct`, `monthly_cost_inr`, `pos_x`, `pos_y`, `desired_state_json`, `observed_state_json`, `drift_status`, `is_simulated`, `updated_at`.
- **`resource_relationships`**: `id` (PK), `architecture_id` (FK), `organization_id` (FK), `source_resource_id` (FK), `target_resource_id` (FK), `protocol`, `created_at`.

### 4. Intelligence, Cost, FinOps & Simulation
- **`pricing_catalog`**: `id` (PK), `provider`, `region`, `resource_type`, `instance_type`, `pricing_model`, `currency`, `unit`, `rate_amount`, `effective_date`, `source_label`, `is_demo_rate_card`, `updated_at`.
- **`recommendations`**: `id` (PK), `organization_id` (FK), `workspace_id` (FK), `project_id` (FK), `category`, `title`, `detected`, `why_it_matters`, `expected_impact`, `recommended_action`, `estimated_savings_inr`, `performance_improvement`, `confidence_pct`, `risk_level`, `approval_required`, `status`, `current_cost_inr`, `optimized_cost_inr`, `created_at`, `updated_at`.
- **`budgets`**: `id` (PK), `organization_id` (FK), `workspace_id` (FK), `project_id` (FK), `name`, `monthly_limit_inr`, `current_spend_inr`, `projected_spend_inr`, `warning_threshold_pct`, `critical_threshold_pct`, `alert_email`, `slack_webhook_configured`, `updated_at`.
- **`optimization_history`**: `id` (PK), `organization_id` (FK), `project_id` (FK), `applied_date`, `action_title`, `resource_target`, `expected_savings_inr`, `realized_savings_inr`, `verification_status`, `created_at`.
- **`simulations`**: `id` (PK), `organization_id`, `project_id`, `simulation_type`, `inputs_json`, `assumptions_json`, `results_json`, `sla_breach_count`, `estimated_monthly_inr`, `created_by`, `created_at`.
- **`scenarios`**: `id` (PK), `name`, `description`, `owner_user_id`, `organization_id`, `workspace_id`, `anonymous_owner_hash` (SHA-256 for pre-signup ownership), `visibility`, `share_token` (UNIQUE), `share_revoked`, `recommended_model`, `deployment_model`, `estimated_monthly_inr`, `workload_json`, `architecture_json`, `cost_summary_json`, `simulation_summary_json`, `created_at`, `updated_at`.

### 5. Cloud Operations, Provisioning, Monitoring, DevOps & AI
- **`cloud_accounts`**: `id` (PK), `organization_id` (FK), `provider_key`, `display_name`, `category`, `connection_status`, `credential_reference`, `permissions_status`, `capabilities_json`, `endpoint_hint`, `last_sync_at`, `updated_at`.
- **`policies`**: `id` (PK), `organization_id` (FK), `policy_code`, `name`, `severity`, `rule_expression`, `enabled`, `created_at`.
- **`approvals`**: `id` (PK), `organization_id` (FK), `workspace_id` (FK), `project_id` (FK), `title`, `proposed_action`, `reason`, `affected_resources_json`, `estimated_cost_impact_inr`, `performance_impact`, `risk_level`, `rollback_strategy`, `requester`, `stage`, `status`, `terraform_plan_hcl`, `idempotency_key`, `is_simulated_execution`, `decided_by`, `created_at`, `updated_at`.
- **`deployments`**: `id` (PK), `organization_id` (FK), `project_id` (FK), `approval_id` (FK), `status`, `lock_acquired`, `plan_hcl`, `desired_state_json`, `observed_state_json`, `drift_detected`, `executed_by`, `rollback_of_deployment_id`, `created_at`, `completed_at`.
- **`monitoring_metrics`**: `id` (PK), `organization_id` (FK), `project_id` (FK), `metric_time_label`, `cpu_pct`, `memory_pct`, `disk_iops`, `network_mbps`, `request_rps`, `error_rate_pct`, `p95_latency_ms`, `provenance` (`ACTUAL_INGESTED`, `SIMULATED`, `DEMO_SEEDED`), `recorded_at`.
- **`alert_rules`**: `id` (PK), `organization_id` (FK), `project_id` (FK), `name`, `metric_key`, `threshold_value`, `severity`, `enabled`, `created_at`.
- **`incidents`**: `id` (PK), `organization_id` (FK), `project_id` (FK), `title`, `severity`, `status`, `assignee`, `started_at`, `affected_services_json`, `root_cause_hypothesis`, `recommended_actions_json`, `related_deployment`, `timeline_json`, `updated_at`.
- **`cicd_pipelines`**: `id` (PK), `organization_id` (FK), `project_id` (FK), `provider`, `name`, `repository`, `branch`, `build_status`, `deployment_status`, `duration_sec`, `last_execution`, `failed_stage`, `error_snippet`, `root_cause_hypothesis`, `suggested_fix`, `config_warning`, `ai_confidence_pct`, `webhook_secret_ref`, `updated_at`.
- **`ai_model_deployments`**: `id` (PK), `organization_id` (FK), `project_id` (FK), `model_name`, `version`, `previous_version`, `environment`, `accelerator`, `gpu_util_pct`, `cpu_util_pct`, `memory_usage_gb`, `memory_total_gb`, `p95_latency_ms`, `prev_latency_ms`, `throughput_rps`, `failed_inference_pct`, `availability_pct`, `rollback_recommended`, `rollback_reason`, `updated_at`.
- **`ai_requests`**: `id` (PK), `organization_id` (FK), `project_id`, `user_email`, `prompt_template`, `prompt_text`, `provider_used`, `response_json`, `prompt_tokens`, `completion_tokens`, `latency_ms`, `created_at`.
- **`audit_logs`**: `id` (PK), `organization_id`, `workspace_id`, `actor_email`, `actor_role`, `category`, `action`, `target`, `outcome`, `created_at`.

---

## Rollback Strategy

- All V2 additions are strictly additive (`CREATE TABLE` + `CREATE INDEX`) with zero destructive `DROP` or `ALTER` statements against V1 tables.
- Before applying future `V3+` migrations in production PostgreSQL, take a point-in-time `pg_dump` or Supabase PITR checkpoint.
