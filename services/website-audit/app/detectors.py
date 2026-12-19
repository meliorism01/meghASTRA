"""Evidence-Backed Technology, DNS/Hosting, Performance, and Passive Security Detectors."""

from __future__ import annotations

import datetime
import json
import re
import shutil
import subprocess
from typing import Any, Dict, List, Optional
from urllib.parse import urlparse

import dns.resolver
import httpx
from cryptography import x509

from .crawler import CrawlBundle
from .ssrf_guard import validate_and_resolve_url


def detect_technologies(bundle: CrawlBundle) -> List[Dict[str, Any]]:
    """Identifies frontend, backend (strictly server-evidenced), CMS, CSS, analytics, payment & auth tech."""
    findings: List[Dict[str, Any]] = []
    seen: set[str] = set()

    html_low = bundle.entry_html.lower()
    scripts_joined = " ".join(bundle.script_srcs).lower()
    inline_joined = " ".join(bundle.inline_script_samples).lower()
    styles_joined = " ".join(bundle.stylesheet_hrefs).lower()
    headers = bundle.entry_headers
    cookie_names = {c["name"].lower() for c in bundle.entry_cookies}
    generator = bundle.meta_tags.get("generator", "").lower()

    def add_tech(
        name: str,
        category: str,
        confidence: float,
        classification: str,
        source: str,
        detail: str,
    ) -> None:
        key = f"{category}:{name}"
        if key in seen:
            return
        seen.add(key)
        findings.append(
            {
                "name": name,
                "category": category,
                "confidence": round(confidence, 2),
                "classification": classification,
                "evidence": [{"source": source, "detail": detail}],
            }
        )

    # --- 1. Frontend Frameworks ---
    if "/_next/static/" in html_low or "__next_data__" in html_low or "x-nextjs-cache" in headers:
        add_tech("Next.js", "Frontend Framework", 0.99, "OBSERVED", "html_dom_and_assets", "Detected /_next/static/ or __NEXT_DATA__ hydration payload")
        add_tech("React", "Frontend Framework", 0.98, "OBSERVED", "framework_dependency", "Next.js runtime utilizes React component tree")
    elif (
        "data-reactroot" in html_low
        or "react-dom" in scripts_joined
        or "__reactfiber" in inline_joined
        or re.search(r"react(\.production|\.development|-dom)", scripts_joined)
    ):
        add_tech("React", "Frontend Framework", 0.94, "OBSERVED", "script_and_dom_markers", "Detected React DOM markers or react-dom bundle reference")

    if "/_nuxt/" in html_low or "__nuxt" in html_low:
        add_tech("Nuxt", "Frontend Framework", 0.98, "OBSERVED", "html_dom_and_assets", "Detected /_nuxt/ asset path or __NUXT__ state")
        add_tech("Vue.js", "Frontend Framework", 0.97, "OBSERVED", "framework_dependency", "Nuxt runtime is built on Vue.js")
    elif "data-v-" in html_low or re.search(r"vue(\.runtime|\.global|\.esm|\.min\.js)", scripts_joined):
        add_tech("Vue.js", "Frontend Framework", 0.92, "OBSERVED", "html_attributes_and_scripts", "Detected Vue scoped data-v-* attributes or Vue bundle")

    if "ng-version=" in html_low or "_ngcontent-" in html_low or "_nghost-" in html_low:
        add_tech("Angular", "Frontend Framework", 0.97, "OBSERVED", "html_dom_attributes", "Detected Angular ng-version / _ngcontent-* DOM attributes")

    if "svelte-" in html_low or "__svelte" in inline_joined:
        add_tech("Svelte / SvelteKit", "Frontend Framework", 0.91, "OBSERVED", "html_classes_and_scripts", "Detected Svelte scoped class or __svelte runtime marker")

    # --- 2. Backend Frameworks (STRICT: Only HTTP Headers, Server Cookies, or Server Form Tokens!) ---
    x_powered = headers.get("x-powered-by", "")
    server_hdr = headers.get("server", "")

    if "express" in x_powered.lower():
        add_tech("Node.js (Express)", "Backend Runtime", 0.98, "OBSERVED", "http_response_headers", f"X-Powered-By: {x_powered}")
    elif "connect.sid" in cookie_names:
        add_tech("Node.js (Connect/Express)", "Backend Runtime", 0.90, "OBSERVED", "http_set_cookie", "Observed connect.sid session cookie")

    if "jsessionid" in cookie_names or "x-application-context" in headers:
        detail = "Observed JSESSIONID servlet cookie" if "jsessionid" in cookie_names else "Observed X-Application-Context header"
        add_tech("Java / Spring / Jakarta Servlet", "Backend Runtime", 0.95, "OBSERVED", "http_headers_or_cookies", detail)

    if "php" in x_powered.lower() or "phpsessid" in cookie_names:
        add_tech("PHP", "Backend Runtime", 0.97, "OBSERVED", "http_headers_or_cookies", f"Observed PHP indicator ({x_powered or 'PHPSESSID cookie'})")
    if "laravel_session" in cookie_names or ("xsrf-token" in cookie_names and "laravel" in html_low):
        add_tech("Laravel (PHP)", "Backend Runtime", 0.96, "OBSERVED", "http_set_cookie", "Observed laravel_session cookie")

    if "csrfmiddlewaretoken" in html_low or ("csrftoken" in cookie_names and "sessionid" in cookie_names):
        add_tech("Python (Django)", "Backend Runtime", 0.95, "OBSERVED", "form_token_and_cookies", "Observed Django csrfmiddlewaretoken / csrftoken")
    elif any(s in server_hdr.lower() for s in ("uvicorn", "hypercorn", "daphne", "werkzeug", "gunicorn")):
        add_tech("Python ASGI/WSGI Server", "Backend Runtime", 0.94, "OBSERVED", "http_response_headers", f"Server header: {server_hdr}")

    if "_rails_session" in cookie_names or "phusion passenger" in server_hdr.lower() or "x-runtime" in headers and "x-request-id" in headers and "_session" in " ".join(cookie_names):
        add_tech("Ruby on Rails", "Backend Runtime", 0.91, "OBSERVED", "http_headers_or_cookies", "Observed Rails session cookie or Passenger server header")

    if "asp.net" in x_powered.lower() or "x-aspnet-version" in headers or "asp.net_sessionid" in cookie_names or "__viewstate" in html_low:
        add_tech("ASP.NET / .NET", "Backend Runtime", 0.97, "OBSERVED", "http_headers_or_dom", "Observed ASP.NET header, session cookie, or __VIEWSTATE")

    # --- 3. CMS & E-Commerce Platforms ---
    if "/wp-content/" in html_low or "/wp-includes/" in html_low or "wordpress" in generator:
        add_tech("WordPress", "CMS", 0.99, "OBSERVED", "asset_paths_or_generator", "Detected /wp-content/, /wp-includes/, or WordPress meta generator")
    if "woocommerce" in html_low or "wc-blocks" in styles_joined:
        add_tech("WooCommerce", "E-Commerce", 0.96, "OBSERVED", "html_and_stylesheets", "Detected WooCommerce storefront assets")
    if "cdn.shopify.com" in html_low or "shopify.theme" in inline_joined or "x-shopid" in headers:
        add_tech("Shopify", "E-Commerce", 0.99, "OBSERVED", "headers_and_cdn_assets", "Detected cdn.shopify.com or X-ShopId header")
    if "webflow" in html_low and ("data-wf-site" in html_low or "website-files.com" in scripts_joined):
        add_tech("Webflow", "CMS", 0.97, "OBSERVED", "dom_attributes_and_cdn", "Detected data-wf-site or website-files.com assets")
    if "wixstatic.com" in html_low or "x-wix-request-id" in headers:
        add_tech("Wix", "CMS", 0.98, "OBSERVED", "headers_or_assets", "Detected wixstatic.com or X-Wix-Request-Id")
    if "squarespace" in html_low and "static1.squarespace.com" in html_low:
        add_tech("Squarespace", "CMS", 0.97, "OBSERVED", "cdn_assets", "Detected static1.squarespace.com assets")
    if "mediawiki" in generator or "mw.config" in inline_joined or "/w/load.php" in html_low:
        add_tech("MediaWiki", "CMS", 0.99, "OBSERVED", "generator_or_loader", "Detected MediaWiki generator or /w/load.php")
    if "drupal" in generator or "x-generator" in headers and "drupal" in headers.get("x-generator", "").lower() or "drupal.settings" in inline_joined:
        add_tech("Drupal", "CMS", 0.97, "OBSERVED", "headers_or_generator", "Detected Drupal generator or Drupal.settings")
    if "joomla" in generator:
        add_tech("Joomla", "CMS", 0.97, "OBSERVED", "meta_generator", "Detected Joomla meta generator tag")

    # --- 4. JS Libraries, CSS Frameworks, Analytics, Payments & Auth ---
    if "jquery" in scripts_joined:
        add_tech("jQuery", "JavaScript Library", 0.95, "OBSERVED", "script_src", "Detected jquery script asset")
    if "bootstrap" in styles_joined or "bootstrap" in scripts_joined:
        add_tech("Bootstrap", "CSS Framework", 0.94, "OBSERVED", "stylesheet_or_script", "Detected Bootstrap CSS/JS reference")
    if re.search(r'class=["\'][^"\']*(flex |grid |px-\d|py-\d|text-slate-|bg-white)', html_low):
        add_tech("Utility-First CSS (Tailwind-compatible)", "CSS Framework", 0.78, "INFERRED", "dom_class_patterns", "Inferred from utility-first responsive class tokens in HTML")

    if "googletagmanager.com/gtm.js" in html_low or "googletagmanager.com" in scripts_joined:
        add_tech("Google Tag Manager", "Tag Manager", 0.99, "OBSERVED", "script_src", "Detected googletagmanager.com/gtm.js")
    if "googletagmanager.com/gtag/js" in html_low or "google-analytics.com" in scripts_joined:
        add_tech("Google Analytics", "Analytics", 0.98, "OBSERVED", "script_src", "Detected Google Analytics gtag/analytics script")
    if "plausible.io" in scripts_joined:
        add_tech("Plausible Analytics", "Analytics", 0.98, "OBSERVED", "script_src", "Detected plausible.io script")
    if "posthog" in scripts_joined or "posthog" in inline_joined:
        add_tech("PostHog", "Analytics", 0.93, "OBSERVED", "script_or_inline", "Detected PostHog SDK reference")

    if "js.stripe.com" in scripts_joined or "stripe.com" in html_low:
        add_tech("Stripe", "Payment Integration", 0.98, "OBSERVED", "script_src", "Detected js.stripe.com payment SDK")
    if "checkout.razorpay.com" in scripts_joined or "razorpay" in inline_joined:
        add_tech("Razorpay", "Payment Integration", 0.98, "OBSERVED", "script_src", "Detected checkout.razorpay.com SDK")
    if "paypal.com/sdk/js" in scripts_joined:
        add_tech("PayPal", "Payment Integration", 0.98, "OBSERVED", "script_src", "Detected PayPal JS SDK")

    if "auth0.com" in scripts_joined or "auth0" in inline_joined:
        add_tech("Auth0", "Authentication Provider", 0.94, "OBSERVED", "script_or_config", "Detected Auth0 SDK/domain reference")
    if "clerk." in scripts_joined or "__clerk" in inline_joined:
        add_tech("Clerk", "Authentication Provider", 0.95, "OBSERVED", "script_or_config", "Detected Clerk authentication SDK")
    if "firebaseauth" in scripts_joined or "firebaseapp.com" in html_low:
        add_tech("Firebase Auth / SDK", "Authentication Provider", 0.93, "OBSERVED", "script_or_config", "Detected Firebase SDK / firebaseapp.com")

    return findings


