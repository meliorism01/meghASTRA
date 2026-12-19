"""Comprehensive URL Validation, DNS Rebinding Defense, and SSRF Prevention."""

from __future__ import annotations

import ipaddress
import socket
import time
from collections import defaultdict, deque
from dataclasses import dataclass
from typing import Deque, Dict, List
from urllib.parse import urljoin, urlparse, urlunparse


class SSRFViolationError(ValueError):
    """Raised when a target URL or redirect violates SSRF / network safety rules."""


BLOCKED_HOSTNAMES = {
    "localhost",
    "localhost.localdomain",
    "metadata.google.internal",
    "metadata",
    "instance-data",
    "kube-dns",
    "kubernetes.default",
    "kubernetes.default.svc",
}

ALLOWED_SCHEMES = {"http", "https"}
ALLOWED_PORTS = {80, 443, 8080, 8443}


@dataclass
class ValidatedTarget:
    normalized_url: str
    scheme: str
    hostname: str
    port: int
    resolved_ips: List[str]
    ipv4_addresses: List[str]
    ipv6_addresses: List[str]
    dns_lookup_ms: float


class SlidingWindowRateLimiter:
    """In-memory per-client rate limiter to prevent crawler abuse."""

    def __init__(self, max_requests: int = 30, window_seconds: int = 60) -> None:
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self._buckets: Dict[str, Deque[float]] = defaultdict(deque)

    def check(self, client_key: str) -> None:
        now = time.monotonic()
        bucket = self._buckets[client_key]
        while bucket and (now - bucket[0]) > self.window_seconds:
            bucket.popleft()
        if len(bucket) >= self.max_requests:
            raise PermissionError(
                f"Rate limit exceeded ({self.max_requests} audit requests per {self.window_seconds}s)."
            )
        bucket.append(now)


def is_ip_forbidden(ip_str: str, allow_loopback_for_test: bool = False) -> tuple[bool, str]:
    """Inspects IPv4 and IPv6 addresses (including IPv4-mapped IPv6) for private/internal ranges."""
    try:
        addr = ipaddress.ip_address(ip_str)
    except ValueError:
        return True, f"Malformed IP address '{ip_str}'"

    # Unwrap IPv4-mapped IPv6 addresses such as ::ffff:127.0.0.1 or ::ffff:169.254.169.254
    if isinstance(addr, ipaddress.IPv6Address) and addr.ipv4_mapped is not None:
        addr = addr.ipv4_mapped

    # Cloud metadata explicit guard (AWS/GCP/Azure 169.254.169.254, Alibaba 100.100.100.200, AWS IPv6 fd00:ec2::254)
    if str(addr) in {"169.254.169.254", "100.100.100.200", "169.254.170.2", "fd00:ec2::254"}:
        return True, f"Cloud metadata endpoint IP ({addr}) is strictly blocked"

    if addr.is_loopback:
        if allow_loopback_for_test:
            return False, ""
        return True, f"Loopback address ({addr}) is blocked"

    if addr.is_link_local:
        return True, f"Link-local address ({addr}) is blocked"

    if addr.is_private:
        if allow_loopback_for_test and str(addr).startswith("127."):
            return False, ""
        return True, f"Private/internal network address ({addr}) is blocked"

    if addr.is_multicast or addr.is_unspecified or addr.is_reserved:
        return True, f"Reserved/unspecified/multicast address ({addr}) is blocked"

    # Carrier-grade NAT 100.64.0.0/10
    if isinstance(addr, ipaddress.IPv4Address) and addr in ipaddress.ip_network("100.64.0.0/10"):
        return True, f"Shared CGNAT range ({addr}) is blocked"

    return False, ""


