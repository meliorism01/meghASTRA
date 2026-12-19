package io.meghastra.service.sim;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.meghastra.domain.sim.SimulationProfileEntity;
import io.meghastra.repository.sim.SimulationProfileRepository;
import jakarta.annotation.PostConstruct;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/**
 * Part 3 — Platform-Specific Workload Intelligence Profile Engine.
 * Provides 8 built-in customizable workload profiles distinguishing PLATFORM_DEFAULT vs USER_PROVIDED assumptions.
 */
@Service
public class PlatformWorkloadProfileService {
  private final SimulationProfileRepository profileRepo;
  private final ObjectMapper objectMapper;

  public PlatformWorkloadProfileService(
      SimulationProfileRepository profileRepo, ObjectMapper objectMapper) {
    this.profileRepo = profileRepo;
    this.objectMapper = objectMapper;
  }

  @PostConstruct
  @Transactional
  public void seedBuiltInProfiles() {
    if (!profileRepo.findByBuiltinTrueOrderByDisplayNameAsc().isEmpty()) {
      return;
    }

    List<SimulationProfileEntity> builtins = List.of(
        buildProfile(
            "prf-college-erp",
            "college-erp",
            "College ERP / Educational Portal",
            "Education",
            List.of(
                ep("POST", "/api/auth/login", 22, "Student & faculty login rush"),
                ep("GET", "/api/timetable/current", 28, "Timetable & attendance view"),
                ep("POST", "/api/exams/register", 18, "Examination registration write"),
                ep("GET", "/api/results/semester", 20, "Result announcement burst"),
                ep("GET", "/api/documents/transcript", 12, "Academic PDF download")),
            "synchronized-spike",
            "68:32",
            6.4,
            42.0,
            "MODERATE_RELATIONAL",
            62.0,
            6.5,
            List.of("Relational DB (ACID)", "Session Auth Store", "Object Storage PDF Vault"),
            List.of("dns", "cdn", "security", "load-balancer", "app-server", "cache", "database", "storage", "backup", "monitoring"),
            Map.of("healthyP95Ms", 180, "degradedP95Ms", 380, "maxErrorRatePct", 1.0, "maxCpuPct", 78, "maxDbConnPct", 80),
            "Academic portals experience synchronized 08:30–10:30 login & exam result spikes; session locks and DB connection pools saturate before CPU."),

        buildProfile(
            "prf-ecommerce",
            "ecommerce",
            "E-Commerce Storefront & Checkout",
            "Retail E-Commerce",
            List.of(
                ep("GET", "/api/catalog/products", 36, "Product catalog browse"),
                ep("GET", "/api/catalog/search?q=deals", 26, "Faceted search query"),
                ep("POST", "/api/cart/items", 18, "Shopping cart mutation"),
                ep("POST", "/api/checkout/validate", 12, "Inventory lock & checkout validation"),
                ep("POST", "/api/orders/sandbox-confirm", 8, "Sandbox order placement (no live payment)")),
            "bursty-pareto",
            "78:22",
            8.2,
            68.0,
            "HIGH_TRANSACTIONAL",
            78.0,
            5.0,
            List.of("Edge CDN", "Redis Cart/Catalog Cache", "ACID Order Database", "Search Index"),
            List.of("dns", "cdn", "security", "load-balancer", "app-server", "cache", "database", "storage", "backup", "monitoring"),
            Map.of("healthyP95Ms", 140, "degradedP95Ms", 300, "maxErrorRatePct", 0.5, "maxCpuPct", 75, "maxDbConnPct", 75),
            "Never sends real payment requests; payment callbacks are strictly simulated or restricted to authorized sandbox endpoints."),

        buildProfile(
            "prf-food-delivery",
            "food-delivery",
            "Hyperlocal Food Delivery Platform",
            "Logistics & Commerce",
            List.of(
                ep("GET", "/api/restaurants/nearby", 32, "Geospatial restaurant discovery"),
                ep("GET", "/api/menus/restaurant", 28, "Menu & surge pricing lookup"),
                ep("POST", "/api/orders/dispatch", 15, "Order placement & courier match"),
                ep("GET", "/api/orders/live-status", 25, "Real-time delivery tracking poll")),
            "diurnal-wave",
            "72:28",
            5.5,
            34.0,
            "GEOSPATIAL_REALTIME",
            74.0,
            4.2,
            List.of("Geospatial Index / Redis Geo", "Order Relational DB", "Maps/Routing External API"),
            List.of("dns", "cdn", "security", "load-balancer", "compute", "cache", "database", "monitoring"),
            Map.of("healthyP95Ms", 120, "degradedP95Ms", 260, "maxErrorRatePct", 0.8, "maxCpuPct", 75, "maxDbConnPct", 78),
            "Dual lunch (12:30) and dinner (20:00) surges with high-frequency rider telemetry reads and location dependency latency."),

        buildProfile(
            "prf-saas",
            "saas",
            "Multi-Tenant B2B SaaS Application",
            "B2B SaaS",
            List.of(
                ep("POST", "/api/v1/auth/token", 12, "JWT / SSO token exchange"),
                ep("GET", "/api/v1/dashboard/summary", 30, "Tenant analytics dashboard"),
                ep("POST", "/api/v1/records", 24, "Multi-tenant CRUD write"),
                ep("GET", "/api/v1/search", 20, "Scoped workspace search"),
                ep("GET", "/api/v1/reports/export", 14, "Background report generation")),
            "poisson",
            "70:30",
            9.0,
            48.0,
            "MODERATE_RELATIONAL",
            70.0,
            2.5,
            List.of("Row-Level Security PostgreSQL", "Redis Tenant Cache", "Async Worker Queue"),
            List.of("dns", "cdn", "security", "load-balancer", "app-server", "cache", "database", "storage", "backup", "monitoring"),
            Map.of("healthyP95Ms", 160, "degradedP95Ms", 340, "maxErrorRatePct", 0.5, "maxCpuPct", 78, "maxDbConnPct", 78),
            "Business-hours steady Poisson arrival with noisy-neighbor tenant query risk on shared database pools."),

        buildProfile(
            "prf-social-media",
            "social-media",
            "Social Media & Community Feed",
            "Social & Consumer",
            List.of(
                ep("GET", "/api/feed/timeline", 44, "Personalized fan-out feed load"),
                ep("POST", "/api/posts/like", 22, "High-velocity counter write"),
                ep("POST", "/api/posts/comment", 14, "Comment fan-out write"),
                ep("GET", "/api/users/profile", 12, "Profile & follower graph"),
                ep("POST", "/api/media/upload-init", 8, "Media upload presigned URL")),
            "bursty-pareto",
            "84:16",
            12.0,
            95.0,
            "FANOUT_CACHE_INTENSIVE",
            88.0,
            7.5,
            List.of("Global Media CDN", "Redis Timeline Cache", "Primary + Read Replica DB", "Object Storage"),
            List.of("dns", "cdn", "security", "load-balancer", "compute", "cache", "database", "storage", "monitoring"),
            Map.of("healthyP95Ms", 130, "degradedP95Ms", 280, "maxErrorRatePct", 1.0, "maxCpuPct", 80, "maxDbConnPct", 80),
            "Viral Pareto bursts require >=85% cache offload to prevent timeline fan-out queries from overwhelming primary storage."),

        buildProfile(
            "prf-video-streaming",
            "video-streaming",
            "Video Streaming & Media Delivery",
            "Media & Streaming",
            List.of(
                ep("POST", "/api/stream/session", 10, "Playback session & DRM token"),
                ep("GET", "/media/hls/manifest.m3u8", 20, "Adaptive bitrate manifest"),
                ep("GET", "/media/hls/segment-01.ts", 55, "Media chunk delivery"),
                ep("GET", "/api/catalog/metadata", 15, "Title metadata & recommendations")),
            "diurnal-wave",
            "94:6",
            2.4,
            512.0,
            "BANDWIDTH_INTENSIVE",
            92.0,
            3.8,
            List.of("Multi-PoP Edge CDN", "Origin Shield Object Storage", "Session Metadata Store"),
            List.of("dns", "cdn", "security", "load-balancer", "compute", "cache", "storage", "monitoring"),
            Map.of("healthyP95Ms", 150, "degradedP95Ms", 320, "maxErrorRatePct", 0.5, "maxCpuPct", 78, "maxDbConnPct", 75),
            "HTTP load tests measure manifest/segment HTTP delivery latency and origin bandwidth only—not client-side video decoder buffering or perceptual playback QoE."),

        buildProfile(
            "prf-ai-ml",
            "ai-ml",
            "AI / LLM Inference & Embedding Platform",
            "AI / Data Intensive",
            List.of(
                ep("POST", "/v1/chat/completions", 45, "Token generation inference"),
                ep("POST", "/v1/embeddings", 30, "Vector embedding batch"),
                ep("GET", "/v1/models/health", 15, "Model worker readiness"),
                ep("POST", "/v1/rag/retrieve", 10, "Vector similarity search")),
            "poisson",
            "60:40",
            18.5,
            28.0,
            "COMPUTE_GPU_HEAVY",
            35.0,
            3.0,
            List.of("GPU/CPU Inference Workers", "Vector / Relational DB", "Request Queue & Rate Limiter"),
            List.of("dns", "security", "load-balancer", "compute", "cache", "database", "storage", "monitoring"),
            Map.of("healthyP95Ms", 850, "degradedP95Ms", 2200, "maxErrorRatePct", 1.5, "maxCpuPct", 85, "maxDbConnPct", 80),
            "Compute/VRAM bound with longer service times per request; queueing delay grows sharply as worker slot utilization approaches 85%."),

        buildProfile(
            "prf-cms",
            "cms",
            "Content Management & Digital Publishing",
            "Media & Publishing",
            List.of(
                ep("GET", "/articles/featured", 45, "SSR / cached article page"),
                ep("GET", "/category/technology", 25, "Category listing"),
                ep("GET", "/api/search?q=cloud", 15, "Full-text content search"),
                ep("POST", "/cms/editor/publish", 8, "Editorial publish & cache purge"),
                ep("POST", "/cms/media/upload", 7, "Asset upload to object storage")),
            "bursty-pareto",
            "90:10",
            4.2,
            84.0,
            "READ_CACHE_DOMINANT",
            86.0,
            4.5,
            List.of("Edge CDN Cache", "SSR / CMS App Tier", "Relational Content DB", "Media Object Bucket"),
            List.of("dns", "cdn", "security", "load-balancer", "app-server", "cache", "database", "storage", "backup", "monitoring"),
            Map.of("healthyP95Ms", 130, "degradedP95Ms", 290, "maxErrorRatePct", 0.8, "maxCpuPct", 78, "maxDbConnPct", 78),
            "Breaking-news traffic spikes rely on high CDN & Redis cache hit ratios; editorial publish purges temporarily spike origin DB reads."));

    profileRepo.saveAll(builtins);
  }

