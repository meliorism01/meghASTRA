package io.meghastra.ai;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;
import org.springframework.stereotype.Service;

/**
 * Executes structured JSON inference against the active Qwen ModelProvider with:
 * - <think>...</think> and markdown fence sanitization
 * - Strict required-key JSON schema validation
 * - Controlled repair retry while preserving raw model output for diagnostics on failure!
 */
@Service
public class InferenceService {
  private static final Pattern THINK_BLOCK =
      Pattern.compile("(?s)<think>.*?</think>");

  public record ValidatedInferenceResult(
      boolean success,
      String validationStatus, // VALIDATED, REPAIRED, FAILED_SCHEMA, MODEL_UNAVAILABLE
      Map<String, Object> structuredJson,
      String rawOutput,
      String modelProfile,
      String modelId,
      int promptTokens,
      int completionTokens,
      long latencyMs,
      int retryCount,
      String errorMessage) {}

  private final ModelHealthService modelHealthService;
  private final ModelConfigurationService configService;
  private final ObjectMapper objectMapper;

  public InferenceService(
      ModelHealthService modelHealthService,
      ModelConfigurationService configService,
      ObjectMapper objectMapper) {
    this.modelHealthService = modelHealthService;
    this.configService = configService;
    this.objectMapper = objectMapper;
  }

  public ValidatedInferenceResult executeStructuredJsonInference(
      String systemPrompt,
      String userPrompt,
      List<String> requiredTopLevelKeys) {
    ModelProvider provider = modelHealthService.resolveActiveProvider();
    ModelProvider.ProviderHealthStatus health = provider.checkHealth();
    if (!health.available()) {
      return new ValidatedInferenceResult(
          false,
          "MODEL_UNAVAILABLE",
          null,
          null,
          provider.profileName(),
          provider.modelId(),
          0,
          0,
          health.probeLatencyMs(),
          0,
          health.diagnosticMessage());
    }

    int maxRetries = Math.max(0, configService.getMaxRetries());
    String lastRaw = null;
    String lastError = null;
    int totalPromptTokens = 0;
    int totalCompletionTokens = 0;
    long totalLatencyMs = 0L;

    String currentPrompt = userPrompt;

    for (int attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        ModelProvider.InferenceResponse resp =
            provider.generateJson(
                new ModelProvider.InferenceRequest(
                    systemPrompt,
                    currentPrompt,
                    configService.getMaxTokens(),
                    configService.getTemperature(),
                    configService.getTimeoutMs()));

        lastRaw = resp.rawContent();
        totalPromptTokens += resp.promptTokens();
        totalCompletionTokens += resp.completionTokens();
        totalLatencyMs += resp.latencyMs();

        String cleaned = extractJsonObjectString(lastRaw);
        Map<String, Object> parsed =
            objectMapper.readValue(cleaned, new TypeReference<Map<String, Object>>() {});

        // Validate all required top-level schema keys
        for (String reqKey : requiredTopLevelKeys) {
          if (!parsed.containsKey(reqKey) || parsed.get(reqKey) == null) {
            throw new IllegalArgumentException(
                "Schema validation failed: missing required JSON key '" + reqKey + "'.");
          }
        }

        return new ValidatedInferenceResult(
            true,
            attempt == 0 ? "VALIDATED" : "REPAIRED",
            parsed,
            lastRaw,
            provider.profileName(),
            provider.modelId(),
            totalPromptTokens,
            totalCompletionTokens,
            totalLatencyMs,
            attempt,
            null);

      } catch (Exception ex) {
        lastError = ex.getMessage();
        // Prepare controlled repair prompt for next attempt
        currentPrompt =
            userPrompt
                + "\n\nREPAIR INSTRUCTION: Your previous response failed strict JSON schema validation ("
                + lastError
                + "). Return ONLY a single valid JSON object containing ALL of these exact top-level keys: "
                + requiredTopLevelKeys;
      }
    }

    return new ValidatedInferenceResult(
        false,
        lastRaw == null ? "MODEL_UNAVAILABLE" : "FAILED_SCHEMA",
        null,
        lastRaw,
        provider.profileName(),
        provider.modelId(),
        totalPromptTokens,
        totalCompletionTokens,
        totalLatencyMs,
        maxRetries,
        lastError);
  }

  public static String extractJsonObjectString(String raw) {
    if (raw == null) return "";
    String stripped = THINK_BLOCK.matcher(raw).replaceAll("").trim();
    if (stripped.startsWith("```")) {
      int firstNewline = stripped.indexOf('\n');
      if (firstNewline > 0) {
        stripped = stripped.substring(firstNewline + 1);
      }
      if (stripped.endsWith("```")) {
        stripped = stripped.substring(0, stripped.length() - 3);
      }
      stripped = stripped.trim();
    }
    int firstBrace = stripped.indexOf('{');
    int lastBrace = stripped.lastIndexOf('}');
    if (firstBrace >= 0 && lastBrace > firstBrace) {
      return stripped.substring(firstBrace, lastBrace + 1);
    }
    return stripped;
  }
}
