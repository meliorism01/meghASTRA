"""Bounded, SSRF-Safe Website Crawler with Socket Timing & Redirect Re-Validation."""

from __future__ import annotations

import ssl
import socket
import time
from collections import deque
from dataclasses import dataclass, field
from typing import Any, Dict, List, Optional, Set, Tuple
from urllib.parse import urljoin, urlparse

import certifi
import httpx
from bs4 import BeautifulSoup

from .ssrf_guard import (
    SSRFViolationError,
    ValidatedTarget,
    is_ip_forbidden,
    validate_and_resolve_url,
    validate_redirect_target,
)

MAX_HTML_BYTES = 2 * 1024 * 1024  # 2 MiB hard cap per HTML document
MAX_AUX_BYTES = 256 * 1024        # 256 KiB cap for robots.txt / sitemap.xml
MAX_REDIRECTS = 5
SAFE_HTML_CONTENT_TYPES = (
    "text/html",
    "application/xhtml+xml",
    "text/plain",
    "application/xml",
    "text/xml",
)

IMPORTANT_ROUTE_KEYWORDS = (
    "login", "signin", "signup", "register", "auth", "pricing", "plans",
    "checkout", "cart", "shop", "product", "products", "catalog",
    "dashboard", "portal", "app", "api", "docs", "documentation",
    "courses", "admissions", "exam", "student", "faculty", "blog", "contact",
)


@dataclass
class CrawledPageRecord:
    url: str
    final_url: str
    depth: int
    status_code: int
    title: str
    meta_description: str
    canonical_url: Optional[str]
    html_bytes: int
    response_time_ms: float
    ttfb_ms: float
    content_type: str
    redirect_chain: List[str] = field(default_factory=list)
    internal_links_count: int = 0
    external_links_count: int = 0
    script_count: int = 0
    stylesheet_count: int = 0
    image_count: int = 0
    form_count: int = 0
    iframe_count: int = 0


@dataclass
class CrawlBundle:
    initial_target: ValidatedTarget
    final_target: ValidatedTarget
    entry_headers: Dict[str, str]
    entry_cookies: List[Dict[str, Any]]
    entry_html: str
    http_version: str
    redirect_chain: List[str]
    pages: List[CrawledPageRecord]
    internal_links: List[str]
    external_links: List[str]
    important_routes: List[str]
    script_srcs: List[str]
    inline_script_samples: List[str]
    stylesheet_hrefs: List[str]
    image_srcs: List[str]
    meta_tags: Dict[str, str]
    robots_txt_present: bool
    robots_txt_excerpt: Optional[str]
    sitemap_present: bool
    sitemap_url: Optional[str]
    tcp_connect_ms: float
    tls_handshake_ms: Optional[float]
    ttfb_ms: float
    total_entry_ms: float


