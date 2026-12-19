"""Evidence Normalization Engine (Part 5) — Enforces OBSERVED / INFERRED / USER_PROVIDED / UNKNOWN."""

from __future__ import annotations

import datetime
from typing import Any, Dict, List

from .crawler import CrawlBundle

ALLOWED_CLASSIFICATIONS = {"OBSERVED", "INFERRED", "USER_PROVIDED", "UNKNOWN"}


def make_finding(
    parameter: str,
    value: Any,
    classification: str,
    confidence: float,
    collection_method: str,
    evidence: List[Dict[str, str]],
    measured_at: str,
) -> Dict[str, Any]:
    if classification not in ALLOWED_CLASSIFICATIONS:
        raise ValueError(f"Invalid evidence classification: {classification}")
    clamped_conf = 0.0 if classification == "UNKNOWN" else round(max(0.0, min(1.0, confidence)), 2)
    return {
        "parameter": parameter,
        "value": None if classification == "UNKNOWN" else value,
        "classification": classification,
        "confidence": clamped_conf,
        "collectionMethod": collection_method,
        "evidence": evidence,
        "measuredAt": measured_at,
    }


def normalize_audit_evidence(
    bundle: CrawlBundle,
    technologies: List[Dict[str, Any]],
    hosting: Dict[str, Any],
    performance: Dict[str, Any],
    security: Dict[str, Any],
) -> List[Dict[str, Any]]:
    """Transforms all crawler, tech, hosting, performance, security, and unknown parameters into canonical findings."""
    now_iso = datetime.datetime.now(datetime.timezone.utc).isoformat()
    out: List[Dict[str, Any]] = []

    # 1. Crawl & Application Structure Findings (OBSERVED)
    out.append(
        make_finding(
            "crawled_page_count",
            len(bundle.pages),
            "OBSERVED",
            1.0,
            "bounded_http_crawler",
            [{"source": "crawler", "detail": f"Crawled {len(bundle.pages)} HTML page(s) on {bundle.final_target.hostname}"}],
            now_iso,
        )
    )
    out.append(
        make_finding(
            "robots_txt_present",
            bundle.robots_txt_present,
            "OBSERVED",
            1.0,
            "http_probe_robots_txt",
            [{"source": "/robots.txt", "detail": "Present" if bundle.robots_txt_present else "Not found or non-200"}],
            now_iso,
        )
    )
    out.append(
        make_finding(
            "sitemap_detected",
            bundle.sitemap_present,
            "OBSERVED",
            1.0,
            "robots_and_sitemap_probe",
            [{"source": bundle.sitemap_url or "/sitemap.xml", "detail": "Sitemap XML indicator checked"}],
            now_iso,
        )
    )

    # 2. Technology Stack Findings
    frontend_names = [t["name"] for t in technologies if t["category"] == "Frontend Framework"]
    backend_names = [t["name"] for t in technologies if t["category"] == "Backend Runtime"]
    cms_names = [t["name"] for t in technologies if t["category"] in {"CMS", "E-Commerce"}]

    out.append(
        make_finding(
            "frontend_frameworks",
            frontend_names,
            "OBSERVED" if frontend_names else "UNKNOWN",
            0.96 if frontend_names else 0.0,
            "dom_and_asset_fingerprinting",
            [ev for t in technologies if t["category"] == "Frontend Framework" for ev in t["evidence"]]
            or [{"source": "html_dom", "detail": "No client SPA framework signature observed; may be server-rendered or static HTML"}],
            now_iso,
        )
    )

    if backend_names:
        out.append(
            make_finding(
                "backend_runtime",
                backend_names,
                "OBSERVED",
                0.95,
                "http_header_and_cookie_inspection",
                [ev for t in technologies if t["category"] == "Backend Runtime" for ev in t["evidence"]],
                now_iso,
            )
        )
    else:
        out.append(
            make_finding(
                "backend_runtime",
                None,
                "UNKNOWN",
                0.0,
                "http_header_and_cookie_inspection",
                [{"source": "http_response_headers", "detail": "Origin hides X-Powered-By / framework cookies; backend runtime cannot be observed passively"}],
                now_iso,
            )
        )

    if cms_names:
        out.append(
            make_finding(
                "cms_or_commerce_platform",
                cms_names,
                "OBSERVED",
                0.98,
                "dom_and_header_fingerprinting",
                [ev for t in technologies if t["category"] in {"CMS", "E-Commerce"} for ev in t["evidence"]],
                now_iso,
            )
        )

    # 3. Hosting, CDN & TLS Findings
    out.append(
        make_finding(
            "cdn_detected",
            hosting["cdn_detected"],
            "OBSERVED",
            0.98 if hosting["cdn_detected"] else 0.90,
            "http_header_and_cname_inspection",
            hosting["cdn_evidence"]
            or [{"source": "http_headers_and_dns", "detail": "No known CDN edge header or CNAME observed"}],
            now_iso,
        )
    )
    if hosting["cdn_provider"]:
        out.append(
            make_finding(
                "cdn_provider",
                hosting["cdn_provider"],
                "OBSERVED",
                0.98,
                "http_header_and_cname_inspection",
                hosting["cdn_evidence"],
                now_iso,
            )
        )

    if hosting["hosting_indicators"]:
        out.append(
            make_finding(
                "edge_or_hosting_provider_indicator",
                [h["provider"] for h in hosting["hosting_indicators"]],
                "INFERRED" if hosting["cdn_detected"] else "OBSERVED",
                0.85,
                "dns_cname_and_server_header",
                [{"source": "dns_and_headers", "detail": h["evidence"]} for h in hosting["hosting_indicators"]],
                now_iso,
            )
        )
    else:
        out.append(
            make_finding(
                "origin_hosting_provider",
                None,
                "UNKNOWN",
                0.0,
                "dns_and_header_inspection",
                [{"source": "dns_records", "detail": "Origin hosting provider is masked by CDN/custom DNS and remains UNKNOWN"}],
                now_iso,
            )
        )

    # 4. Performance Measurements (OBSERVED)
    out.append(
        make_finding(
            "ttfb_ms",
            performance["ttfb_ms"],
            "OBSERVED",
            0.99,
            "socket_http_stream_timing",
            [{"source": "entry_url_probe", "detail": f"Measured TTFB = {performance['ttfb_ms']} ms ({performance['measurement_environment']})"}],
            now_iso,
        )
    )
    out.append(
        make_finding(
            "total_response_ms",
            performance["total_response_ms"],
            "OBSERVED",
            0.99,
            "socket_http_stream_timing",
            [{"source": "entry_url_probe", "detail": f"Total HTML download duration = {performance['total_response_ms']} ms"}],
            now_iso,
        )
    )
    out.append(
        make_finding(
            "http_compression_encoding",
            performance["compression_encoding"],
            "OBSERVED",
            1.0,
            "http_response_headers",
            [{"source": "content-encoding", "detail": f"Content-Encoding = {performance['compression_encoding']}"}],
            now_iso,
        )
    )

    # Core Web Vitals: OBSERVED only if Lighthouse ran, otherwise strictly UNKNOWN!
    lh = performance.get("lighthouse", {})
    if lh.get("available"):
        out.append(
            make_finding(
                "lighthouse_performance_score",
                lh.get("performance_score"),
                "OBSERVED",
                0.95,
                "lighthouse_headless_chromium",
                [{"source": "lighthouse", "detail": f"LCP={lh.get('lcp_ms')}ms, CLS={lh.get('cls')}"}],
                now_iso,
            )
        )
    else:
        out.append(
            make_finding(
                "core_web_vitals_lcp_cls",
                None,
                "UNKNOWN",
                0.0,
                "passive_http_probe",
                [{"source": "performance_engine", "detail": lh.get("reason", "Core Web Vitals not measured in passive HTTP mode")}],
                now_iso,
            )
        )

    # 5. Security Passive Findings (OBSERVED)
    out.append(
        make_finding(
            "https_and_valid_tls",
            bool(security["https_available"] and security["tls_certificate_valid"]),
            "OBSERVED",
            1.0,
            "tls_x509_handshake_inspection",
            [{"source": "tls_socket", "detail": f"HTTPS={security['https_available']}, ValidCert={security['tls_certificate_valid']}"}],
            now_iso,
        )
    )
    out.append(
        make_finding(
            "missing_security_headers",
            security["missing_recommended_headers"],
            "OBSERVED",
            1.0,
            "passive_http_header_audit",
            [{"source": "http_response_headers", "detail": f"Missing: {', '.join(security['missing_recommended_headers']) or 'None'}"}],
            now_iso,
        )
    )

    # 6. Mandatory Unobservable Infrastructure Parameters -> Strictly UNKNOWN!
    unknown_specs = [
        ("expected_daily_users", "Real user traffic volume cannot be observed from public HTML/DNS"),
        ("peak_concurrent_users", "Concurrent active sessions require operator telemetry or questionnaire input"),
        ("peak_requests_per_second", "Origin RPS load is internal and cannot be inferred from passive crawling"),
        ("primary_database_engine", "Database tier is isolated behind the application tier and is not publicly exposed"),
        ("database_storage_size_gb", "Persistent dataset volume and growth rate require operator input"),
        ("origin_server_compute_specs", "Origin vCPU/RAM/instance count cannot be determined from DNS or edge headers"),
        ("monthly_infrastructure_budget", "Financial budget constraints must be provided by the user"),
        ("required_availability_sla", "Business SLA/RTO/RPO targets must be specified by the organization"),
        ("data_residency_requirement", "Regulatory data residency constraints require operator confirmation"),
    ]
    for param_key, reason in unknown_specs:
        out.append(
            make_finding(
                param_key,
                None,
                "UNKNOWN",
                0.0,
                "not_observable_publicly",
                [{"source": "epistemic_boundary", "detail": reason}],
                now_iso,
            )
        )

    return out