def validate_and_resolve_url(
    raw_url: str,
    *,
    allow_loopback_for_test: bool = False,
) -> ValidatedTarget:
    """Validates URL syntax, scheme, credentials, port, and resolves + checks all DNS IPs."""
    if not raw_url or not isinstance(raw_url, str) or len(raw_url.strip()) > 2048:
        raise SSRFViolationError("A valid HTTP/HTTPS URL (max 2048 chars) is required.")

    candidate = raw_url.strip()
    parsed = urlparse(candidate)

    scheme = (parsed.scheme or "").lower()
    if scheme not in ALLOWED_SCHEMES:
        raise SSRFViolationError(
            f"Unsupported URL scheme '{scheme or 'empty'}'. Only http:// and https:// are permitted."
        )

    if parsed.username or parsed.password:
        raise SSRFViolationError("URLs containing embedded userinfo credentials are prohibited.")

    hostname = (parsed.hostname or "").strip().lower().rstrip(".")
    if not hostname:
        raise SSRFViolationError("URL hostname is missing.")

    if not allow_loopback_for_test:
        if (
            hostname in BLOCKED_HOSTNAMES
            or hostname.endswith(".localhost")
            or hostname.endswith(".local")
            or hostname.endswith(".internal")
        ):
            raise SSRFViolationError(f"Internal or local hostname '{hostname}' is strictly blocked.")

    try:
        port = parsed.port or (443 if scheme == "https" else 80)
    except ValueError as exc:
        raise SSRFViolationError("Invalid URL port.") from exc

    if not allow_loopback_for_test and port not in ALLOWED_PORTS:
        raise SSRFViolationError(
            f"Port {port} is restricted. Allowed public web ports: {sorted(ALLOWED_PORTS)}."
        )

    # Check if hostname itself is an IP literal before DNS lookup
    try:
        literal_ip = ipaddress.ip_address(hostname)
        forbidden, reason = is_ip_forbidden(str(literal_ip), allow_loopback_for_test)
        if forbidden:
            raise SSRFViolationError(reason)
    except ValueError:
        pass  # Regular domain name

    t0 = time.perf_counter()
    try:
        addr_infos = socket.getaddrinfo(hostname, port, type=socket.SOCK_STREAM)
    except socket.gaierror as exc:
        raise SSRFViolationError(f"DNS resolution failed for '{hostname}': {exc}") from exc
    dns_ms = round((time.perf_counter() - t0) * 1000.0, 2)

    resolved_ips: List[str] = []
    ipv4_list: List[str] = []
    ipv6_list: List[str] = []

    for family, _, _, _, sockaddr in addr_infos:
        ip_str = sockaddr[0]
        # Strip IPv6 scope ID if present
        if "%" in ip_str:
            ip_str = ip_str.split("%", 1)[0]
        forbidden, reason = is_ip_forbidden(ip_str, allow_loopback_for_test)
        if forbidden:
            raise SSRFViolationError(
                f"DNS resolution for '{hostname}' returned forbidden IP: {reason}"
            )
        if ip_str not in resolved_ips:
            resolved_ips.append(ip_str)
        if family == socket.AF_INET and ip_str not in ipv4_list:
            ipv4_list.append(ip_str)
        elif family == socket.AF_INET6 and ip_str not in ipv6_list:
            ipv6_list.append(ip_str)

    if not resolved_ips:
        raise SSRFViolationError(f"No valid public IP addresses resolved for '{hostname}'.")

    clean_path = parsed.path if parsed.path else "/"
    netloc = parsed.hostname or hostname
    if ":" in netloc and not netloc.startswith("["):
        netloc = f"[{netloc}]"
    if (scheme == "http" and port != 80) or (scheme == "https" and port != 443):
        netloc = f"{netloc}:{port}"

    normalized = urlunparse((scheme, netloc, clean_path, "", parsed.query, ""))
    return ValidatedTarget(
        normalized_url=normalized,
        scheme=scheme,
        hostname=hostname,
        port=port,
        resolved_ips=resolved_ips,
        ipv4_addresses=ipv4_list,
        ipv6_addresses=ipv6_list,
        dns_lookup_ms=dns_ms,
    )


def validate_redirect_target(
    current_url: str,
    location_header: str,
    *,
    allow_loopback_for_test: bool = False,
) -> ValidatedTarget:
    """Resolves relative or absolute HTTP redirect Location and re-applies full SSRF validation."""
    if not location_header or not location_header.strip():
        raise SSRFViolationError("Redirect response missing Location header.")
    next_url = urljoin(current_url, location_header.strip())
    return validate_and_resolve_url(next_url, allow_loopback_for_test=allow_loopback_for_test)
