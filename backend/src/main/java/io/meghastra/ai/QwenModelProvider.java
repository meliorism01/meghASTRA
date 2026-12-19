package io.meghastra.ai;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Component;

/**
 * Profile A — Production Qwen Model Provider (Qwen/Qwen3.6-35B-A3B, Apache-2.0).
 * Connects to vLLM / TGI / SGLang / Ollama production GPU cluster without code changes.
 */
@Component
public class QwenModelProvider implements ModelProvider {
  private final ModelConfigurationService config;
  private final ObjectMapper objectMapper;
  private final HttpClient httpClient;

  public QwenModelProvider(ModelConfigurationService config, ObjectMapper objectMapper) {
    this.config = config;
    this.objectMapper = objectMapper;
    this.httpClient =
        HttpClient.newBuilder()
            .version(HttpClient.Version.HTTP_1_1)
            .connectTimeout(Duration.ofSeconds(5))
            .build();
  }

  @Override
  public String profileName() {
    return "PRODUCTION";
  }

  @Override
  public String modelId() {
    return config.getProdModelId();
  }

  @Override
  public String endpoint() {
    return config.getProdEndpoint();
  }

  @Override
  public ProviderHealthStatus checkHealth() {
    long t0 = System.currentTimeMillis();
    try {
      HttpRequest.Builder builder =
          HttpRequest.newBuilder()
              .uri(URI.create(endpoint() + "/v1/models"))
              .timeout(Duration.ofSeconds(4))
              .GET();
      if (config.getProdApiKey() != null && !config.getProdApiKey().isBlank()) {
        builder.header("Authorization", "Bearer " + config.getProdApiKey().trim());
      }
      HttpResponse<String> res = httpClient.send(builder.build(), HttpResponse.BodyHandlers.ofString());
      long lat = System.currentTimeMillis() - t0;
      if (res.statusCode() == 200) {
        return new ProviderHealthStatus(
            true,
            profileName(),
            modelId(),
            endpoint(),
            lat,
            "Production Qwen3.6-35B-A3B endpoint is UP (" + lat + "ms).");
      }
      return new ProviderHealthStatus(
          false,
          profileName(),
          modelId(),
          endpoint(),
          lat,
          "Production Qwen endpoint returned HTTP " + res.statusCode());
    } catch (Exception ex) {
      return new ProviderHealthStatus(
          false,
          profileName(),
          modelId(),
          endpoint(),
          System.currentTimeMillis() - t0,
          "Production Qwen3.6-35B-A3B endpoint not connected (" + endpoint() + "): " + ex.getMessage());
    }
  }

  @Override
  @SuppressWarnings("unchecked")
  public InferenceResponse generateJson(InferenceRequest request) {
    long t0 = System.currentTimeMillis();
    try {
      Map<String, Object> payload = new LinkedHashMap<>();
      payload.put("model", modelId());
      payload.put(
          "messages",
          List.of(
              Map.of("role", "system", "content", request.systemPrompt()),
              Map.of("role", "user", "content", request.userPrompt())));
      payload.put("temperature", request.temperature());
      payload.put("max_tokens", request.maxTokens());
      payload.put("response_format", Map.of("type", "json_object"));

      String body = objectMapper.writeValueAsString(payload);
      HttpRequest.Builder builder =
          HttpRequest.newBuilder()
              .uri(URI.create(endpoint() + "/v1/chat/completions"))
              .timeout(Duration.ofMillis(Math.max(5000, request.timeoutMs())))
              .header("Content-Type", "application/json")
              .POST(HttpRequest.BodyPublishers.ofString(body));
      if (config.getProdApiKey() != null && !config.getProdApiKey().isBlank()) {
        builder.header("Authorization", "Bearer " + config.getProdApiKey().trim());
      }

      HttpResponse<String> resp = httpClient.send(builder.build(), HttpResponse.BodyHandlers.ofString());
      long latencyMs = System.currentTimeMillis() - t0;
      if (resp.statusCode() < 200 || resp.statusCode() >= 300) {
        throw new IllegalStateException(
            "Production Qwen3.6-35B-A3B HTTP " + resp.statusCode() + ": " + resp.body());
      }

      Map<String, Object> parsed =
          objectMapper.readValue(resp.body(), new TypeReference<Map<String, Object>>() {});
      List<Map<String, Object>> choices = (List<Map<String, Object>>) parsed.get("choices");
      Map<String, Object> msg = (Map<String, Object>) choices.get(0).get("message");
      String content = msg != null && msg.get("content") != null ? String.valueOf(msg.get("content")) : "";

      Map<String, Object> usage =
          parsed.get("usage") instanceof Map<?, ?> u ? (Map<String, Object>) u : Map.of();
      int pTok = usage.get("prompt_tokens") instanceof Number n ? n.intValue() : 0;
      int cTok = usage.get("completion_tokens") instanceof Number n ? n.intValue() : 0;

      return new InferenceResponse(content, modelId(), profileName(), pTok, cTok, latencyMs);
    } catch (Exception ex) {
      throw new IllegalStateException(
          "Production Qwen3.6-35B-A3B inference failed: " + ex.getMessage(), ex);
    }
  }

  @Override
  public Map<String, Object> metadata() {
    return Map.of(
        "profile", profileName(),
        "modelId", modelId(),
        "license", "Apache-2.0",
        "hfRepository", "https://huggingface.co/Qwen/Qwen3.6-35B-A3B",
        "githubRepository", "https://github.com/AlibabaCloud-Official/Qwen3.6",
        "endpoint", endpoint());
  }
}
