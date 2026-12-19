package io.meghastra.ai;

import java.util.Map;

/**
 * Interchangeable Open-Weight AI Model Provider Contract.
 * Implemented identically by QwenModelProvider (Profile A: Qwen/Qwen3.6-35B-A3B)
 * and LocalModelProvider (Profile B: Qwen/Qwen3-4B-GGUF Q4_K_M).
 */
public interface ModelProvider {

  record InferenceRequest(
      String systemPrompt,
      String userPrompt,
      int maxTokens,
      double temperature,
      int timeoutMs) {}

  record InferenceResponse(
      String rawContent,
      String modelId,
      String profileName,
      int promptTokens,
      int completionTokens,
      long latencyMs) {}

  record ProviderHealthStatus(
      boolean available,
      String profileName,
      String modelId,
      String endpoint,
      long probeLatencyMs,
      String diagnosticMessage) {}

  String profileName();

  String modelId();

  String endpoint();

  ProviderHealthStatus checkHealth();

  InferenceResponse generateJson(InferenceRequest request);

  Map<String, Object> metadata();
}
