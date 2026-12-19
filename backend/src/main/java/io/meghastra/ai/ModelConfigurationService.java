package io.meghastra.ai;

import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

/**
 * Central configuration registry for Profile A (Production Qwen3.6-35B-A3B) and
 * Profile B (Local Development Qwen3-4B-GGUF Q4_K_M), including hardware preflight telemetry.
 */
@Service
public class ModelConfigurationService {
  private volatile String activeProfile;
  private final int timeoutMs;
  private final int maxTokens;
  private final double temperature;
  private final int maxRetries;

  private final String prodModelId;
  private final String prodEndpoint;
  private final String prodApiKey;

  private final String localModelId;
  private final String localEndpoint;

  public ModelConfigurationService(
      @Value("${meghastra.ai.active-profile:LOCAL_DEV}") String activeProfile,
      @Value("${meghastra.ai.timeout-ms:45000}") int timeoutMs,
      @Value("${meghastra.ai.max-tokens:1400}") int maxTokens,
      @Value("${meghastra.ai.temperature:0.15}") double temperature,
      @Value("${meghastra.ai.max-retries:2}") int maxRetries,
      @Value("${meghastra.ai.production.model-id:Qwen/Qwen3.6-35B-A3B}") String prodModelId,
      @Value("${meghastra.ai.production.endpoint:http://127.0.0.1:8000}") String prodEndpoint,
      @Value("${meghastra.ai.production.api-key:}") String prodApiKey,
      @Value("${meghastra.ai.local-dev.model-id:Qwen/Qwen3-4B-Q4_K_M}") String localModelId,
      @Value("${meghastra.ai.local-dev.endpoint:http://127.0.0.1:8085}") String localEndpoint) {
    this.activeProfile = activeProfile == null ? "LOCAL_DEV" : activeProfile.trim().toUpperCase();
    this.timeoutMs = timeoutMs;
    this.maxTokens = maxTokens;
    this.temperature = temperature;
    this.maxRetries = maxRetries;
    this.prodModelId = prodModelId;
    this.prodEndpoint = prodEndpoint.replaceAll("/+$", "");
    this.prodApiKey = prodApiKey;
    this.localModelId = localModelId;
    this.localEndpoint = localEndpoint.replaceAll("/+$", "");
  }

  public String getActiveProfile() { return activeProfile; }
  public void setActiveProfile(String profile) {
    if (profile != null && !profile.isBlank()) {
      this.activeProfile = profile.trim().toUpperCase();
    }
  }

  public int getTimeoutMs() { return timeoutMs; }
  public int getMaxTokens() { return maxTokens; }
  public double getTemperature() { return temperature; }
  public int getMaxRetries() { return maxRetries; }
  public String getProdModelId() { return prodModelId; }
  public String getProdEndpoint() { return prodEndpoint; }
  public String getProdApiKey() { return prodApiKey; }
  public String getLocalModelId() { return localModelId; }
  public String getLocalEndpoint() { return localEndpoint; }

  public Map<String, Object> getProfileSummary() {
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("activeProfile", activeProfile);
    out.put("timeoutMs", timeoutMs);
    out.put("maxTokens", maxTokens);
    out.put("temperature", temperature);
    out.put("maxRetries", maxRetries);
    out.put(
        "productionProfile",
        Map.of(
            "profile", "PRODUCTION",
            "modelId", prodModelId,
            "repository", "https://huggingface.co/Qwen/Qwen3.6-35B-A3B",
            "license", "Apache-2.0",
            "endpoint", prodEndpoint,
            "estimatedQ4MemoryGB", 23.5,
            "recommendedHardware", "NVIDIA A10G / L4 / A100 (>= 24 GB VRAM)"));
    out.put(
        "localDevProfile",
        Map.of(
            "profile", "LOCAL_DEV",
            "modelId", localModelId,
            "repository", "https://huggingface.co/Qwen/Qwen3-4B-GGUF",
            "license", "Apache-2.0",
            "endpoint", localEndpoint,
            "estimatedQ4MemoryGB", 2.6,
            "preflightDecision",
                "Selected for local execution on NVIDIA RTX 4050 (6 GB VRAM / 15.65 GB System RAM) because Qwen3.6-35B-A3B Q4_K_M (~20.5 GB weights + KV cache) exceeds 6 GB VRAM and available system RAM."));
    return out;
  }
}
