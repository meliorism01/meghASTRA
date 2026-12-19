-- =============================================================================
-- V5: Production-Grade Workload Simulation, Authorized k6 Load Testing,
--     Multi-Cloud IRM Comparison, Bottleneck Analysis & AI Optimization Engine
-- =============================================================================

CREATE TABLE simulation_profiles (
    id VARCHAR(64) PRIMARY KEY,
    organization_id VARCHAR(64),
    profile_code VARCHAR(64) NOT NULL,
    display_name VARCHAR(160) NOT NULL,
    category VARCHAR(80) NOT NULL,
    is_builtin BOOLEAN NOT NULL DEFAULT TRUE,
    default_endpoints_json TEXT NOT NULL,
    arrival_distribution VARCHAR(64) NOT NULL,
    read_write_ratio VARCHAR(32) NOT NULL,
    avg_req_payload_kb DOUBLE PRECISION NOT NULL,
    avg_res_payload_kb DOUBLE PRECISION NOT NULL,
    request_complexity VARCHAR(32) NOT NULL,
    cache_hit_ratio_pct DOUBLE PRECISION NOT NULL,
    burst_multiplier DOUBLE PRECISION NOT NULL,
    dependencies_json TEXT NOT NULL,
    expected_irm_components_json TEXT NOT NULL,
    slo_thresholds_json TEXT NOT NULL,
    disclaimer VARCHAR(500),
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_sim_profiles_code ON simulation_profiles (profile_code, organization_id);

CREATE TABLE load_test_authorizations (
    id VARCHAR(64) PRIMARY KEY,
    organization_id VARCHAR(64),
    anonymous_owner_hash VARCHAR(128),
    target_origin VARCHAR(255) NOT NULL,
    verification_method VARCHAR(48) NOT NULL,
    verification_token VARCHAR(128) NOT NULL,
    status VARCHAR(32) NOT NULL,
    max_vus_allowed INT NOT NULL,
    max_rps_allowed INT NOT NULL,
    max_duration_sec INT NOT NULL,
    verified_by VARCHAR(190),
    verified_at TIMESTAMP,
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_load_auth_origin ON load_test_authorizations (target_origin, status);

CREATE TABLE simulation_jobs (
    id VARCHAR(64) PRIMARY KEY,
    organization_id VARCHAR(64),
    workspace_id VARCHAR(64),
    project_id VARCHAR(64),
    anonymous_owner_hash VARCHAR(128),
    audit_id VARCHAR(64),
    scenario_id VARCHAR(64),
    simulation_mode VARCHAR(32) NOT NULL,
    profile_code VARCHAR(64) NOT NULL,
    executor_type VARCHAR(48) NOT NULL,
    status VARCHAR(32) NOT NULL,
    current_stage VARCHAR(64) NOT NULL,
    target_url VARCHAR(1024),
    authorization_id VARCHAR(64),
    worker_id VARCHAR(96),
    virtual_users INT NOT NULL,
    target_rps INT NOT NULL,
    duration_sec INT NOT NULL,
    elapsed_sec INT NOT NULL DEFAULT 0,
    progress_pct INT NOT NULL DEFAULT 0,
    irm_version VARCHAR(48) NOT NULL,
    pricing_version VARCHAR(48) NOT NULL,
    traffic_params_json TEXT NOT NULL,
    app_params_json TEXT NOT NULL,
    irm_snapshot_json TEXT NOT NULL,
    provenance VARCHAR(48) NOT NULL,
    failure_reason VARCHAR(1000),
    created_by VARCHAR(190),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    started_at TIMESTAMP,
    completed_at TIMESTAMP
);
CREATE INDEX idx_sim_jobs_org ON simulation_jobs (organization_id, created_at);
CREATE INDEX idx_sim_jobs_anon ON simulation_jobs (anonymous_owner_hash, created_at);

CREATE TABLE simulation_results (
    id VARCHAR(64) PRIMARY KEY,
    job_id VARCHAR(64) NOT NULL UNIQUE REFERENCES simulation_jobs(id) ON DELETE CASCADE,
    provenance VARCHAR(48) NOT NULL,
    performance_status VARCHAR(32) NOT NULL,
    avg_latency_ms DOUBLE PRECISION NOT NULL,
    min_latency_ms DOUBLE PRECISION NOT NULL,
    max_latency_ms DOUBLE PRECISION NOT NULL,
    p50_latency_ms DOUBLE PRECISION NOT NULL,
    p90_latency_ms DOUBLE PRECISION NOT NULL,
    p95_latency_ms DOUBLE PRECISION NOT NULL,
    p99_latency_ms DOUBLE PRECISION NOT NULL,
    achieved_rps DOUBLE PRECISION NOT NULL,
    total_requests BIGINT NOT NULL,
    successful_requests BIGINT NOT NULL,
    failed_requests BIGINT NOT NULL,
    http_2xx BIGINT NOT NULL DEFAULT 0,
    http_3xx BIGINT NOT NULL DEFAULT 0,
    http_4xx BIGINT NOT NULL DEFAULT 0,
    http_5xx BIGINT NOT NULL DEFAULT 0,
    timeout_count BIGINT NOT NULL DEFAULT 0,
    connection_failures BIGINT NOT NULL DEFAULT 0,
    dropped_iterations BIGINT NOT NULL DEFAULT 0,
    checks_passed BIGINT NOT NULL DEFAULT 0,
    checks_failed BIGINT NOT NULL DEFAULT 0,
    network_throughput_mbps DOUBLE PRECISION NOT NULL,
    cpu_utilization_pct DOUBLE PRECISION,
    memory_utilization_pct DOUBLE PRECISION,
    db_utilization_pct DOUBLE PRECISION,
    db_conn_utilization_pct DOUBLE PRECISION,
    cache_hit_ratio_pct DOUBLE PRECISION,
    queue_depth DOUBLE PRECISION,
    error_rate_pct DOUBLE PRECISION NOT NULL,
    capacity_headroom_pct DOUBLE PRECISION NOT NULL,
    max_sustainable_rps INT NOT NULL,
    estimated_monthly_cost_inr BIGINT NOT NULL,
    internal_telemetry_available BOOLEAN NOT NULL DEFAULT FALSE,
    telemetry_notice VARCHAR(500) NOT NULL,
    time_series_json TEXT NOT NULL,
    cost_breakdown_json TEXT NOT NULL,
    limitations_json TEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE simulation_bottlenecks (
    id VARCHAR(64) PRIMARY KEY,
    job_id VARCHAR(64) NOT NULL REFERENCES simulation_jobs(id) ON DELETE CASCADE,
    category VARCHAR(32) NOT NULL,
    component_affected VARCHAR(160) NOT NULL,
    observed_evidence VARCHAR(600) NOT NULL,
    trigger_metric VARCHAR(160) NOT NULL,
    severity VARCHAR(24) NOT NULL,
    root_cause_hypothesis VARCHAR(600) NOT NULL,
    recommended_remediation VARCHAR(600) NOT NULL,
    expected_tradeoffs VARCHAR(500) NOT NULL,
    estimated_cost_impact_inr BIGINT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_sim_bottlenecks_job ON simulation_bottlenecks (job_id);

CREATE TABLE simulation_comparisons (
    id VARCHAR(64) PRIMARY KEY,
    organization_id VARCHAR(64),
    anonymous_owner_hash VARCHAR(128),
    job_id VARCHAR(64),
    name VARCHAR(180) NOT NULL,
    profile_code VARCHAR(64) NOT NULL,
    workload_snapshot_json TEXT NOT NULL,
    configurations_json TEXT NOT NULL,
    comparison_matrix_json TEXT NOT NULL,
    pricing_version VARCHAR(48) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_sim_comparisons_org ON simulation_comparisons (organization_id, created_at);

CREATE TABLE simulation_ai_recommendations (
    id VARCHAR(64) PRIMARY KEY,
    job_id VARCHAR(64) NOT NULL REFERENCES simulation_jobs(id) ON DELETE CASCADE,
    model_profile VARCHAR(32) NOT NULL,
    model_id VARCHAR(120) NOT NULL,
    validation_status VARCHAR(32) NOT NULL,
    structured_json TEXT,
    raw_model_output TEXT,
    latency_ms BIGINT NOT NULL,
    error_message VARCHAR(900),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_sim_ai_recs_job ON simulation_ai_recommendations (job_id);

CREATE TABLE simulation_audit_events (
    id VARCHAR(64) PRIMARY KEY,
    job_id VARCHAR(64),
    organization_id VARCHAR(64),
    actor VARCHAR(190) NOT NULL,
    event_type VARCHAR(64) NOT NULL,
    detail VARCHAR(800) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_sim_audit_events_job ON simulation_audit_events (job_id, created_at);
