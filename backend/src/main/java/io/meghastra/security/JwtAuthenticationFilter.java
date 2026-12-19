package io.meghastra.security;

import io.meghastra.repository.ApiKeyRepository;
import io.meghastra.repository.UserAccountRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.time.Instant;
import java.util.List;
import org.springframework.http.HttpHeaders;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {
  private final CryptoTokenService tokenService;
  private final ApiKeyRepository apiKeyRepo;
  private final UserAccountRepository userRepo;

  public JwtAuthenticationFilter(
      CryptoTokenService tokenService,
      ApiKeyRepository apiKeyRepo,
      UserAccountRepository userRepo) {
    this.tokenService = tokenService;
    this.apiKeyRepo = apiKeyRepo;
    this.userRepo = userRepo;
  }

  @Override
  protected void doFilterInternal(
      HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
      throws ServletException, IOException {
    String header = request.getHeader(HttpHeaders.AUTHORIZATION);
    String apiKeyHeader = request.getHeader("X-API-Key");

    if (header != null && header.startsWith("Bearer ")) {
      String rawToken = header.substring(7).trim();
      if (rawToken.startsWith("mgh_live_")) {
        authenticateApiKey(rawToken);
      } else {
        tokenService
            .verifyAccessToken(rawToken)
            .ifPresent(this::setAuthentication);
      }
    } else if (apiKeyHeader != null && apiKeyHeader.trim().startsWith("mgh_live_")) {
      authenticateApiKey(apiKeyHeader.trim());
    }

    filterChain.doFilter(request, response);
  }

  private void authenticateApiKey(String rawApiKey) {
    String hash = tokenService.sha256Hex(rawApiKey);
    apiKeyRepo
        .findByKeyHashAndRevokedFalse(hash)
        .ifPresent(
            key -> {
              userRepo
                  .findById(key.getUserId())
                  .filter(u -> u.isActive() && key.getOrganizationId().equals(u.getOrganizationId()))
                  .ifPresent(
                      user -> {
                        key.setLastUsedAt(Instant.now());
                        apiKeyRepo.save(key);
                        AuthenticatedPrincipal principal =
                            new AuthenticatedPrincipal(
                                user.getId(),
                                user.getEmail(),
                                user.getFullName(),
                                user.getRole(),
                                user.getOrganizationId(),
                                user.getDefaultWorkspaceId(),
                                Instant.now().plusSeconds(3600).getEpochSecond());
                        setAuthentication(principal);
                      });
            });
  }

  private void setAuthentication(AuthenticatedPrincipal principal) {
    var auth =
        new UsernamePasswordAuthenticationToken(
            principal,
            null,
            List.of(new SimpleGrantedAuthority("ROLE_" + principal.role().name())));
    SecurityContextHolder.getContext().setAuthentication(auth);
  }
}
