package io.meghastra.ai;

import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.stereotype.Service;

/**
 * Resolves the active ModelProvider (PRODUCTION vs LOCAL_DEV) and reports live runtime availability.
 */
@Service
public class ModelHealthService {
  private final ModelConfigurationService configService;
  private final QwenModelProvider qwenProdProvider;
  private final LocalModelProvider localDevProvider;

  public ModelHealthService(
      ModelConfigurationService configService,
      QwenModelProvider qwenProdProvider,
      LocalModelProvider localDevProvider) {
    this.configService = configService;
    this.qwenProdProvider = qwenProdProvider;
    this.localDevProvider = localDevProvider;
  }

  public ModelProvider resolveActiveProvider() {
    return "PRODUCTION".equalsIgnoreCase(configService.getActiveProfile())
        ? qwenProdProvider
        : localDevProvider;
  }

  public Map<String, Object> getComprehensiveModelStatus() {
    ModelProvider active = resolveActiveProvider();
    ModelProvider.ProviderHealthStatus activeHealth = active.checkHealth();

    Map<String, Object> out = new LinkedHashMap<>();
    out.put("activeProfile", active.profileName());
    out.put("activeModelId", active.modelId());
    out.put("activeEndpoint", active.endpoint());
    out.put("available", activeHealth.available());
    out.put("probeLatencyMs", activeHealth.probeLatencyMs());
    out.put("diagnosticMessage", activeHealth.diagnosticMessage());
    out.put("configuration", configService.getProfileSummary());
    return out;
  }
}