def inspect_dns_and_hosting(
    bundle: CrawlBundle,
    tls_info: Optional[Dict[str, Any]],
) -> Dict[str, Any]:
    """Collects DNS records (A, AAAA, CNAME, NS, MX, TXT), TLS cert details, CDN, and edge headers."""
    host = bundle.final_target.hostname
    dns_records: Dict[str, List[str]] = {
        "A": list(bundle.final_target.ipv4_addresses),
        "AAAA": list(bundle.final_target.ipv6_addresses),
        "CNAME": [],
        "NS": [],
        "MX": [],
        "TXT": [],
    }

    # Query authoritative/recursive DNS records unless host is an IP literal
    is_ip_literal = False
    try:
        import ipaddress
        ipaddress.ip_address(host)
        is_ip_literal = True
    except ValueError:
        pass

    if not is_ip_literal and not host.endswith(".localhost") and host != "localhost":
        resolver = dns.resolver.Resolver()
        resolver.lifetime = 3.0
        resolver.timeout = 1.5
        for rtype in ("CNAME", "NS", "MX", "TXT"):
            try:
                answers = resolver.resolve(host, rtype)
                dns_records[rtype] = [r.to_text().strip('"')[:220] for r in answers][:10]
            except Exception:
                pass

    headers = bundle.entry_headers
    cnames_low = " ".join(dns_records["CNAME"]).lower()
    ns_low = " ".join(dns_records["NS"]).lower()
    server_hdr = headers.get("server", "")
    via_hdr = headers.get("via", "")

    cdn_provider: Optional[str] = None
    cdn_evidence: List[Dict[str, str]] = []
    hosting_indicators: List[Dict[str, str]] = []

    if "cf-ray" in headers or "cloudflare" in server_hdr.lower() or "cloudflare" in ns_low:
        cdn_provider = "Cloudflare"
        cdn_evidence.append({"source": "http_headers_or_ns", "detail": f"cf-ray={headers.get('cf-ray', 'n/a')} / server={server_hdr}"})
    elif "x-amz-cf-id" in headers or "cloudfront" in via_hdr.lower() or "cloudfront.net" in cnames_low:
        cdn_provider = "AWS CloudFront"
        cdn_evidence.append({"source": "http_headers_or_cname", "detail": f"Via={via_hdr} / X-Amz-Cf-Id present"})
    elif "x-vercel-id" in headers or "vercel" in server_hdr.lower() or "vercel-dns.com" in cnames_low:
        cdn_provider = "Vercel Edge Network"
        cdn_evidence.append({"source": "http_headers", "detail": f"x-vercel-id / Server={server_hdr}"})
        hosting_indicators.append({"provider": "Vercel", "evidence": "x-vercel-id response header"})
    elif "x-nf-request-id" in headers or "netlify" in server_hdr.lower():
        cdn_provider = "Netlify Edge"
        cdn_evidence.append({"source": "http_headers", "detail": f"x-nf-request-id / Server={server_hdr}"})
        hosting_indicators.append({"provider": "Netlify", "evidence": "Netlify response headers"})
    elif "x-served-by" in headers and "cache-" in headers.get("x-served-by", "").lower() or "fastly" in via_hdr.lower():
        cdn_provider = "Fastly CDN"
        cdn_evidence.append({"source": "http_headers", "detail": f"x-served-by={headers.get('x-served-by', '')}"})
    elif "akamai" in server_hdr.lower() or "akamaiedge.net" in cnames_low or "edgekey.net" in cnames_low:
        cdn_provider = "Akamai"
        cdn_evidence.append({"source": "cname_or_headers", "detail": "Akamai CNAME or edge server header"})

    if "github.io" in cnames_low or server_hdr.lower() == "github.com":
        hosting_indicators.append({"provider": "GitHub Pages", "evidence": "GitHub.com server header / CNAME"})
    if "amazonaws.com" in cnames_low or "awselb" in server_hdr.lower() or "amazons3" in server_hdr.lower():
        hosting_indicators.append({"provider": "Amazon Web Services (AWS)", "evidence": "AWS CNAME or ELB/S3 Server header"})
    if "azurewebsites.net" in cnames_low or "azurefd.net" in cnames_low:
        hosting_indicators.append({"provider": "Microsoft Azure", "evidence": "Azure CNAME record"})
    if "ghs.googlehosted.com" in cnames_low or "gws" in server_hdr.lower() or "google frontend" in server_hdr.lower():
        hosting_indicators.append({"provider": "Google Cloud / Google Infrastructure", "evidence": f"Server={server_hdr} / Google CNAME"})

    reverse_proxy: Optional[str] = None
    for proxy_kw, label in (
        ("nginx", "Nginx"),
        ("openresty", "OpenResty (Nginx)"),
        ("envoy", "Envoy Proxy"),
        ("caddy", "Caddy"),
        ("haproxy", "HAProxy"),
        ("apache", "Apache HTTP Server"),
        ("iis", "Microsoft IIS"),
    ):
        if proxy_kw in server_hdr.lower() or proxy_kw in via_hdr.lower():
            reverse_proxy = label
            break

    # Parse X.509 certificate details if HTTPS
    cert_summary: Dict[str, Any] = {
        "https_enabled": bundle.final_target.scheme == "https",
        "valid": False,
        "tls_version": None,
        "cipher_suite": None,
        "issuer": None,
        "subject": None,
        "not_after": None,
        "days_until_expiry": None,
    }
    if tls_info:
        cert_summary["valid"] = bool(tls_info.get("valid"))
        cert_summary["tls_version"] = tls_info.get("tls_version")
        cert_summary["cipher_suite"] = tls_info.get("cipher_suite")
        if tls_info.get("error"):
            cert_summary["error"] = tls_info["error"]
        der_bytes = tls_info.get("der_bytes")
        if der_bytes:
            try:
                parsed_cert = x509.load_der_x509_certificate(der_bytes)
                cert_summary["issuer"] = parsed_cert.issuer.rfc4514_string()
                cert_summary["subject"] = parsed_cert.subject.rfc4514_string()
                exp_dt = parsed_cert.not_valid_after_utc
                cert_summary["not_after"] = exp_dt.isoformat()
                delta = exp_dt - datetime.datetime.now(datetime.timezone.utc)
                cert_summary["days_until_expiry"] = delta.days
            except Exception:
                pass

    return {
        "hostname": host,
        "resolved_ips": bundle.final_target.resolved_ips,
        "dns_records": dns_records,
        "http_protocol": bundle.http_version,
        "server_header": server_hdr or None,
        "via_header": via_hdr or None,
        "cdn_detected": cdn_provider is not None,
        "cdn_provider": cdn_provider,
        "cdn_evidence": cdn_evidence,
        "reverse_proxy": reverse_proxy,
        "hosting_indicators": hosting_indicators,
        "compression": headers.get("content-encoding") or "none",
        "cache_control": headers.get("cache-control"),
        "etag_present": "etag" in headers,
        "age_header": headers.get("age"),
        "tls_certificate": cert_summary,
        "origin_server_spec_note": (
            "Internal origin compute/RAM/database sizing cannot be observed from public DNS or HTTP headers and remains UNKNOWN."
        ),
    }


