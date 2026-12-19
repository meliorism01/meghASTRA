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
 * Profile B — Local Development Open-Weight Provider (llama.cpp / Ollama OpenAI-compatible runtime).
 * Configured for Qwen/Qwen3-4B-GGUF (Q4_K_M, Apache-2.0) running locally on RTX 4050.
 */
@Component
public class LocalModelProvider implements ModelProvider {
  private final ModelConfigurationService config;
  private final ObjectMapper objectMapper;
  private final HttpClient httpClient;

  public LocalModelProvider(ModelConfigurationService config, ObjectMapper objectMapper) {
    this.config = config;
    this.objectMapper = objectMapper;
    this.httpClient =
        HttpClient.newBuilder()
            .version(HttpClient.Version.HTTP_1_1)
            .connectTimeout(Duration.ofSeconds(4))
            .build();
  }

  @Override
  public String profileName() {
    return "LOCAL_DEV";
  }

  @Override
  public String modelId() {
    return config.getLocalModelId();
  }

  @Override
  public String endpoint() {
    return config.getLocalEndpoint();
  }

  @Override
  public ProviderHealthStatus checkHealth() {
    long t0 = System.currentTimeMillis();
    try {
      HttpRequest req =
          HttpRequest.newBuilder()
              .uri(URI.create(endpoint() + "/health"))
              .timeout(Duration.ofSeconds(3))
              .GET()
              .build();
      HttpResponse<String> res = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
      long lat = System.currentTimeMillis() - t0;
      if (res.statusCode() == 200) {
        return new ProviderHealthStatus(
            true,
            profileName(),
            modelId(),
            endpoint(),
            lat,
            "Local Qwen llama.cpp runtime is UP (" + lat + "ms).");
      }
      // Fallback check for Ollama /api/tags
      HttpRequest tagsReq =
          HttpRequest.newBuilder()
              .uri(URI.create(endpoint() + "/v1/models"))
              .timeout(Duration.ofSeconds(3))
              .GET()
              .build();
      HttpResponse<String> tagsRes = httpClient.send(tagsReq, HttpResponse.BodyHandlers.ofString());
      if (tagsRes.statusCode() == 200) {
        return new ProviderHealthStatus(
            true,
            profileName(),
            modelId(),
            endpoint(),
            System.currentTimeMillis() - t0,
            "Local OpenAI-compatible runtime (/v1/models) is UP.");
      }
      return new ProviderHealthStatus(
          false,
          profileName(),
          modelId(),
          endpoint(),
          lat,
          "Local model runtime returned HTTP " + res.statusCode());
    } catch (Exception ex) {
      return new ProviderHealthStatus(
          false,
          profileName(),
          modelId(),
          endpoint(),
          System.currentTimeMillis() - t0,
          "Local Qwen runtime unreachable at " + endpoint() + ": " + ex.getMessage());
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
              Map.of("role", "system", "content", request.systemPrompt() + "\n/no_think"),
              Map.of("role", "user", "content", request.userPrompt() + "\n/no_think")));
      payload.put("temperature", request.temperature());
      payload.put("max_tokens", request.maxTokens());
      payload.put("response_format", Map.of("type", "json_object"));

      String jsonBody = objectMapper.writeValueAsString(payload);
      HttpRequest httpReq =
          HttpRequest.newBuilder()
              .uri(URI.create(endpoint() + "/v1/chat/completions"))
              .timeout(Duration.ofMillis(Math.max(3000, request.timeoutMs())))
              .header("Content-Type", "application/json")
              .POST(HttpRequest.BodyPublishers.ofString(jsonBody))
              .build();

      HttpResponse<String> resp = httpClient.send(httpReq, HttpResponse.BodyHandlers.ofString());
      long latencyMs = System.currentTimeMillis() - t0;
      if (resp.statusCode() < 200 || resp.statusCode() >= 300) {
        throw new IllegalStateException(
            "Local model inference HTTP " + resp.statusCode() + ": " + resp.body());
      }

      Map<String, Object> parsed =
          objectMapper.readValue(resp.body(), new TypeReference<Map<String, Object>>() {});
      List<Map<String, Object>> choices = (List<Map<String, Object>>) parsed.get("choices");
      if (choices == null || choices.isEmpty()) {
        throw new IllegalStateException("Local model returned empty choices array.");
      }
      Map<String, Object> msg = (Map<String, Object>) choices.get(0).get("message");
      String content = msg != null && msg.get("content") != null ? String.valueOf(msg.get("content")) : "";

      Map<String, Object> usage =
          parsed.get("usage") instanceof Map<?, ?> u ? (Map<String, Object>) u : Map.of();
      int pTok = usage.get("prompt_tokens") instanceof Number n ? n.intValue() : 0;
      int cTok = usage.get("completion_tokens") instanceof Number n ? n.intValue() : 0;

      return new InferenceResponse(content, modelId(), profileName(), pTok, cTok, latencyMs);
    } catch (Exception ex) {
      throw new IllegalStateException(
          "Local Qwen model inference failed (" + endpoint() + "): " + ex.getMessage(), ex);
    }
  }

  @Override
  public Map<String, Object> metadata() {
    return Map.of(
        "profile", profileName(),
        "modelId", modelId(),
        "license", "Apache-2.0",
        "hfRepository", "https://huggingface.co/Qwen/Qwen3-4B-GGUF",
        "endpoint", endpoint());
  }
}
