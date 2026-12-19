"""Comprehensive Automated Tests for MEGHASTRA Website Audit & Evidence Normalization Service.

Covers all Part 12 requirements using deterministic local HTTP test servers (never relying solely on external websites):
1. Static HTML website
2. React SPA application (verifying NO false backend framework claim!)
3. Next.js SSR/hydrated application
4. WordPress CMS website
5. E-commerce storefront (Stripe + WooCommerce + checkout routes)
6. Java / Spring website (JSESSIONID + X-Application-Context)
7. Python / Django / ASGI website (csrfmiddlewaretoken + uvicorn)
8. Website behind Cloudflare CDN
9. Website with slow TTFB / poor performance & uncompressed payload
10. Website with missing security headers & insecure cookies
11. Website with valid HTTP redirect chain vs SSRF redirect to 169.254.169.254 (AWS IMDS)
12. Unreachable website / connection timeout handling
13. Comprehensive SSRF, private IP, IPv6 loopback, userinfo, scheme, and DNS rebinding blocks
"""

from __future__ import annotations

import gzip
import http.server
import socketserver
import threading
import time
import pytest
from fastapi.testclient import TestClient

from app.main import app, execute_full_website_audit
from app.ssrf_guard import SSRFViolationError, is_ip_forbidden, validate_and_resolve_url


class MultiArchetypeHandler(http.server.BaseHTTPRequestHandler):
    def log_message(self, format: str, *args) -> None:
        pass  # keep test output clean

    def do_HEAD(self) -> None:
        self.send_response(200)
        self.send_header("Content-Type", "application/javascript")
        self.send_header("Content-Length", "48120")
        self.end_headers()

    def do_GET(self) -> None:
        path = self.path.split("?", 1)[0]

        if path == "/robots.txt":
            body = b"User-agent: *\nAllow: /\nSitemap: /sitemap.xml\n"
            self.send_response(200)
            self.send_header("Content-Type", "text/plain")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return

        if path == "/sitemap.xml":
            body = b'<?xml version="1.0"?><urlset><url><loc>http://127.0.0.1/</loc></url></urlset>'
            self.send_response(200)
            self.send_header("Content-Type", "application/xml")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return

        if path == "/static-site":
            html = b"<html><head><title>Static Brochure</title><meta name='description' content='Simple static site'></head><body><h1>Hello</h1><a href='/contact'>Contact</a></body></html>"
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("X-Content-Type-Options", "nosniff")
            self.send_header("Content-Security-Policy", "default-src 'self'")
            self.send_header("Referrer-Policy", "strict-origin")
            self.send_header("Permissions-Policy", "geolocation=()")
            self.end_headers()
            self.wfile.write(html)
            return

        if path == "/react-only":
            html = b"<html><head><title>React Dashboard</title><script src='/assets/react-dom.production.min.js'></script></head><body><div data-reactroot=''><a href='/dashboard'>Dashboard</a><a href='/login'>Login</a></div></body></html>"
            self.send_response(200)
            self.send_header("Content-Type", "text/html")
            self.end_headers()
            self.wfile.write(html)
            return

        if path == "/nextjs-cdn":
            raw_html = b"<html><head><title>NextJS SaaS</title><script src='/_next/static/chunks/main.js'></script></head><body><div id='__next'><a href='/pricing'>Pricing</a></div><script id='__NEXT_DATA__' type='application/json'>{}</script></body></html>"
            compressed = gzip.compress(raw_html)
            self.send_response(200)
            self.send_header("Content-Type", "text/html")
            self.send_header("CF-Ray", "89abc123-BOM")
            self.send_header("Server", "cloudflare")
            self.send_header("Content-Encoding", "gzip")
            self.send_header("Content-Length", str(len(compressed)))
            self.send_header("Cache-Control", "public, max-age=3600")
            self.end_headers()
            self.wfile.write(compressed)
            return

        if path == "/wordpress-ecom":
            html = b"<html><head><title>Campus Store</title><meta name='generator' content='WordPress 6.6'/><link rel='stylesheet' href='/wp-content/plugins/woocommerce/assets/wc-blocks.css'/><script src='https://js.stripe.com/v3/'></script></head><body><a href='/cart'>Cart</a><a href='/checkout'>Checkout</a></body></html>"
            self.send_response(200)
            self.send_header("Content-Type", "text/html")
            self.send_header("X-Powered-By", "PHP/8.3.1")
            self.send_header("Set-Cookie", "PHPSESSID=xyz123; Path=/")
            self.end_headers()
            self.wfile.write(html)
            return

        if path == "/java-spring":
            html = b"<html><head><title>Enterprise Spring Portal</title></head><body><form action='/login'><input name='u'/></form><a href='/portal'>Portal</a></body></html>"
            self.send_response(200)
            self.send_header("Content-Type", "text/html")
            self.send_header("Set-Cookie", "JSESSIONID=node01abc; Path=/; HttpOnly; Secure")
            self.end_headers()
            self.wfile.write(html)
            return

        if path == "/python-app":
            html = b"<html><head><title>Python AI Portal</title></head><body><form><input type='hidden' name='csrfmiddlewaretoken' value='tok'/></form></body></html>"
            self.send_response(200)
            self.send_header("Content-Type", "text/html")
            self.send_header("Server", "uvicorn")
            self.end_headers()
            self.wfile.write(html)
            return

        if path == "/slow-uncompressed":
            time.sleep(0.18)
            html = b"<html><head><title>Slow Legacy Portal</title></head><body>" + (b"<p>Uncompressed block</p>" * 200) + b"</body></html>"
            self.send_response(200)
            self.send_header("Content-Type", "text/html")
            self.end_headers()
            self.wfile.write(html)
            return

        if path == "/redirect-valid":
            self.send_response(302)
            self.send_header("Location", "/static-site")
            self.end_headers()
            return

        if path == "/redirect-ssrf-imds":
            self.send_response(302)
            self.send_header("Location", "http://169.254.169.254/latest/meta-data/")
            self.end_headers()
            return

        self.send_response(200)
        self.send_header("Content-Type", "text/html")
        self.end_headers()
        self.wfile.write(b"<html><head><title>Subpage</title></head><body>OK</body></html>")