def analyze_performance(
    bundle: CrawlBundle,
    *,
    allow_loopback_for_test: bool = False,
    enable_lighthouse: bool = False,
) -> Dict[str, Any]:
    """Collects socket-level timings, sampled asset byte weights, caching, and optional real Lighthouse CWV."""
    js_bytes_sampled = 0
    css_bytes_sampled = 0
    img_bytes_sampled = 0
    sampled_assets_count = 0

    def sample_asset_sizes(urls: List[str], limit: int) -> int:
        nonlocal sampled_assets_count
        total = 0
        with httpx.Client(timeout=3.5, follow_redirects=False) as client:
            for asset_url in urls[:limit]:
                try:
                    vt = validate_and_resolve_url(asset_url, allow_loopback_for_test=allow_loopback_for_test)
                    head_resp = client.head(vt.normalized_url)
                    clen = head_resp.headers.get("content-length")
                    if clen and clen.isdigit():
                        total += int(clen)
                        sampled_assets_count += 1
                except Exception:
                    continue
        return total

    js_bytes_sampled = sample_asset_sizes(bundle.script_srcs, 6)
    css_bytes_sampled = sample_asset_sizes(bundle.stylesheet_hrefs, 4)
    img_bytes_sampled = sample_asset_sizes(bundle.image_srcs, 6)

    entry_page = bundle.pages[0]
    headers = bundle.entry_headers
    compression = headers.get("content-encoding") or "none"
    cache_ctrl = headers.get("cache-control") or ""

    # Optional real Lighthouse execution (never fabricates CWV if CLI is unavailable!)
    lighthouse_data: Optional[Dict[str, Any]] = None
    lighthouse_bin = shutil.which("lighthouse")
    if enable_lighthouse and lighthouse_bin and not allow_loopback_for_test:
        try:
            proc = subprocess.run(
                [
                    lighthouse_bin,
                    bundle.final_target.normalized_url,
                    "--quiet",
                    "--chrome-flags=--headless --no-sandbox --disable-gpu",
                    "--output=json",
                    "--only-categories=performance,accessibility,best-practices,seo",
                ],
                capture_output=True,
                text=True,
                timeout=35,
                check=False,
            )
            if proc.returncode == 0 and proc.stdout.strip().startswith("{"):
                lh = json.loads(proc.stdout)
                cats = lh.get("categories", {})
                audits = lh.get("audits", {})
                lighthouse_data = {
                    "available": True,
                    "performance_score": round((cats.get("performance", {}).get("score") or 0) * 100),
                    "accessibility_score": round((cats.get("accessibility", {}).get("score") or 0) * 100),
                    "best_practices_score": round((cats.get("best-practices", {}).get("score") or 0) * 100),
                    "seo_score": round((cats.get("seo", {}).get("score") or 0) * 100),
                    "lcp_ms": audits.get("largest-contentful-paint", {}).get("numericValue"),
                    "fcp_ms": audits.get("first-contentful-paint", {}).get("numericValue"),
                    "cls": audits.get("cumulative-layout-shift", {}).get("numericValue"),
                    "tbt_ms": audits.get("total-blocking-time", {}).get("numericValue"),
                    "speed_index_ms": audits.get("speed-index", {}).get("numericValue"),
                }
        except Exception:
            lighthouse_data = None

    return {
        "measurement_environment": "MEGHASTRA Python 3.12 Socket + HTTPX Instrumentation (Passive Single-Location Probe)",
        "dns_lookup_ms": bundle.initial_target.dns_lookup_ms,
        "tcp_connect_ms": bundle.tcp_connect_ms,
        "tls_handshake_ms": bundle.tls_handshake_ms,
        "ttfb_ms": bundle.ttfb_ms,
        "total_response_ms": bundle.total_entry_ms,
        "html_transfer_bytes": entry_page.html_bytes,
        "script_count": entry_page.script_count,
        "stylesheet_count": entry_page.stylesheet_count,
        "image_count": entry_page.image_count,
        "total_resource_references": entry_page.script_count + entry_page.stylesheet_count + entry_page.image_count,
        "sampled_js_bytes": js_bytes_sampled,
        "sampled_css_bytes": css_bytes_sampled,
        "sampled_image_bytes": img_bytes_sampled,
        "sampled_assets_count": sampled_assets_count,
        "compression_enabled": compression.lower() not in {"none", "identity", ""},
        "compression_encoding": compression,
        "cache_control_header": cache_ctrl or None,
        "caching_configured": bool(cache_ctrl and "no-store" not in cache_ctrl.lower()),
        "lighthouse": lighthouse_data
        or {
            "available": False,
            "reason": "Lighthouse browser run not executed; Core Web Vitals (LCP/CLS/TBT) remain UNKNOWN rather than fabricated.",
        },
    }