  public List<Map<String, Object>> listProfiles(String organizationId) {
    seedBuiltInProfiles();
    List<SimulationProfileEntity> list = new ArrayList<>(profileRepo.findByBuiltinTrueOrderByDisplayNameAsc());
    if (organizationId != null && !organizationId.isBlank()) {
      list.addAll(profileRepo.findByOrganizationIdOrderByUpdatedAtDesc(organizationId));
    }
    return list.stream().map(this::toDto).toList();
  }

  public Map<String, Object> getProfileByCode(String code, String organizationId) {
    seedBuiltInProfiles();
    String clean = code == null ? "college-erp" : code.trim().toLowerCase(Locale.ROOT);
    if ("saas-app".equals(clean)) clean = "saas";
    final String lookup = clean;
    if (organizationId != null) {
      var custom =
          profileRepo.findByOrganizationIdOrderByUpdatedAtDesc(organizationId).stream()
              .filter(p -> lookup.equalsIgnoreCase(p.getProfileCode()))
              .findFirst();
      if (custom.isPresent()) return toDto(custom.get());
    }
    SimulationProfileEntity entity =
        profileRepo
            .findFirstByProfileCodeAndBuiltinTrue(lookup)
            .orElseGet(
                () ->
                    profileRepo
                        .findFirstByProfileCodeAndBuiltinTrue("college-erp")
                        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Profile not found.")));
    return toDto(entity);
  }

  @Transactional
  public Map<String, Object> saveCustomProfile(
      String baseCode, Map<String, Object> overrides, String organizationId) {
    Map<String, Object> base = getProfileByCode(baseCode, organizationId);
    SimulationProfileEntity custom = new SimulationProfileEntity();
    custom.setId("prf-cust-" + UUID.randomUUID().toString().substring(0, 8));
    custom.setOrganizationId(organizationId);
    custom.setProfileCode(
        overrides.get("profileCode") != null
            ? String.valueOf(overrides.get("profileCode"))
            : baseCode + "-custom");
    custom.setDisplayName(
        String.valueOf(overrides.getOrDefault("displayName", base.get("displayName") + " (Customized)")));
    custom.setCategory(String.valueOf(overrides.getOrDefault("category", base.get("category"))));
    custom.setBuiltin(false);
    custom.setDefaultEndpointsJson(
        writeJson(overrides.getOrDefault("defaultEndpoints", base.get("defaultEndpoints"))));
    custom.setArrivalDistribution(
        String.valueOf(overrides.getOrDefault("arrivalDistribution", base.get("arrivalDistribution"))));
    custom.setReadWriteRatio(
        String.valueOf(overrides.getOrDefault("readWriteRatio", base.get("readWriteRatio"))));
    custom.setAvgReqPayloadKb(toDouble(overrides.get("avgReqPayloadKb"), (Double) base.get("avgReqPayloadKb")));
    custom.setAvgResPayloadKb(toDouble(overrides.get("avgResPayloadKb"), (Double) base.get("avgResPayloadKb")));
    custom.setRequestComplexity(
        String.valueOf(overrides.getOrDefault("requestComplexity", base.get("requestComplexity"))));
    custom.setCacheHitRatioPct(
        toDouble(overrides.get("cacheHitRatioPct"), (Double) base.get("cacheHitRatioPct")));
    custom.setBurstMultiplier(
        toDouble(overrides.get("burstMultiplier"), (Double) base.get("burstMultiplier")));
    custom.setDependenciesJson(writeJson(overrides.getOrDefault("dependencies", base.get("dependencies"))));
    custom.setExpectedIrmComponentsJson(
        writeJson(overrides.getOrDefault("expectedIrmComponents", base.get("expectedIrmComponents"))));
    custom.setSloThresholdsJson(writeJson(overrides.getOrDefault("sloThresholds", base.get("sloThresholds"))));
    custom.setDisclaimer(String.valueOf(overrides.getOrDefault("disclaimer", base.get("disclaimer"))));
    custom.setUpdatedAt(Instant.now());

    if (organizationId != null) {
      profileRepo.save(custom);
    }
    Map<String, Object> dto = toDto(custom);
    dto.put("parameterSource", "USER_CUSTOMIZED");
    return dto;
  }

  public Map<String, Object> toDto(SimulationProfileEntity p) {
    Map<String, Object> m = new LinkedHashMap<>();
    m.put("id", p.getId());
    m.put("profileCode", p.getProfileCode());
    m.put("displayName", p.getDisplayName());
    m.put("category", p.getCategory());
    m.put("isBuiltin", p.isBuiltin());
    m.put("parameterSource", p.isBuiltin() ? "PLATFORM_DEFAULT" : "USER_CUSTOMIZED");
    m.put("defaultEndpoints", parseList(p.getDefaultEndpointsJson()));
    m.put("arrivalDistribution", p.getArrivalDistribution());
    m.put("readWriteRatio", p.getReadWriteRatio());
    m.put("avgReqPayloadKb", p.getAvgReqPayloadKb());
    m.put("avgResPayloadKb", p.getAvgResPayloadKb());
    m.put("requestComplexity", p.getRequestComplexity());
    m.put("cacheHitRatioPct", p.getCacheHitRatioPct());
    m.put("burstMultiplier", p.getBurstMultiplier());
    m.put("dependencies", parseList(p.getDependenciesJson()));
    m.put("expectedIrmComponents", parseList(p.getExpectedIrmComponentsJson()));
    m.put("sloThresholds", parseMap(p.getSLOThresholdsJson()));
    m.put("disclaimer", p.getDisclaimer());
    return m;
  }

  private SimulationProfileEntity buildProfile(
      String id,
      String code,
      String name,
      String cat,
      List<Map<String, Object>> endpoints,
      String arrival,
      String rw,
      double reqKb,
      double resKb,
      String complexity,
      double cacheHit,
      double burst,
      List<String> deps,
      List<String> irmComps,
      Map<String, Object> slos,
      String disclaimer) {
    SimulationProfileEntity e = new SimulationProfileEntity();
    e.setId(id);
    e.setProfileCode(code);
    e.setDisplayName(name);
    e.setCategory(cat);
    e.setBuiltin(true);
    e.setDefaultEndpointsJson(writeJson(endpoints));
    e.setArrivalDistribution(arrival);
    e.setReadWriteRatio(rw);
    e.setAvgReqPayloadKb(reqKb);
    e.setAvgResPayloadKb(resKb);
    e.setRequestComplexity(complexity);
    e.setCacheHitRatioPct(cacheHit);
    e.setBurstMultiplier(burst);
    e.setDependenciesJson(writeJson(deps));
    e.setExpectedIrmComponentsJson(writeJson(irmComps));
    e.setSloThresholdsJson(writeJson(slos));
    e.setDisclaimer(disclaimer);
    return e;
  }

  private static Map<String, Object> ep(String method, String path, int weightPct, String operation) {
    return Map.of("method", method, "path", path, "weightPct", weightPct, "operation", operation);
  }

  private String writeJson(Object v) {
    try {
      return objectMapper.writeValueAsString(v);
    } catch (Exception e) {
      return "[]";
    }
  }

  private List<Object> parseList(String j) {
    try {
      return objectMapper.readValue(j, new TypeReference<List<Object>>() {});
    } catch (Exception e) {
      return List.of();
    }
  }

  private Map<String, Object> parseMap(String j) {
    try {
      return objectMapper.readValue(j, new TypeReference<LinkedHashMap<String, Object>>() {});
    } catch (Exception e) {
      return Map.of();
    }
  }

  private double toDouble(Object v, double fb) {
    if (v instanceof Number n) return n.doubleValue();
    if (v != null) {
      try {
        return Double.parseDouble(String.valueOf(v));
      } catch (Exception ignored) {
      }
    }
    return fb;
  }
}
