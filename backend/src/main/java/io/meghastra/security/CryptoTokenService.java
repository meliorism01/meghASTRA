package io.meghastra.security;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.meghastra.domain.PlatformRole;
import io.meghastra.domain.UserAccountEntity;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class CryptoTokenService {
  private static final Base64.Encoder B64_URL_ENC = Base64.getUrlEncoder().withoutPadding();
  private static final Base64.Decoder B64_URL_DEC = Base64.getUrlDecoder();
  private static final SecureRandom SECURE_RANDOM = new SecureRandom();

  private final ObjectMapper objectMapper;
  private final byte[] secretBytes;
  private final long accessTokenTtlSeconds;
  private final long refreshTokenTtlSeconds;

  public CryptoTokenService(
      ObjectMapper objectMapper,
      @Value("${meghastra.security.jwt-secret}") String jwtSecret,
      @Value("${meghastra.security.access-token-ttl-seconds:1800}") long accessTokenTtlSeconds,
      @Value("${meghastra.security.refresh-token-ttl-seconds:604800}") long refreshTokenTtlSeconds) {
    this.objectMapper = objectMapper;
    this.secretBytes = jwtSecret.getBytes(StandardCharsets.UTF_8);
    this.accessTokenTtlSeconds = accessTokenTtlSeconds;
    this.refreshTokenTtlSeconds = refreshTokenTtlSeconds;
  }

  public record IssuedAccessToken(String token, long expiresAtEpochSec) {}

  public IssuedAccessToken createAccessToken(UserAccountEntity user) {
    try {
      long now = Instant.now().getEpochSecond();
      long exp = now + accessTokenTtlSeconds;

      Map<String, Object> header = Map.of("alg", "HS256", "typ", "JWT");
      Map<String, Object> payload = new LinkedHashMap<>();
      payload.put("sub", user.getId());
      payload.put("email", user.getEmail());
      payload.put("name", user.getFullName());
      payload.put("role", user.getRole().name());
      payload.put("orgId", user.getOrganizationId());
      payload.put("wsId", user.getDefaultWorkspaceId());
      payload.put("iat", now);
      payload.put("exp", exp);

      String headerB64 = B64_URL_ENC.encodeToString(objectMapper.writeValueAsBytes(header));
      String payloadB64 = B64_URL_ENC.encodeToString(objectMapper.writeValueAsBytes(payload));
      String signingInput = headerB64 + "." + payloadB64;
      String sigB64 = B64_URL_ENC.encodeToString(hmacSha256(signingInput));
      return new IssuedAccessToken(signingInput + "." + sigB64, exp);
    } catch (Exception ex) {
      throw new IllegalStateException("Failed to sign JWT access token", ex);
    }
  }

  public Optional<AuthenticatedPrincipal> verifyAccessToken(String token) {
    try {
      if (token == null || token.isBlank()) return Optional.empty();
      String[] parts = token.trim().split("\\.");
      if (parts.length != 3) return Optional.empty();

      String signingInput = parts[0] + "." + parts[1];
      byte[] expectedSig = hmacSha256(signingInput);
      byte[] actualSig = B64_URL_DEC.decode(parts[2]);

      if (!MessageDigest.isEqual(expectedSig, actualSig)) {
        return Optional.empty();
      }

      byte[] payloadBytes = B64_URL_DEC.decode(parts[1]);
      Map<String, Object> claims =
          objectMapper.readValue(payloadBytes, new TypeReference<Map<String, Object>>() {});

      long exp = ((Number) claims.get("exp")).longValue();
      if (Instant.now().getEpochSecond() >= exp) {
        return Optional.empty();
      }

      return Optional.of(
          new AuthenticatedPrincipal(
              String.valueOf(claims.get("sub")),
              String.valueOf(claims.get("email")),
              String.valueOf(claims.get("name")),
              PlatformRole.valueOf(String.valueOf(claims.get("role"))),
              String.valueOf(claims.get("orgId")),
              String.valueOf(claims.get("wsId")),
              exp));
    } catch (Exception ex) {
      return Optional.empty();
    }
  }

  public String generateOpaqueToken(int byteLength) {
    byte[] buf = new byte[byteLength];
    SECURE_RANDOM.nextBytes(buf);
    return B64_URL_ENC.encodeToString(buf);
  }

  public String sha256Hex(String rawValue) {
    try {
      MessageDigest md = MessageDigest.getInstance("SHA-256");
      byte[] digest = md.digest(rawValue.getBytes(StandardCharsets.UTF_8));
      return HexFormat.of().formatHex(digest);
    } catch (Exception ex) {
      throw new IllegalStateException("SHA-256 unavailable", ex);
    }
  }

  public long getRefreshTokenTtlSeconds() {
    return refreshTokenTtlSeconds;
  }

  private byte[] hmacSha256(String input) throws Exception {
    Mac mac = Mac.getInstance("HmacSHA256");
    mac.init(new SecretKeySpec(secretBytes, "HmacSHA256"));
    return mac.doFinal(input.getBytes(StandardCharsets.UTF_8));
  }
}
