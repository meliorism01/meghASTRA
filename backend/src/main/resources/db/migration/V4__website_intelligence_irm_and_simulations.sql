-- =============================================================================
-- V4: Website Intelligence Reverse Canonical IRM, Workload Profile & Linked Simulations
-- =============================================================================

ALTER TABLE website_audit_reports ADD COLUMN reverse_irm_json TEXT;
ALTER TABLE website_audit_reports ADD COLUMN workload_profile_json TEXT;

ALTER TABLE simulations ADD COLUMN audit_id VARCHAR(64);
CREATE INDEX idx_simulations_audit_id ON simulations (audit_id, created_at);
