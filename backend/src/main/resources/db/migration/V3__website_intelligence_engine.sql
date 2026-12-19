-- ============================================================================
-- MEGHASTRA V3 Migration: Complete Website Intelligence Engine
-- Non-destructive extension adding 10 normalized Website Audit & AI tables.
-- ============================================================================

CREATE TABLE website_audits (
    id VARCHAR(64) PRIMARY KEY,
    organization_id VARCHAR(64) REFERENCES organizations(id) ON DELETE CASCADE,
    workspace_id VARCHAR(64),
    project_id VARCHAR(64),
    created_by_email VARCHAR(190),
    anonymous_owner_hash VARCHAR(128),
    target_url VARCHAR(2048) NOT NULL,
    normalized_url VARCHAR(2048),
    final_url VARCHAR(2048),
    hostname VARCHAR(255),
    status VARCHAR(48) NOT NULL,
    current_stage VARCHAR(64) NOT NULL,
    overview_json TEXT,
    normalized_evidence_json TEXT,
    stage_timings_json TEXT,
    retry_count INT NOT NULL DEFAULT 0,
    failure_reason VARCHAR(1000),
    correlation_id VARCHAR(96),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP
);
CREATE INDEX idx_webaudits_org ON website_audits(organization_id, created_at);
CREATE INDEX idx_webaudits_anon ON website_audits(anonymous_owner_hash);

CREATE TABLE website_audit_pages (
    id VARCHAR(64) PRIMARY KEY,
    audit_id VARCHAR(64) NOT NULL REFERENCES website_audits(id) ON DELETE CASCADE,
    url VARCHAR(2048) NOT NULL,
    final_url VARCHAR(2048) NOT NULL,
    depth INT NOT NULL DEFAULT 0,
    status_code INT NOT NULL,
    title VARCHAR(300),
    meta_description VARCHAR(600),
    canonical_url VARCHAR(2048),
    html_bytes INT NOT NULL DEFAULT 0,
    ttfb_ms DOUBLE PRECISION NOT NULL DEFAULT 0,
    response_time_ms DOUBLE PRECISION NOT NULL DEFAULT 0,
    script_count INT NOT NULL DEFAULT 0,
    stylesheet_count INT NOT NULL DEFAULT 0,
    image_count INT NOT NULL DEFAULT 0,
    form_count INT NOT NULL DEFAULT 0
);
CREATE INDEX idx_webpages_audit ON website_audit_pages(audit_id);

CREATE TABLE website_technology_findings (
    id VARCHAR(64) PRIMARY KEY,
    audit_id VARCHAR(64) NOT NULL REFERENCES website_audits(id) ON DELETE CASCADE,
    name VARCHAR(160) NOT NULL,
    category VARCHAR(80) NOT NULL,
    classification VARCHAR(32) NOT NULL,
    confidence DOUBLE PRECISION NOT NULL,
    evidence_json TEXT NOT NULL
);
CREATE INDEX idx_webtech_audit ON website_technology_findings(audit_id);

CREATE TABLE website_infrastructure_findings (
    id VARCHAR(64) PRIMARY KEY,
    audit_id VARCHAR(64) NOT NULL UNIQUE REFERENCES website_audits(id) ON DELETE CASCADE,
    hostname VARCHAR(255) NOT NULL,
    resolved_ips_json TEXT NOT NULL,
    dns_records_json TEXT NOT NULL,
    http_protocol VARCHAR(32),
    server_header VARCHAR(255),
    cdn_detected BOOLEAN NOT NULL DEFAULT FALSE,
    cdn_provider VARCHAR(120),
    reverse_proxy VARCHAR(120),
    compression VARCHAR(64),
    cache_control VARCHAR(255),
    hosting_indicators_json TEXT NOT NULL,
    tls_certificate_json TEXT NOT NULL
);

