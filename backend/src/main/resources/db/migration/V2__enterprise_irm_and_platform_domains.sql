-- ============================================================================
-- MEGHASTRA V2 Migration: Canonical IRM & Complete Enterprise Platform Domains
-- Preserves V1 tables and user data without destructive changes.
-- ============================================================================

CREATE TABLE user_sessions (
    id VARCHAR(64) PRIMARY KEY,
    user_id VARCHAR(64) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    organization_id VARCHAR(64) NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    ip_address VARCHAR(96),
    user_agent VARCHAR(255),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_sessions_user ON user_sessions(user_id);

CREATE TABLE invitations (
    id VARCHAR(64) PRIMARY KEY,
    organization_id VARCHAR(64) NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    workspace_id VARCHAR(64) NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    email VARCHAR(190) NOT NULL,
    full_name VARCHAR(160) NOT NULL,
    role VARCHAR(48) NOT NULL,
    invited_by_email VARCHAR(190) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'INVITED',
    token_hash VARCHAR(128) NOT NULL UNIQUE,
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_invitations_org ON invitations(organization_id);

CREATE TABLE api_keys (
    id VARCHAR(64) PRIMARY KEY,
    organization_id VARCHAR(64) NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    user_id VARCHAR(64) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(140) NOT NULL,
    key_prefix VARCHAR(24) NOT NULL,
    key_hash VARCHAR(128) NOT NULL UNIQUE,
    scopes VARCHAR(255) NOT NULL,
    revoked BOOLEAN NOT NULL DEFAULT FALSE,
    last_used_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_apikeys_org ON api_keys(organization_id);

CREATE TABLE projects (
    id VARCHAR(64) PRIMARY KEY,
    organization_id VARCHAR(64) NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    workspace_id VARCHAR(64) NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    name VARCHAR(160) NOT NULL,
    slug VARCHAR(120) NOT NULL,
    environment VARCHAR(48) NOT NULL,
    region VARCHAR(96) NOT NULL,
    monthly_budget_inr BIGINT NOT NULL DEFAULT 50000,
    monthly_spend_inr BIGINT NOT NULL DEFAULT 0,
    resource_count INT NOT NULL DEFAULT 0,
    description VARCHAR(600),
    archived BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_projects_org_ws ON projects(organization_id, workspace_id);

CREATE TABLE workloads (
    id VARCHAR(64) PRIMARY KEY,
    organization_id VARCHAR(64) NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    workspace_id VARCHAR(64) NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    project_id VARCHAR(64) NOT NULL UNIQUE REFERENCES projects(id) ON DELETE CASCADE,
    app_name VARCHAR(180) NOT NULL,
    template_id VARCHAR(48) NOT NULL,
    app_type VARCHAR(80) NOT NULL,
    app_category VARCHAR(80) NOT NULL,
    description VARCHAR(1000),
    expected_users INT NOT NULL,
    concurrent_users INT NOT NULL,
    peak_rps INT NOT NULL,
    storage_gb INT NOT NULL,
    monthly_transfer_gb INT NOT NULL,
    os_control_required BOOLEAN NOT NULL DEFAULT FALSE,
    strict_data_residency BOOLEAN NOT NULL DEFAULT FALSE,
    residency_region VARCHAR(96) NOT NULL,
    monthly_budget_inr BIGINT NOT NULL,
    availability_target_pct DOUBLE PRECISION NOT NULL DEFAULT 99.9,
    max_latency_ms INT NOT NULL DEFAULT 180,
    hourly_traffic_json TEXT NOT NULL,
    version_number INT NOT NULL DEFAULT 1,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_workloads_org ON workloads(organization_id);

CREATE TABLE workload_versions (
    id VARCHAR(64) PRIMARY KEY,
    workload_id VARCHAR(64) NOT NULL REFERENCES workloads(id) ON DELETE CASCADE,
    organization_id VARCHAR(64) NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    version_number INT NOT NULL,
    snapshot_json TEXT NOT NULL,
    changed_by VARCHAR(190) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE architectures (
    id VARCHAR(64) PRIMARY KEY,
    organization_id VARCHAR(64) NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    workspace_id VARCHAR(64) NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    project_id VARCHAR(64) NOT NULL UNIQUE REFERENCES projects(id) ON DELETE CASCADE,
    version_tag VARCHAR(32) NOT NULL DEFAULT 'v1.0.0',
    service_model VARCHAR(32) NOT NULL,
    deployment_model VARCHAR(64) NOT NULL,
    primary_provider VARCHAR(32) NOT NULL,
    primary_region VARCHAR(96) NOT NULL,
    multi_az BOOLEAN NOT NULL DEFAULT TRUE,
    cdn_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    waf_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    cache_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    automated_backups BOOLEAN NOT NULL DEFAULT TRUE,
    monitoring_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    scaling_policy_json TEXT NOT NULL,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_architectures_org ON architectures(organization_id);

CREATE TABLE architecture_versions (
    id VARCHAR(64) PRIMARY KEY,
    architecture_id VARCHAR(64) NOT NULL REFERENCES architectures(id) ON DELETE CASCADE,
    organization_id VARCHAR(64) NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    version_tag VARCHAR(32) NOT NULL,
    irm_snapshot_json TEXT NOT NULL,
    changed_by VARCHAR(190) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE infrastructure_resources (
    id VARCHAR(64) PRIMARY KEY,
    architecture_id VARCHAR(64) NOT NULL REFERENCES architectures(id) ON DELETE CASCADE,
    organization_id VARCHAR(64) NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    workspace_id VARCHAR(64) NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    project_id VARCHAR(64) NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    resource_key VARCHAR(96) NOT NULL,
    name VARCHAR(180) NOT NULL,
    category VARCHAR(48) NOT NULL,
    provider VARCHAR(32) NOT NULL,
    region VARCHAR(96) NOT NULL,
    environment VARCHAR(32) NOT NULL,
    service_model VARCHAR(32) NOT NULL,
    tier VARCHAR(24),
    replicas INT NOT NULL DEFAULT 1,
    vcpu INT,
    memory_gb INT,
    storage_gb INT,
    capacity_rps INT,
    status VARCHAR(32) NOT NULL,
    health VARCHAR(32) NOT NULL,
    utilization_pct INT NOT NULL DEFAULT 45,
    monthly_cost_inr BIGINT NOT NULL DEFAULT 0,
    pos_x INT NOT NULL DEFAULT 100,
    pos_y INT NOT NULL DEFAULT 100,
    desired_state_json TEXT NOT NULL,
    observed_state_json TEXT,
    drift_status VARCHAR(32) NOT NULL DEFAULT 'IN_SYNC',
    is_simulated BOOLEAN NOT NULL DEFAULT TRUE,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_irm_resources_arch ON infrastructure_resources(architecture_id);
CREATE INDEX idx_irm_resources_org_proj ON infrastructure_resources(organization_id, project_id);

CREATE TABLE resource_relationships (
    id VARCHAR(64) PRIMARY KEY,
    architecture_id VARCHAR(64) NOT NULL REFERENCES architectures(id) ON DELETE CASCADE,
    organization_id VARCHAR(64) NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    source_resource_id VARCHAR(64) NOT NULL REFERENCES infrastructure_resources(id) ON DELETE CASCADE,
    target_resource_id VARCHAR(64) NOT NULL REFERENCES infrastructure_resources(id) ON DELETE CASCADE,
    protocol VARCHAR(48) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_irm_rel_arch ON resource_relationships(architecture_id);

CREATE TABLE pricing_catalog (
    id VARCHAR(64) PRIMARY KEY,
    provider VARCHAR(48) NOT NULL,
    region VARCHAR(96) NOT NULL,
    resource_type VARCHAR(64) NOT NULL,
    instance_type VARCHAR(64) NOT NULL,
    pricing_model VARCHAR(48) NOT NULL,
    currency VARCHAR(12) NOT NULL,
    unit VARCHAR(32) NOT NULL,
    rate_amount DOUBLE PRECISION NOT NULL,
    effective_date VARCHAR(32) NOT NULL,
    source_label VARCHAR(180) NOT NULL,
    is_demo_rate_card BOOLEAN NOT NULL DEFAULT TRUE,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_pricing_provider_region ON pricing_catalog(provider, region);

CREATE TABLE recommendations (
    id VARCHAR(64) PRIMARY KEY,
    organization_id VARCHAR(64) NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    workspace_id VARCHAR(64) NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    project_id VARCHAR(64) NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    category VARCHAR(64) NOT NULL,
    title VARCHAR(220) NOT NULL,
    detected VARCHAR(600) NOT NULL,
    why_it_matters VARCHAR(600) NOT NULL,
    expected_impact VARCHAR(600) NOT NULL,
    recommended_action VARCHAR(600) NOT NULL,
    estimated_savings_inr BIGINT NOT NULL DEFAULT 0,
    performance_improvement VARCHAR(255) NOT NULL,
    confidence_pct INT NOT NULL DEFAULT 90,
    risk_level VARCHAR(24) NOT NULL,
    approval_required BOOLEAN NOT NULL DEFAULT TRUE,
    status VARCHAR(32) NOT NULL DEFAULT 'open',
    current_cost_inr BIGINT,
    optimized_cost_inr BIGINT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_recs_org_ws ON recommendations(organization_id, workspace_id);

CREATE TABLE budgets (
    id VARCHAR(64) PRIMARY KEY,
    organization_id VARCHAR(64) NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    workspace_id VARCHAR(64) NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    project_id VARCHAR(64) NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    name VARCHAR(180) NOT NULL,
    monthly_limit_inr BIGINT NOT NULL,
    current_spend_inr BIGINT NOT NULL DEFAULT 0,
    projected_spend_inr BIGINT NOT NULL DEFAULT 0,
    warning_threshold_pct INT NOT NULL DEFAULT 80,
    critical_threshold_pct INT NOT NULL DEFAULT 95,
    alert_email VARCHAR(190) NOT NULL,
    slack_webhook_configured BOOLEAN NOT NULL DEFAULT FALSE,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_budgets_org ON budgets(organization_id);

CREATE TABLE optimization_history (
    id VARCHAR(64) PRIMARY KEY,
    organization_id VARCHAR(64) NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    project_id VARCHAR(64) NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    applied_date VARCHAR(32) NOT NULL,
    action_title VARCHAR(220) NOT NULL,
    resource_target VARCHAR(180) NOT NULL,
    expected_savings_inr BIGINT NOT NULL,
    realized_savings_inr BIGINT NOT NULL,
    verification_status VARCHAR(64) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_opthist_org ON optimization_history(organization_id);

CREATE TABLE simulations (
    id VARCHAR(64) PRIMARY KEY,
    organization_id VARCHAR(64),
    project_id VARCHAR(64),
    simulation_type VARCHAR(48) NOT NULL,
    inputs_json TEXT NOT NULL,
    assumptions_json TEXT NOT NULL,
    results_json TEXT NOT NULL,
    sla_breach_count INT NOT NULL DEFAULT 0,
    estimated_monthly_inr BIGINT NOT NULL DEFAULT 0,
    created_by VARCHAR(190),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_simulations_org ON simulations(organization_id);

CREATE TABLE cloud_accounts (
    id VARCHAR(64) PRIMARY KEY,
    organization_id VARCHAR(64) NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    provider_key VARCHAR(48) NOT NULL,
    display_name VARCHAR(120) NOT NULL,
    category VARCHAR(64) NOT NULL,
    connection_status VARCHAR(48) NOT NULL,
    credential_reference VARCHAR(180),
    permissions_status VARCHAR(255) NOT NULL,
    capabilities_json TEXT NOT NULL,
    endpoint_hint VARCHAR(255) NOT NULL,
    last_sync_at VARCHAR(64),
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_cloud_accounts_org ON cloud_accounts(organization_id);

CREATE TABLE policies (
    id VARCHAR(64) PRIMARY KEY,
    organization_id VARCHAR(64) NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    policy_code VARCHAR(64) NOT NULL,
    name VARCHAR(180) NOT NULL,
    severity VARCHAR(24) NOT NULL,
    rule_expression VARCHAR(400) NOT NULL,
    enabled BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE approvals (
    id VARCHAR(64) PRIMARY KEY,
    organization_id VARCHAR(64) NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    workspace_id VARCHAR(64) NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    project_id VARCHAR(64) NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    title VARCHAR(220) NOT NULL,
    proposed_action VARCHAR(800) NOT NULL,
    reason VARCHAR(600) NOT NULL,
    affected_resources_json TEXT NOT NULL,
    estimated_cost_impact_inr BIGINT NOT NULL DEFAULT 0,
    performance_impact VARCHAR(300) NOT NULL,
    risk_level VARCHAR(32) NOT NULL,
    rollback_strategy VARCHAR(600) NOT NULL,
    requester VARCHAR(180) NOT NULL,
    stage VARCHAR(48) NOT NULL,
    status VARCHAR(32) NOT NULL,
    terraform_plan_hcl TEXT,
    idempotency_key VARCHAR(120),
    is_simulated_execution BOOLEAN NOT NULL DEFAULT TRUE,
    decided_by VARCHAR(190),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_approvals_org_ws ON approvals(organization_id, workspace_id);

CREATE TABLE deployments (
    id VARCHAR(64) PRIMARY KEY,
    organization_id VARCHAR(64) NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    project_id VARCHAR(64) NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    approval_id VARCHAR(64) REFERENCES approvals(id) ON DELETE SET NULL,
    status VARCHAR(32) NOT NULL,
    lock_acquired BOOLEAN NOT NULL DEFAULT FALSE,
    plan_hcl TEXT NOT NULL,
    desired_state_json TEXT NOT NULL,
    observed_state_json TEXT,
    drift_detected BOOLEAN NOT NULL DEFAULT FALSE,
    executed_by VARCHAR(190) NOT NULL,
    rollback_of_deployment_id VARCHAR(64),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP
);
CREATE INDEX idx_deployments_org ON deployments(organization_id);

CREATE TABLE monitoring_metrics (
    id VARCHAR(64) PRIMARY KEY,
    organization_id VARCHAR(64) NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    project_id VARCHAR(64) NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    metric_time_label VARCHAR(32) NOT NULL,
    cpu_pct INT NOT NULL,
    memory_pct INT NOT NULL,
    disk_iops INT NOT NULL,
    network_mbps INT NOT NULL,
    request_rps INT NOT NULL,
    error_rate_pct DOUBLE PRECISION NOT NULL,
    p95_latency_ms INT NOT NULL,
    provenance VARCHAR(32) NOT NULL,
    recorded_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_metrics_org_proj ON monitoring_metrics(organization_id, project_id);

CREATE TABLE alert_rules (
    id VARCHAR(64) PRIMARY KEY,
    organization_id VARCHAR(64) NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    project_id VARCHAR(64) NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    name VARCHAR(160) NOT NULL,
    metric_key VARCHAR(48) NOT NULL,
    threshold_value DOUBLE PRECISION NOT NULL,
    severity VARCHAR(24) NOT NULL,
    enabled BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE incidents (
    id VARCHAR(64) PRIMARY KEY,
    organization_id VARCHAR(64) NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    project_id VARCHAR(64) NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    title VARCHAR(240) NOT NULL,
    severity VARCHAR(24) NOT NULL,
    status VARCHAR(32) NOT NULL,
    assignee VARCHAR(160),
    started_at VARCHAR(64) NOT NULL,
    affected_services_json TEXT NOT NULL,
    root_cause_hypothesis VARCHAR(800) NOT NULL,
    recommended_actions_json TEXT NOT NULL,
    related_deployment VARCHAR(160),
    timeline_json TEXT NOT NULL,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_incidents_org ON incidents(organization_id);

CREATE TABLE cicd_pipelines (
    id VARCHAR(64) PRIMARY KEY,
    organization_id VARCHAR(64) NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    project_id VARCHAR(64) NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    provider VARCHAR(48) NOT NULL,
    name VARCHAR(180) NOT NULL,
    repository VARCHAR(180) NOT NULL,
    branch VARCHAR(96) NOT NULL,
    build_status VARCHAR(32) NOT NULL,
    deployment_status VARCHAR(32) NOT NULL,
    duration_sec INT NOT NULL,
    last_execution VARCHAR(64) NOT NULL,
    failed_stage VARCHAR(120),
    error_snippet TEXT,
    root_cause_hypothesis VARCHAR(800),
    suggested_fix VARCHAR(800),
    config_warning VARCHAR(400),
    ai_confidence_pct INT,
    webhook_secret_ref VARCHAR(120),
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_pipelines_org ON cicd_pipelines(organization_id);

CREATE TABLE ai_model_deployments (
    id VARCHAR(64) PRIMARY KEY,
    organization_id VARCHAR(64) NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    project_id VARCHAR(64) NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    model_name VARCHAR(160) NOT NULL,
    version VARCHAR(48) NOT NULL,
    previous_version VARCHAR(48) NOT NULL,
    environment VARCHAR(32) NOT NULL,
    accelerator VARCHAR(96) NOT NULL,
    gpu_util_pct INT NOT NULL,
    cpu_util_pct INT NOT NULL,
    memory_usage_gb DOUBLE PRECISION NOT NULL,
    memory_total_gb DOUBLE PRECISION NOT NULL,
    p95_latency_ms INT NOT NULL,
    prev_latency_ms INT NOT NULL,
    throughput_rps DOUBLE PRECISION NOT NULL,
    failed_inference_pct DOUBLE PRECISION NOT NULL,
    availability_pct DOUBLE PRECISION NOT NULL,
    rollback_recommended BOOLEAN NOT NULL DEFAULT FALSE,
    rollback_reason VARCHAR(600),
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_aimodels_org ON ai_model_deployments(organization_id);

CREATE TABLE ai_requests (
    id VARCHAR(64) PRIMARY KEY,
    organization_id VARCHAR(64) NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    project_id VARCHAR(64),
    user_email VARCHAR(190) NOT NULL,
    prompt_template VARCHAR(80) NOT NULL,
    prompt_text TEXT NOT NULL,
    provider_used VARCHAR(64) NOT NULL,
    response_json TEXT NOT NULL,
    prompt_tokens INT NOT NULL DEFAULT 0,
    completion_tokens INT NOT NULL DEFAULT 0,
    latency_ms INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_aireq_org ON ai_requests(organization_id);
