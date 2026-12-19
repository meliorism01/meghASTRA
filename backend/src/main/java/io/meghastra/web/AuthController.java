package io.meghastra.web;

import io.meghastra.domain.UserAccountEntity;
import io.meghastra.repository.UserAccountRepository;
import io.meghastra.security.AuthenticatedPrincipal;
import io.meghastra.service.AuthService;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {
  private final AuthService authService;
  private final UserAccountRepository userRepo;

  public AuthController(AuthService authService, UserAccountRepository userRepo) {
    this.authService = authService;
    this.userRepo = userRepo;
  }

  @SuppressWarnings("unchecked")
  @PostMapping("/register")
  public Map<String, Object> register(
      @RequestBody Map<String, Object> body,
      @RequestHeader(value = "X-Anonymous-Owner-Key", required = false) String headerAnonKey) {
    String anonKey =
        body.get("anonymousOwnerKey") != null
            ? String.valueOf(body.get("anonymousOwnerKey"))
            : headerAnonKey;
    Map<String, Object> draft =
        body.get("draftScenario") instanceof Map<?, ?> m ? (Map<String, Object>) m : null;

    return authService.register(
        str(body.get("fullName")),
        str(body.get("email")),
        str(body.get("password")),
        str(body.get("organizationName")),
        str(body.get("role")),
        anonKey,
        draft);
  }

  @SuppressWarnings("unchecked")
  @PostMapping("/login")
  public Map<String, Object> login(
      @RequestBody Map<String, Object> body,
      @RequestHeader(value = "X-Anonymous-Owner-Key", required = false) String headerAnonKey) {
    String anonKey =
        body.get("anonymousOwnerKey") != null
            ? String.valueOf(body.get("anonymousOwnerKey"))
            : headerAnonKey;
    Map<String, Object> draft =
        body.get("draftScenario") instanceof Map<?, ?> m ? (Map<String, Object>) m : null;

    return authService.login(
        str(body.get("email")), str(body.get("password")), anonKey, draft);
  }

  @PostMapping("/refresh")
  public Map<String, Object> refresh(@RequestBody Map<String, Object> body) {
    return authService.refreshSession(str(body.get("refreshToken")));
  }

  @PostMapping("/logout")
  public Map<String, Object> logout(@RequestBody Map<String, Object> body) {
    authService.logout(str(body.get("refreshToken")));
    return Map.of("status", "LOGGED_OUT");
  }

  @PostMapping("/forgot-password")
  public Map<String, Object> forgotPassword(@RequestBody Map<String, Object> body) {
    return authService.requestPasswordReset(str(body.get("email")));
  }

  @PostMapping("/reset-password")
  public Map<String, Object> resetPassword(@RequestBody Map<String, Object> body) {
    return authService.confirmPasswordReset(
        str(body.get("resetToken")), str(body.get("newPassword")));
  }

  @GetMapping("/me")
  public Map<String, Object> currentSession(
      @AuthenticationPrincipal AuthenticatedPrincipal principal) {
    if (principal == null) {
      throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Not authenticated.");
    }
    UserAccountEntity user =
        userRepo
            .findById(principal.userId())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found."));
    Map<String, Object> out = authService.buildUserProfilePayload(user);
    out.put("accessTokenExpiresAt", principal.expiresAtEpochSec());
    return out;
  }

  @SuppressWarnings("unchecked")
  @PostMapping("/claim-anonymous")
  public Map<String, Object> claimAnonymous(
      @AuthenticationPrincipal AuthenticatedPrincipal principal,
      @RequestBody Map<String, Object> body,
      @RequestHeader(value = "X-Anonymous-Owner-Key", required = false) String headerAnonKey) {
    if (principal == null) {
      throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Not authenticated.");
    }
    UserAccountEntity user =
        userRepo
            .findById(principal.userId())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found."));
    String anonKey =
        body.get("anonymousOwnerKey") != null
            ? String.valueOf(body.get("anonymousOwnerKey"))
            : headerAnonKey;
    Map<String, Object> draft =
        body.get("draftScenario") instanceof Map<?, ?> m ? (Map<String, Object>) m : null;
    int transferred = authService.claimAnonymousArtifacts(user, anonKey, draft);
    return Map.of("transferredScenariosCount", transferred);
  }

  private String str(Object o) {
    return o == null ? "" : String.valueOf(o);
  }
}
