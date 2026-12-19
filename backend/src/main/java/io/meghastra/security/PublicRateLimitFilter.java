package io.meghastra.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

@Component
public class PublicRateLimitFilter extends OncePerRequestFilter {
  private static final class WindowBucket {
    volatile long windowEpochMin;
    final AtomicInteger count = new AtomicInteger(0);

    WindowBucket(long windowEpochMin) {
      this.windowEpochMin = windowEpochMin;
    }
  }

  private final Map<String, WindowBucket> buckets = new ConcurrentHashMap<>();
  private final int maxRequestsPerMinute;

  public PublicRateLimitFilter(
      @Value("${meghastra.security.public-rate-limit-per-minute:120}") int maxRequestsPerMinute) {
    this.maxRequestsPerMinute = maxRequestsPerMinute;
  }

  @Override
  protected void doFilterInternal(
      HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
      throws ServletException, IOException {
    String path = request.getRequestURI();
    boolean isRateLimitedPublic =
        path.startsWith("/api/public/")
            || path.startsWith("/api/v1/public/")
            || path.equals("/api/estimate")
            || path.startsWith("/api/v1/auth/login")
            || path.startsWith("/api/v1/auth/forgot-password");

    if (isRateLimitedPublic) {
      String clientIp =
          request.getHeader("X-Forwarded-For") != null
              ? request.getHeader("X-Forwarded-For").split(",")[0].trim()
              : request.getRemoteAddr();
      long currentMin = System.currentTimeMillis() / 60_000L;

      WindowBucket bucket =
          buckets.compute(
              clientIp,
              (k, existing) -> {
                if (existing == null || existing.windowEpochMin != currentMin) {
                  return new WindowBucket(currentMin);
                }
                return existing;
              });

      int used = bucket.count.incrementAndGet();
      int remaining = Math.max(0, maxRequestsPerMinute - used);
      response.setHeader("X-RateLimit-Limit", String.valueOf(maxRequestsPerMinute));
      response.setHeader("X-RateLimit-Remaining", String.valueOf(remaining));

      if (used > maxRequestsPerMinute) {
        response.setStatus(429);
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response
            .getWriter()
            .write("{\"error\":\"Rate limit exceeded. Please retry in 60 seconds.\"}");
        return;
      }
    }

    filterChain.doFilter(request, response);
  }
}