def audit_passive_security(
    bundle: CrawlBundle,
    tls_info: Optional[Dict[str, Any]],
) -> Dict[str, Any]:
    """Performs strictly passive HTTP security header, cookie flag, TLS, and mixed-content inspection."""
    headers = bundle.entry_headers
    is_https = bundle.final_target.scheme == "https"
    tls_valid = bool(tls_info and tls_info.get("valid")) if is_https else False

    hsts = headers.get("strict-transport-security")
    csp = headers.get("content-security-policy")
    x_cto = headers.get("x-content-type-options")
    referrer = headers.get("referrer-policy")
    permissions = headers.get("permissions-policy")
    x_frame = headers.get("x-frame-options")

    # Mixed content passive check on HTTPS pages
    mixed_assets: List[str] = []
    if is_https:
        for asset in bundle.script_srcs + bundle.stylesheet_hrefs + bundle.image_srcs:
            if asset.lower().startswith("http://"):
                mixed_assets.append(asset[:180])

    insecure_cookies = [
        c["name"]
        for c in bundle.entry_cookies
        if (is_https and not c["secure"]) or not c["httpOnly"]
    ]

    missing_headers: List[str] = []
    if is_https and not hsts:
        missing_headers.append("Strict-Transport-Security")
    if not csp:
        missing_headers.append("Content-Security-Policy")
    if not x_cto or "nosniff" not in x_cto.lower():
        missing_headers.append("X-Content-Type-Options: nosniff")
    if not referrer:
        missing_headers.append("Referrer-Policy")
    if not permissions:
        missing_headers.append("Permissions-Policy")

    # Objective passive header score (explicitly NOT claiming application security from HTTPS alone!)
    checks_passed = sum(
        [
            1 if is_https else 0,
            1 if tls_valid else 0,
            1 if hsts else 0,
            1 if csp else 0,
            1 if (x_cto and "nosniff" in x_cto.lower()) else 0,
            1 if referrer else 0,
            1 if permissions else 0,
            1 if not mixed_assets else 0,
        ]
    )
    passive_posture_pct = round((checks_passed / 8.0) * 100)

    return {
        "audit_methodology": "PASSIVE_HEADER_AND_TLS_INSPECTION_ONLY",
        "https_available": is_https,
        "redirected_to_https": bundle.initial_target.scheme == "http" and is_https,
        "tls_certificate_valid": tls_valid,
        "hsts_present": bool(hsts),
        "hsts_value": hsts,
        "csp_present": bool(csp),
        "csp_excerpt": csp[:240] if csp else None,
        "x_content_type_options_nosniff": bool(x_cto and "nosniff" in x_cto.lower()),
        "referrer_policy_present": bool(referrer),
        "referrer_policy_value": referrer,
        "permissions_policy_present": bool(permissions),
        "x_frame_options_value": x_frame,
        "observed_cookies": bundle.entry_cookies,
        "cookies_missing_secure_or_httponly": insecure_cookies,
        "mixed_content_detected": len(mixed_assets) > 0,
        "mixed_content_examples": mixed_assets[:10],
        "missing_recommended_headers": missing_headers,
        "passive_header_hygiene_pct": passive_posture_pct,
        "security_disclaimer": (
            "HTTPS alone does not make an application secure. This passive audit inspects transport and HTTP response headers only; internal IAM, WAF rules, and code vulnerabilities are UNKNOWN."
        ),
    }
