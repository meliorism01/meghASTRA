"""FastAPI Website Audit & Evidence Normalization Microservice (Part 4 & Part 5)."""

from __future__ import annotations

import dataclasses
import datetime
import os
import time
import uuid
from typing import Any, Dict, List, Optional

from fastapi import FastAPI, Header, HTTPException, Request
from pydantic import BaseModel, Field

from .crawler import crawl_website
from .detectors import (
    analyze_performance,
    audit_passive_security,
    detect_technologies,
    inspect_dns_and_hosting,
)
from .normalizer import normalize_audit_evidence
from .ssrf_guard import SSRFViolationError, SlidingWindowRateLimiter, validate_and_resolve_url

INTERNAL_SERVICE_KEY = os.getenv("MEGHASTRA_CRAWLER_INTERNAL_KEY", "")

app = FastAPI(
    title="MEGHASTRA Website Audit & Evidence Normalization Service",
    version="2.1.0",
)

rate_limiter = SlidingWindowRateLimiter(max_requests=40, window_seconds=60)
AUDIT_STORE: Dict[str, Dict[str, Any]] = {}


class AuditRequestPayload(BaseModel):
    url: str = Field(..., min_length=4, max_length=2048)
    max_pages: int = Field(default=5, ge=1, le=12)
    max_depth: int = Field(default=2, ge=0, le=3)
    timeout_sec: float = Field(default=10.0, ge=2.0, le=25.0)
    enable_lighthouse: bool = Field(default=False)
    correlation_id: Optional[str] = None


def verify_internal_caller(header_key: Optional[str]) -> None:
    if INTERNAL_SERVICE_KEY and header_key != INTERNAL_SERVICE_KEY:
        raise HTTPException(status_code=401, detail="Unauthorized internal microservice caller.")


def execute_full_website_audit(
    url: str,
    *,
    max_pages: int = 5,
    max_depth: int = 2,
    timeout_sec: float = 10.0,
    enable_lighthouse: bool = False,
    allow_loopback_for_test: bool = False,
    audit_id: Optional[str] = None,
) -> Dict[str, Any]:
    """Runs all 7 deterministic audit stages with stage-level latency instrumentation."""
    aid = audit_id or f"waud-{uuid.uuid4().hex[:10]}"
    started_iso = datetime.datetime.now(datetime.timezone.utc).isoformat()
    stage_timings_ms: Dict[str, float] = {}

    record: Dict[str, Any] = {
        "auditId": aid,
        "targetUrl": url,
        "status": "RUNNING",
        "currentStage": "URL_VALIDATION",
        "startedAt": started_iso,
        "completedAt": None,
        "stageTimingsMs": stage_timings_ms,
    }
    AUDIT_STORE[aid] = record

    try:
        # Stage 1: URL Validation & SSRF Check
        t0 = time.perf_counter()
        validated = validate_and_resolve_url(url, allow_loopback_for_test=allow_loopback_for_test)
        stage_timings_ms["urlValidationMs"] = round((time.perf_counter() - t0) * 1000.0, 2)

        # Stage 2: Bounded Website Crawling
        record["currentStage"] = "WEBSITE_CRAWLING"
        t0 = time.perf_counter()
        bundle, tls_info = crawl_website(
            validated.normalized_url,
            max_pages=max_pages,
            max_depth=max_depth,
            timeout_sec=timeout_sec,
            allow_loopback_for_test=allow_loopback_for_test,
        )
        stage_timings_ms["crawlingMs"] = round((time.perf_counter() - t0) * 1000.0, 2)

        # Stage 3: Technology Detection
        record["currentStage"] = "TECHNOLOGY_DETECTION"
        t0 = time.perf_counter()
        technologies = detect_technologies(bundle)
        stage_timings_ms["technologyDetectionMs"] = round((time.perf_counter() - t0) * 1000.0, 2)

        # Stage 4: DNS & Hosting Intelligence
        record["currentStage"] = "HOSTING_INTELLIGENCE"
        t0 = time.perf_counter()
        hosting = inspect_dns_and_hosting(bundle, tls_info)
        stage_timings_ms["hostingIntelligenceMs"] = round((time.perf_counter() - t0) * 1000.0, 2)

        # Stage 5: Performance Analysis
        record["currentStage"] = "PERFORMANCE_ANALYSIS"
        t0 = time.perf_counter()
        performance = analyze_performance(
            bundle,
            allow_loopback_for_test=allow_loopback_for_test,
            enable_lighthouse=enable_lighthouse,
        )
        stage_timings_ms["performanceAnalysisMs"] = round((time.perf_counter() - t0) * 1000.0, 2)

        # Stage 6: Passive Security Audit
        record["currentStage"] = "SECURITY_AUDIT"
        t0 = time.perf_counter()
        security = audit_passive_security(bundle, tls_info)
        stage_timings_ms["securityAuditMs"] = round((time.perf_counter() - t0) * 1000.0, 2)

        # Stage 7: Evidence Normalization
        record["currentStage"] = "EVIDENCE_NORMALIZATION"
        t0 = time.perf_counter()
        normalized_evidence = normalize_audit_evidence(
            bundle, technologies, hosting, performance, security
        )
        stage_timings_ms["evidenceNormalizationMs"] = round((time.perf_counter() - t0) * 1000.0, 2)

        entry_page = bundle.pages[0]
        total_forms = sum(p.form_count for p in bundle.pages)
        total_scripts = sum(p.script_count for p in bundle.pages)

        overview = {
            "requestedUrl": url,
            "normalizedUrl": bundle.initial_target.normalized_url,
            "finalUrl": bundle.final_target.normalized_url,
            "hostname": bundle.final_target.hostname,
            "title": entry_page.title,
            "metaDescription": entry_page.meta_description,
            "canonicalUrl": entry_page.canonical_url,
            "entryStatusCode": entry_page.status_code,
            "httpVersion": bundle.http_version,
            "redirectChain": bundle.redirect_chain,
            "pagesCrawled": len(bundle.pages),
            "internalLinksCount": len(bundle.internal_links),
            "externalLinksCount": len(bundle.external_links),
            "importantRoutes": bundle.important_routes,
            "robotsTxtPresent": bundle.robots_txt_present,
            "sitemapPresent": bundle.sitemap_present,
            "sitemapUrl": bundle.sitemap_url,
            "htmlBytes": entry_page.html_bytes,
            "complexityIndicators": {
                "totalFormsObserved": total_forms,
                "totalScriptsObserved": total_scripts,
                "hasAuthOrPortalRoutes": any(
                    any(k in r.lower() for k in ("login", "signin", "auth", "portal", "dashboard"))
                    for r in bundle.important_routes
                ),
                "hasCommerceOrCheckoutRoutes": any(
                    any(k in r.lower() for k in ("cart", "checkout", "shop", "product", "pricing"))
                    for r in bundle.important_routes
                ),
                "spaHydrationDetected": any(
                    t["category"] == "Frontend Framework" for t in technologies
                ),
            },
        }

        record.update(
            {
                "status": "COMPLETED",
                "currentStage": "COMPLETED",
                "completedAt": datetime.datetime.now(datetime.timezone.utc).isoformat(),
                "overview": overview,
                "pages": [dataclasses.asdict(p) for p in bundle.pages],
                "technologies": technologies,
                "hosting": hosting,
                "performance": performance,
                "security": security,
                "normalizedEvidence": normalized_evidence,
            }
        )
        return record

    except SSRFViolationError as ssrf_exc:
        record["status"] = "BLOCKED_SSRF"
        record["currentStage"] = "FAILED"
        record["failureReason"] = str(ssrf_exc)
        record["completedAt"] = datetime.datetime.now(datetime.timezone.utc).isoformat()
        raise
    except Exception as exc:
        record["status"] = "FAILED"
        record["currentStage"] = "FAILED"
        record["failureReason"] = str(exc)
        record["completedAt"] = datetime.datetime.now(datetime.timezone.utc).isoformat()
        raise


