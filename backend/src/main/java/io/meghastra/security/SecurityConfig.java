package io.meghastra.security;

import jakarta.servlet.http.HttpServletResponse;
import java.util.Arrays;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

@Configuration
public class SecurityConfig {

  @Bean
  public PasswordEncoder passwordEncoder() {
    return new BCryptPasswordEncoder(12);
  }

  @Bean
  public SecurityFilterChain securityFilterChain(
      HttpSecurity http,
      JwtAuthenticationFilter jwtFilter,
      PublicRateLimitFilter rateLimitFilter)
      throws Exception {
    http.csrf(csrf -> csrf.disable())
        .cors(Customizer.withDefaults())
        .sessionManagement(sm -> sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
        .exceptionHandling(
            eh ->
                eh.authenticationEntryPoint(
                        (req, res, ex) -> {
                          res.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                          res.setContentType(MediaType.APPLICATION_JSON_VALUE);
                          res.getWriter()
                              .write(
                                  "{\"error\":\"Authentication required for MEGHASTRA Platform APIs.\"}");
                        })
                    .accessDeniedHandler(
                        (req, res, ex) -> {
                          res.setStatus(HttpServletResponse.SC_FORBIDDEN);
                          res.setContentType(MediaType.APPLICATION_JSON_VALUE);
                          res.getWriter()
                              .write(
                                  "{\"error\":\"Insufficient role permissions for this operation.\"}");
                        }))
        .authorizeHttpRequests(
            auth ->
                auth.requestMatchers(HttpMethod.OPTIONS, "/**")
                    .permitAll()
                    .requestMatchers(
                        "/health",
                        "/health/**",
                        "/actuator/health",
                        "/actuator/prometheus",
                        "/api/v1/openapi.json",
                        "/api/estimate",
                        "/api/public/**",
                        "/api/v1/public/**",
                        "/api/v1/devops/webhooks/**",
                        "/api/v1/auth/register",
                        "/api/v1/auth/login",
                        "/api/v1/auth/refresh",
                        "/api/v1/auth/logout",
                        "/api/v1/auth/forgot-password",
                        "/api/v1/auth/reset-password")
                    .permitAll()
                    .requestMatchers("/api/v1/**", "/ai/**")
                    .authenticated()
                    .anyRequest()
                    .permitAll())
        .addFilterBefore(rateLimitFilter, UsernamePasswordAuthenticationFilter.class)
        .addFilterBefore(jwtFilter, UsernamePasswordAuthenticationFilter.class);

    return http.build();
  }

  @Bean
  public CorsConfigurationSource corsConfigurationSource(
      @Value("${meghastra.security.cors-allowed-origins:http://localhost:*,http://127.0.0.1:*}")
          String corsAllowedOrigins) {
    CorsConfiguration cfg = new CorsConfiguration();
    List<String> patterns =
        Arrays.stream(corsAllowedOrigins.split(","))
            .map(String::trim)
            .filter(s -> !s.isEmpty())
            .toList();
    cfg.setAllowedOriginPatterns(
        patterns.isEmpty() ? List.of("http://localhost:*", "http://127.0.0.1:*") : patterns);
    cfg.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
    cfg.setAllowedHeaders(
        List.of(
            "Authorization",
            "Content-Type",
            "Accept",
            "X-Workspace-Id",
            "X-Project-Id",
            "X-Anonymous-Owner-Key",
            "X-Correlation-Id",
            "X-API-Key",
            "Idempotency-Key",
            "X-Hub-Signature-256",
            "X-Gitlab-Token"));
    cfg.setExposedHeaders(
        List.of(
            "X-RateLimit-Limit",
            "X-RateLimit-Remaining",
            "X-Correlation-Id",
            "Content-Disposition"));
    cfg.setAllowCredentials(true);
    UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
    source.registerCorsConfiguration("/**", cfg);
    return source;
  }
}