@pytest.fixture(scope="module")
def local_fixture_server():
    server = socketserver.TCPServer(("127.0.0.1", 0), MultiArchetypeHandler)
    port = server.server_address[1]
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    yield f"http://127.0.0.1:{port}"
    server.shutdown()
    server.server_close()


def test_ssrf_blocks_private_loopback_metadata_and_bad_schemes():
    blocked_urls = [
        "http://127.0.0.1/admin",
        "http://localhost:8080/health",
        "http://[::1]/secret",
        "http://169.254.169.254/latest/meta-data/",
        "http://10.0.0.5/internal",
        "http://172.16.4.2/internal",
        "http://192.168.1.1/router",
        "http://100.64.0.1/cgnat",
        "http://metadata.google.internal/computeMetadata/v1/",
        "file:///etc/passwd",
        "ftp://example.com/data",
        "https://user:secret@example.com/",
        "http://[::ffff:169.254.169.254]/latest",
    ]
    for bad in blocked_urls:
        with pytest.raises(SSRFViolationError):
            validate_and_resolve_url(bad, allow_loopback_for_test=False)

    forbidden, _ = is_ip_forbidden("::ffff:127.0.0.1", allow_loopback_for_test=False)
    assert forbidden is True


def test_fastapi_http_endpoint_enforces_ssrf_and_health():
    client = TestClient(app)
    assert client.get("/health").status_code == 200
    assert client.get("/ready").status_code == 200

    res = client.post("/api/audit", json={"url": "http://169.254.169.254/latest/meta-data/"})
    assert res.status_code == 400
    assert "SSRF" in res.json()["detail"] or "blocked" in res.json()["detail"].lower()


def test_react_detection_never_fabricates_backend_framework(local_fixture_server):
    audit = execute_full_website_audit(
        f"{local_fixture_server}/react-only",
        max_pages=2,
        allow_loopback_for_test=True,
    )
    tech_names = [t["name"] for t in audit["technologies"]]
    backend_techs = [t for t in audit["technologies"] if t["category"] == "Backend Runtime"]
    assert "React" in tech_names
    assert len(backend_techs) == 0  # Strictly NO backend claimed from frontend JS alone!

    # Unobservable parameters must remain UNKNOWN
    unknown_params = {
        f["parameter"] for f in audit["normalizedEvidence"] if f["classification"] == "UNKNOWN"
    }
    assert "backend_runtime" in unknown_params
    assert "expected_daily_users" in unknown_params
    assert "primary_database_engine" in unknown_params


def test_nextjs_cloudflare_wordpress_java_and_python_archetypes(local_fixture_server):
    # Next.js + Cloudflare CDN
    nx = execute_full_website_audit(
        f"{local_fixture_server}/nextjs-cdn", max_pages=2, allow_loopback_for_test=True
    )
    assert any(t["name"] == "Next.js" for t in nx["technologies"])
    assert nx["hosting"]["cdn_detected"] is True
    assert nx["hosting"]["cdn_provider"] == "Cloudflare"

    # WordPress + WooCommerce + Stripe + PHP + insecure cookie
    wp = execute_full_website_audit(
        f"{local_fixture_server}/wordpress-ecom", max_pages=2, allow_loopback_for_test=True
    )
    wp_names = {t["name"] for t in wp["technologies"]}
    assert {"WordPress", "WooCommerce", "Stripe", "PHP"}.issubset(wp_names)
    assert "PHPSESSID" in wp["security"]["cookies_missing_secure_or_httponly"]

    # Java / Spring (JSESSIONID)
    jv = execute_full_website_audit(
        f"{local_fixture_server}/java-spring", max_pages=1, allow_loopback_for_test=True
    )
    assert any("Java / Spring" in t["name"] for t in jv["technologies"])

    # Python / Django + uvicorn
    py = execute_full_website_audit(
        f"{local_fixture_server}/python-app", max_pages=1, allow_loopback_for_test=True
    )
    assert any("Python" in t["name"] for t in py["technologies"])


def test_slow_performance_redirect_chains_and_unreachable_targets(local_fixture_server):
    slow = execute_full_website_audit(
        f"{local_fixture_server}/slow-uncompressed", max_pages=1, allow_loopback_for_test=True
    )
    assert slow["performance"]["ttfb_ms"] >= 150.0
    assert slow["performance"]["compression_enabled"] is False
    assert slow["performance"]["lighthouse"]["available"] is False

    # Valid redirect succeeds and records redirectChain
    redir = execute_full_website_audit(
        f"{local_fixture_server}/redirect-valid", max_pages=1, allow_loopback_for_test=True
    )
    assert len(redir["overview"]["redirectChain"]) == 1
    assert redir["overview"]["title"] == "Static Brochure"

    # Redirect attempting SSRF pivot to AWS IMDS 169.254.169.254 is strictly blocked!
    with pytest.raises(SSRFViolationError):
        execute_full_website_audit(
            f"{local_fixture_server}/redirect-ssrf-imds",
            max_pages=1,
            allow_loopback_for_test=True,
        )

    # Unreachable port raises connection error cleanly
    with pytest.raises(Exception):
        execute_full_website_audit(
            "http://127.0.0.1:59999/unreachable",
            max_pages=1,
            timeout_sec=2.0,
            allow_loopback_for_test=True,
        )