@app.get("/health")
def health() -> Dict[str, Any]:
    return {
        "status": "UP",
        "service": "meghastra-website-audit-service",
        "version": "2.1.0",
        "timestamp": datetime.datetime.now(datetime.timezone.utc).isoformat(),
    }


@app.get("/ready")
def ready() -> Dict[str, Any]:
    return {
        "status": "READY",
        "ssrfProtection": "ACTIVE",
        "auditsInMemory": len(AUDIT_STORE),
    }


@app.post("/api/audit")
def run_audit(
    payload: AuditRequestPayload,
    request: Request,
    x_meghastra_internal_key: Optional[str] = Header(default=None),
) -> Dict[str, Any]:
    verify_internal_caller(x_meghastra_internal_key)
    client_ip = request.client.host if request.client else "unknown"
    try:
        rate_limiter.check(client_ip)
    except PermissionError as rl_err:
        raise HTTPException(status_code=429, detail=str(rl_err)) from rl_err

    try:
        return execute_full_website_audit(
            payload.url,
            max_pages=payload.max_pages,
            max_depth=payload.max_depth,
            timeout_sec=payload.timeout_sec,
            enable_lighthouse=payload.enable_lighthouse,
            allow_loopback_for_test=False,
        )
    except SSRFViolationError as ssrf_err:
        raise HTTPException(status_code=400, detail=f"URL / SSRF Validation Rejected: {ssrf_err}") from ssrf_err
    except httpx.TimeoutException as to_err:
        raise HTTPException(status_code=504, detail=f"Target website timed out: {to_err}") from to_err
    except httpx.RequestError as req_err:
        raise HTTPException(status_code=502, detail=f"Target website unreachable: {req_err}") from req_err
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Audit execution failed: {exc}") from exc


@app.get("/api/audit/{audit_id}")
def get_audit(
    audit_id: str,
    x_meghastra_internal_key: Optional[str] = Header(default=None),
) -> Dict[str, Any]:
    verify_internal_caller(x_meghastra_internal_key)
    rec = AUDIT_STORE.get(audit_id)
    if not rec:
        raise HTTPException(status_code=404, detail="Audit record not found.")
    return rec


@app.get("/api/audit/{audit_id}/status")
def get_audit_status(
    audit_id: str,
    x_meghastra_internal_key: Optional[str] = Header(default=None),
) -> Dict[str, Any]:
    verify_internal_caller(x_meghastra_internal_key)
    rec = AUDIT_STORE.get(audit_id)
    if not rec:
        raise HTTPException(status_code=404, detail="Audit record not found.")
    return {
        "auditId": rec["auditId"],
        "status": rec["status"],
        "currentStage": rec["currentStage"],
        "startedAt": rec["startedAt"],
        "completedAt": rec.get("completedAt"),
        "stageTimingsMs": rec.get("stageTimingsMs", {}),
        "failureReason": rec.get("failureReason"),
    }