def measure_tcp_and_tls_timings(
    hostname: str,
    port: int,
    use_tls: bool,
    allow_loopback_for_test: bool = False,
    timeout_sec: float = 6.0,
) -> Tuple[float, Optional[float], Optional[Dict[str, Any]]]:
    """Measures actual socket TCP connect duration, TLS handshake duration, and X.509 cert metadata."""
    # Re-resolve right before socket connect to guard against DNS rebinding
    infos = socket.getaddrinfo(hostname, port, type=socket.SOCK_STREAM)
    candidates: List[Tuple[int, str]] = []
    seen_ips: Set[str] = set()
    for fam, _, _, _, sockaddr in infos:
        candidate_ip = sockaddr[0].split("%", 1)[0]
        if candidate_ip in seen_ips:
            continue
        forbidden, _ = is_ip_forbidden(candidate_ip, allow_loopback_for_test)
        if not forbidden:
            seen_ips.add(candidate_ip)
            candidates.append((fam, candidate_ip))

    if not candidates:
        raise SSRFViolationError(f"DNS rebinding guard blocked connection to '{hostname}'.")

    # Prefer IPv4 first to avoid IPv6 unreachable timeouts on IPv4-only networks, falling back to IPv6
    candidates.sort(key=lambda item: 0 if item[0] == socket.AF_INET else 1)

    for selected_family, selected_ip in candidates:
        t_tcp_start = time.perf_counter()
        raw_sock = socket.socket(selected_family, socket.SOCK_STREAM)
        raw_sock.settimeout(timeout_sec)
        try:
            raw_sock.connect((selected_ip, port))
            tcp_ms = round((time.perf_counter() - t_tcp_start) * 1000.0, 2)

            if not use_tls:
                return tcp_ms, None, None

            try:
                ctx = ssl.create_default_context(cafile=certifi.where())
            except Exception:
                ctx = ssl.create_default_context()

            t_tls_start = time.perf_counter()
            with ctx.wrap_socket(raw_sock, server_hostname=hostname) as tls_sock:
                tls_ms = round((time.perf_counter() - t_tls_start) * 1000.0, 2)
                der_cert = tls_sock.getpeercert(binary_form=True)
                cert_dict = tls_sock.getpeercert()
                cipher = tls_sock.cipher()
                tls_version = tls_sock.version()
                return tcp_ms, tls_ms, {
                    "valid": True,
                    "tls_version": tls_version,
                    "cipher_suite": cipher[0] if cipher else None,
                    "peercert": cert_dict,
                    "der_bytes": der_cert,
                }
        except ssl.SSLCertVerificationError as ssl_err:
            return tcp_ms if "tcp_ms" in locals() else 0.0, None, {
                "valid": False,
                "error": str(ssl_err),
                "tls_version": None,
                "cipher_suite": None,
                "peercert": None,
                "der_bytes": None,
            }
        except Exception:
            continue
        finally:
            try:
                raw_sock.close()
            except Exception:
                pass

    return 0.0, None, None


def fetch_url_safely(
    client: httpx.Client,
    url: str,
    *,
    max_bytes: int = MAX_HTML_BYTES,
    allow_loopback_for_test: bool = False,
) -> Tuple[ValidatedTarget, httpx.Response, bytes, float, float, List[str]]:
    """Fetches a single URL with manual redirect validation, DNS rebinding check, and size cap."""
    current_target = validate_and_resolve_url(url, allow_loopback_for_test=allow_loopback_for_test)
    redirect_chain: List[str] = []

    for _ in range(MAX_REDIRECTS + 1):
        # Re-verify DNS right before issuing request to mitigate time-of-check/time-of-use DNS rebinding
        current_target = validate_and_resolve_url(
            current_target.normalized_url,
            allow_loopback_for_test=allow_loopback_for_test,
        )

        t_start = time.perf_counter()
        with client.stream("GET", current_target.normalized_url) as resp:
            ttfb_ms = round((time.perf_counter() - t_start) * 1000.0, 2)

            if resp.status_code in {301, 302, 303, 307, 308}:
                if len(redirect_chain) >= MAX_REDIRECTS:
                    raise SSRFViolationError(f"Exceeded maximum redirect limit ({MAX_REDIRECTS}).")
                loc = resp.headers.get("location", "")
                redirect_chain.append(current_target.normalized_url)
                current_target = validate_redirect_target(
                    current_target.normalized_url,
                    loc,
                    allow_loopback_for_test=allow_loopback_for_test,
                )
                continue

            ctype = (resp.headers.get("content-type") or "").lower()
            if ctype and not any(ctype.startswith(allowed) for allowed in SAFE_HTML_CONTENT_TYPES):
                # Do not download binary archives, executables, video streams, etc.
                total_ms = round((time.perf_counter() - t_start) * 1000.0, 2)
                return current_target, resp, b"", ttfb_ms, total_ms, redirect_chain

            chunks: List[bytes] = []
            read_bytes = 0
            for chunk in resp.iter_bytes(chunk_size=32768):
                read_bytes += len(chunk)
                if read_bytes > max_bytes:
                    chunks.append(chunk[: max(0, max_bytes - (read_bytes - len(chunk)))])
                    break
                chunks.append(chunk)

            body = b"".join(chunks)
            total_ms = round((time.perf_counter() - t_start) * 1000.0, 2)
            return current_target, resp, body, ttfb_ms, total_ms, redirect_chain

    raise SSRFViolationError(f"Exceeded maximum redirect limit ({MAX_REDIRECTS}).")