CREATE TABLE website_performance_findings (
    id VARCHAR(64) PRIMARY KEY,
    audit_id VARCHAR(64) NOT NULL UNIQUE REFERENCES website_audits(id) ON DELETE CASCADE,
    measurement_environment VARCHAR(255) NOT NULL,
    dns_lookup_ms DOUBLE PRECISION NOT NULL DEFAULT 0,
    tcp_connect_ms DOUBLE PRECISION NOT NULL DEFAULT 0,
    tls_handshake_ms DOUBLE PRECISION,
    ttfb_ms DOUBLE PRECISION NOT NULL DEFAULT 0,
    total_response_ms DOUBLE PRECISION NOT NULL DEFAULT 0,
    html_transfer_bytes INT NOT NULL DEFAULT 0,
    sampled_js_bytes INT NOT NULL DEFAULT 0,
    sampled_css_bytes INT NOT NULL DEFAULT 0,
    sampled_image_bytes INT NOT NULL DEFAULT 0,
    total_resource_references INT NOT NULL DEFAULT 0,
    compression_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    caching_configured BOOLEAN NOT NULL DEFAULT FALSE,
    lighthouse_json TEXT NOT NULL
);

CREATE TABLE website_security_findings (
    id VARCHAR(64) PRIMARY KEY,
    audit_id VARCHAR(64) NOT NULL UNIQUE REFERENCES website_audits(id) ON DELETE CASCADE,
    https_available BOOLEAN NOT NULL DEFAULT FALSE,
    redirected_to_https BOOLEAN NOT NULL DEFAULT FALSE,
    tls_certificate_valid BOOLEAN NOT NULL DEFAULT FALSE,
    hsts_present BOOLEAN NOT NULL DEFAULT FALSE,
    csp_present BOOLEAN NOT NULL DEFAULT FALSE,
    x_content_type_options_nosniff BOOLEAN NOT NULL DEFAULT FALSE,
    referrer_policy_present BOOLEAN NOT NULL DEFAULT FALSE,
    permissions_policy_present BOOLEAN NOT NULL DEFAULT FALSE,
    mixed_content_detected BOOLEAN NOT NULL DEFAULT FALSE,
    passive_header_hygiene_pct INT NOT NULL DEFAULT 0,
    missing_headers_json TEXT NOT NULL,
    cookies_json TEXT NOT NULL
);

CREATE TABLE website_ai_analyses (
    id VARCHAR(64) PRIMARY KEY,
    audit_id VARCHAR(64) NOT NULL REFERENCES website_audits(id) ON DELETE CASCADE,
    phase VARCHAR(48) NOT NULL,
    model_profile VARCHAR(32) NOT NULL,
    model_id VARCHAR(120) NOT NULL,
    validation_status VARCHAR(48) NOT NULL,
    structured_output_json TEXT,
    raw_model_output TEXT,
    prompt_tokens INT NOT NULL DEFAULT 0,
    completion_tokens INT NOT NULL DEFAULT 0,
    inference_latency_ms BIGINT NOT NULL DEFAULT 0,
    retry_count INT NOT NULL DEFAULT 0,
    error_message VARCHAR(1000),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_webai_audit ON website_ai_analyses(audit_id, phase);

CREATE TABLE website_questionnaires (
    id VARCHAR(64) PRIMARY KEY,
    audit_id VARCHAR(64) NOT NULL UNIQUE REFERENCES website_audits(id) ON DELETE CASCADE,
    questions_json TEXT NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'PENDING',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE website_questionnaire_responses (
    id VARCHAR(64) PRIMARY KEY,
    audit_id VARCHAR(64) NOT NULL REFERENCES website_audits(id) ON DELETE CASCADE,
    questionnaire_id VARCHAR(64) NOT NULL REFERENCES website_questionnaires(id) ON DELETE CASCADE,
    responses_json TEXT NOT NULL,
    submitted_by VARCHAR(190),
    submitted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_webqresp_audit ON website_questionnaire_responses(audit_id);

CREATE TABLE website_audit_reports (
    id VARCHAR(64) PRIMARY KEY,
    audit_id VARCHAR(64) NOT NULL UNIQUE REFERENCES website_audits(id) ON DELETE CASCADE,
    organization_id VARCHAR(64),
    report_title VARCHAR(255) NOT NULL,
    report_status VARCHAR(48) NOT NULL,
    deterministic_cost_json TEXT,
    sections_json TEXT NOT NULL,
    generated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