def extract_cookie_flags(headers: httpx.Headers) -> List[Dict[str, Any]]:
    """Extracts passive cookie security indicators (Secure, HttpOnly, SameSite) without storing secret values."""
    cookies_out: List[Dict[str, Any]] = []
    raw_cookies = headers.get_list("set-cookie")
    for raw in raw_cookies:
        parts = [p.strip() for p in raw.split(";")]
        if not parts:
            continue
        name = parts[0].split("=", 1)[0].strip()
        attrs_lower = [p.lower() for p in parts[1:]]
        same_site = None
        for attr in attrs_lower:
            if attr.startswith("samesite="):
                same_site = attr.split("=", 1)[1]
        cookies_out.append(
            {
                "name": name,
                "secure": "secure" in attrs_lower,
                "httpOnly": "httponly" in attrs_lower,
                "sameSite": same_site,
            }
        )
    return cookies_out


def crawl_website(
    url: str,
    *,
    max_pages: int = 5,
    max_depth: int = 2,
    timeout_sec: float = 10.0,
    allow_loopback_for_test: bool = False,
) -> Tuple[CrawlBundle, Optional[Dict[str, Any]]]:
    """Executes bounded, polite crawling and collects structured HTML, links, and socket timings."""
    max_pages = max(1, min(12, max_pages))
    max_depth = max(0, min(3, max_depth))

    initial_target = validate_and_resolve_url(url, allow_loopback_for_test=allow_loopback_for_test)
    tcp_ms, tls_ms, tls_info = measure_tcp_and_tls_timings(
        initial_target.hostname,
        initial_target.port,
        initial_target.scheme == "https",
        allow_loopback_for_test=allow_loopback_for_test,
        timeout_sec=min(6.0, timeout_sec),
    )

    headers = {
        "User-Agent": "MEGHASTRA-WebsiteIntelligenceBot/2.1 (+https://github.com/meliorism01/meghASTRA; passive-audit)",
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
    }

    with httpx.Client(
        timeout=httpx.Timeout(timeout_sec, connect=min(6.0, timeout_sec)),
        follow_redirects=False,
        verify=False if (tls_info and not tls_info.get("valid", True)) else True,
        headers=headers,
    ) as client:
        final_target, entry_resp, entry_bytes, entry_ttfb, entry_total_ms, redirects = fetch_url_safely(
            client,
            initial_target.normalized_url,
            max_bytes=MAX_HTML_BYTES,
            allow_loopback_for_test=allow_loopback_for_test,
        )

        # Re-measure TCP/TLS if HTTP->HTTPS or cross-host redirect occurred
        if final_target.scheme == "https" and (
            tls_info is None
            or final_target.hostname != initial_target.hostname
            or final_target.port != initial_target.port
        ):
            tcp_ms, tls_ms, tls_info = measure_tcp_and_tls_timings(
                final_target.hostname,
                final_target.port,
                True,
                allow_loopback_for_test=allow_loopback_for_test,
                timeout_sec=min(6.0, timeout_sec),
            )

        entry_html = entry_bytes.decode("utf-8", errors="replace")
        entry_headers = {k.lower(): v for k, v in entry_resp.headers.items()}
        entry_cookies = extract_cookie_flags(entry_resp.headers)
        http_version = entry_resp.http_version or "HTTP/1.1"

        pages: List[CrawledPageRecord] = []
        visited: Set[str] = {final_target.normalized_url, initial_target.normalized_url}
        all_internal_links: Set[str] = set()
        all_external_links: Set[str] = set()
        important_routes: Set[str] = set()
        script_srcs: List[str] = []
        inline_samples: List[str] = []
        stylesheet_hrefs: List[str] = []
        image_srcs: List[str] = []
        meta_tags: Dict[str, str] = {}

        base_host = final_target.hostname
        entry_final_path = urlparse(final_target.normalized_url).path or "/"
        if any(kw in entry_final_path.lower() for kw in IMPORTANT_ROUTE_KEYWORDS):
            important_routes.add(entry_final_path)

        def parse_html_page(
            page_url: str,
            final_u: str,
            depth: int,
            status_code: int,
            html_text: str,
            raw_len: int,
            ttfb: float,
            tot_ms: float,
            ctype: str,
            redir: List[str],
            is_entry: bool,
        ) -> List[str]:
            soup = BeautifulSoup(html_text, "lxml")
            title_tag = soup.find("title")
            title = title_tag.get_text(strip=True)[:240] if title_tag else ""

            meta_desc = ""
            for m in soup.find_all("meta"):
                m_name = (m.get("name") or m.get("property") or m.get("http-equiv") or "").strip().lower()
                m_content = (m.get("content") or "").strip()
                if m_name and m_content and is_entry:
                    meta_tags[m_name] = m_content[:400]
                if m_name == "description" and not meta_desc:
                    meta_desc = m_content[:400]

            canonical = None
            can_tag = soup.find("link", attrs={"rel": lambda v: v and "canonical" in str(v).lower()})
            if can_tag and can_tag.get("href"):
                canonical = urljoin(final_u, str(can_tag.get("href")).strip())

            discovered_same_host: List[str] = []
            int_count = 0
            ext_count = 0

            for a in soup.find_all("a", href=True):
                href_raw = str(a["href"]).strip()
                if not href_raw or href_raw.startswith(("#", "javascript:", "mailto:", "tel:")):
                    continue
                resolved = urljoin(final_u, href_raw)
                p = urlparse(resolved)
                if p.scheme.lower() not in {"http", "https"} or not p.hostname:
                    continue
                clean_link = f"{p.scheme.lower()}://{p.netloc}{p.path or '/'}"
                if p.hostname.lower() == base_host:
                    int_count += 1
                    all_internal_links.add(clean_link)
                    discovered_same_host.append(clean_link)
                    path_low = (p.path or "/").lower()
                    if any(kw in path_low for kw in IMPORTANT_ROUTE_KEYWORDS):
                        important_routes.add(p.path or "/")
                else:
                    ext_count += 1
                    if len(all_external_links) < 100:
                        all_external_links.add(clean_link)

            scripts = soup.find_all("script")
            links_css = soup.find_all("link", attrs={"rel": lambda v: v and "stylesheet" in str(v).lower()})
            imgs = soup.find_all("img")
            forms = soup.find_all("form")
            iframes = soup.find_all("iframe")

            if is_entry:
                for sc in scripts[:60]:
                    if sc.get("src"):
                        script_srcs.append(urljoin(final_u, str(sc["src"]).strip()))
                    else:
                        txt = sc.get_text(strip=True)
                        if txt and len(inline_samples) < 20:
                            inline_samples.append(txt[:1200])
                for st in links_css[:40]:
                    if st.get("href"):
                        stylesheet_hrefs.append(urljoin(final_u, str(st["href"]).strip()))
                for im in imgs[:60]:
                    if im.get("src"):
                        image_srcs.append(urljoin(final_u, str(im["src"]).strip()))

            pages.append(
                CrawledPageRecord(
                    url=page_url,
                    final_url=final_u,
                    depth=depth,
                    status_code=status_code,
                    title=title,
                    meta_description=meta_desc,
                    canonical_url=canonical,
                    html_bytes=raw_len,
                    response_time_ms=tot_ms,
                    ttfb_ms=ttfb,
                    content_type=ctype,
                    redirect_chain=redir,
                    internal_links_count=int_count,
                    external_links_count=ext_count,
                    script_count=len(scripts),
                    stylesheet_count=len(links_css),
                    image_count=len(imgs),
                    form_count=len(forms),
                    iframe_count=len(iframes),
                )
            )
            return discovered_same_host

        first_links = parse_html_page(
            initial_target.normalized_url,
            final_target.normalized_url,
            0,
            entry_resp.status_code,
            entry_html,
            len(entry_bytes),
            entry_ttfb,
            entry_total_ms,
            entry_headers.get("content-type", ""),
            redirects,
            is_entry=True,
        )

        # BFS bounded crawl up to max_pages and max_depth
        queue: deque[Tuple[str, int]] = deque((lnk, 1) for lnk in first_links)
        while queue and len(pages) < max_pages:
            cand_url, depth = queue.popleft()
            if depth > max_depth or cand_url in visited:
                continue
            visited.add(cand_url)
            try:
                sub_target, sub_resp, sub_bytes, sub_ttfb, sub_tot, sub_redir = fetch_url_safely(
                    client,
                    cand_url,
                    max_bytes=MAX_HTML_BYTES,
                    allow_loopback_for_test=allow_loopback_for_test,
                )
                if sub_target.hostname != base_host or not sub_bytes:
                    continue
                sub_html = sub_bytes.decode("utf-8", errors="replace")
                more = parse_html_page(
                    cand_url,
                    sub_target.normalized_url,
                    depth,
                    sub_resp.status_code,
                    sub_html,
                    len(sub_bytes),
                    sub_ttfb,
                    sub_tot,
                    sub_resp.headers.get("content-type", ""),
                    sub_redir,
                    is_entry=False,
                )
                if depth + 1 <= max_depth:
                    for m_lnk in more[:15]:
                        if m_lnk not in visited:
                            queue.append((m_lnk, depth + 1))
            except Exception:
                continue

        # Check robots.txt and sitemap.xml politely
        origin_root = f"{final_target.scheme}://{final_target.hostname}" + (
            f":{final_target.port}"
            if (final_target.scheme == "http" and final_target.port != 80)
            or (final_target.scheme == "https" and final_target.port != 443)
            else ""
        )
        robots_present = False
        robots_excerpt: Optional[str] = None
        sitemap_present = False
        sitemap_url: Optional[str] = None

        try:
            _, rob_resp, rob_bytes, _, _, _ = fetch_url_safely(
                client,
                f"{origin_root}/robots.txt",
                max_bytes=MAX_AUX_BYTES,
                allow_loopback_for_test=allow_loopback_for_test,
            )
            if rob_resp.status_code == 200 and rob_bytes:
                rob_txt = rob_bytes.decode("utf-8", errors="replace")
                if "user-agent" in rob_txt.lower() or "disallow" in rob_txt.lower() or "sitemap:" in rob_txt.lower():
                    robots_present = True
                    robots_excerpt = rob_txt[:500]
                    for line in rob_txt.splitlines():
                        if line.lower().startswith("sitemap:"):
                            sitemap_url = line.split(":", 1)[1].strip()
                            sitemap_present = True
                            break
        except Exception:
            pass

        if not sitemap_present:
            try:
                _, sm_resp, sm_bytes, _, _, _ = fetch_url_safely(
                    client,
                    f"{origin_root}/sitemap.xml",
                    max_bytes=MAX_AUX_BYTES,
                    allow_loopback_for_test=allow_loopback_for_test,
                )
                if sm_resp.status_code == 200 and b"<urlset" in sm_bytes[:2048].lower() or b"<sitemapindex" in sm_bytes[:2048].lower():
                    sitemap_present = True
                    sitemap_url = f"{origin_root}/sitemap.xml"
            except Exception:
                pass

    bundle = CrawlBundle(
        initial_target=initial_target,
        final_target=final_target,
        entry_headers=entry_headers,
        entry_cookies=entry_cookies,
        entry_html=entry_html,
        http_version=http_version,
        redirect_chain=redirects,
        pages=pages,
        internal_links=sorted(all_internal_links)[:120],
        external_links=sorted(all_external_links)[:80],
        important_routes=sorted(important_routes)[:40],
        script_srcs=script_srcs,
        inline_script_samples=inline_samples,
        stylesheet_hrefs=stylesheet_hrefs,
        image_srcs=image_srcs,
        meta_tags=meta_tags,
        robots_txt_present=robots_present,
        robots_txt_excerpt=robots_excerpt,
        sitemap_present=sitemap_present,
        sitemap_url=sitemap_url,
        tcp_connect_ms=tcp_ms,
        tls_handshake_ms=tls_ms,
        ttfb_ms=entry_ttfb,
        total_entry_ms=entry_total_ms,
    )
    return bundle, tls_info
