package io.meghastra.domain.webintel;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "website_performance_findings")
public class WebsitePerformanceFindingEntity {
  @Id
  @Column(length = 64)
  private String id;

  @Column(name = "audit_id", nullable = false, unique = true, length = 64)
  private String auditId;

  @Column(name = "measurement_environment", nullable = false, length = 255)
  private String measurementEnvironment;

  @Column(name = "dns_lookup_ms", nullable = false)
  private double dnsLookupMs;

  @Column(name = "tcp_connect_ms", nullable = false)
  private double tcpConnectMs;

  @Column(name = "tls_handshake_ms")
  private Double tlsHandshakeMs;

  @Column(name = "ttfb_ms", nullable = false)
  private double ttfbMs;

  @Column(name = "total_response_ms", nullable = false)
  private double totalResponseMs;

  @Column(name = "html_transfer_bytes", nullable = false)
  private int htmlTransferBytes;

  @Column(name = "sampled_js_bytes", nullable = false)
  private int sampledJsBytes;

  @Column(name = "sampled_css_bytes", nullable = false)
  private int sampledCssBytes;

  @Column(name = "sampled_image_bytes", nullable = false)
  private int sampledImageBytes;

  @Column(name = "total_resource_references", nullable = false)
  private int totalResourceReferences;

  @Column(name = "compression_enabled", nullable = false)
  private boolean compressionEnabled;

  @Column(name = "caching_configured", nullable = false)
  private boolean cachingConfigured;

  @Column(name = "lighthouse_json", nullable = false, columnDefinition = "TEXT")
  private String lighthouseJson;

  public WebsitePerformanceFindingEntity() {}

  public String getId() { return id; }
  public void setId(String id) { this.id = id; }
  public String getAuditId() { return auditId; }
  public void setAuditId(String auditId) { this.auditId = auditId; }
  public String getMeasurementEnvironment() { return measurementEnvironment; }
  public void setMeasurementEnvironment(String measurementEnvironment) { this.measurementEnvironment = measurementEnvironment; }
  public double getDnsLookupMs() { return dnsLookupMs; }
  public void setDnsLookupMs(double dnsLookupMs) { this.dnsLookupMs = dnsLookupMs; }
  public double getTcpConnectMs() { return tcpConnectMs; }
  public void setTcpConnectMs(double tcpConnectMs) { this.tcpConnectMs = tcpConnectMs; }
  public Double getTlsHandshakeMs() { return tlsHandshakeMs; }
  public void setTlsHandshakeMs(Double tlsHandshakeMs) { this.tlsHandshakeMs = tlsHandshakeMs; }
  public double getTtfbMs() { return ttfbMs; }
  public void setTtfbMs(double ttfbMs) { this.ttfbMs = ttfbMs; }
  public double getTotalResponseMs() { return totalResponseMs; }
  public void setTotalResponseMs(double totalResponseMs) { this.totalResponseMs = totalResponseMs; }
  public int getHtmlTransferBytes() { return htmlTransferBytes; }
  public void setHtmlTransferBytes(int htmlTransferBytes) { this.htmlTransferBytes = htmlTransferBytes; }
  public int getSampledJsBytes() { return sampledJsBytes; }
  public void setSampledJsBytes(int sampledJsBytes) { this.sampledJsBytes = sampledJsBytes; }
  public int getSampledCssBytes() { return sampledCssBytes; }
  public void setSampledCssBytes(int sampledCssBytes) { this.sampledCssBytes = sampledCssBytes; }
  public int getSampledImageBytes() { return sampledImageBytes; }
  public void setSampledImageBytes(int sampledImageBytes) { this.sampledImageBytes = sampledImageBytes; }
  public int getTotalResourceReferences() { return totalResourceReferences; }
  public void setTotalResourceReferences(int totalResourceReferences) { this.totalResourceReferences = totalResourceReferences; }
  public boolean isCompressionEnabled() { return compressionEnabled; }
  public void setCompressionEnabled(boolean compressionEnabled) { this.compressionEnabled = compressionEnabled; }
  public boolean isCachingConfigured() { return cachingConfigured; }
  public void setCachingConfigured(boolean cachingConfigured) { this.cachingConfigured = cachingConfigured; }
  public String getLighthouseJson() { return lighthouseJson; }
  public void setLighthouseJson(String lighthouseJson) { this.lighthouseJson = lighthouseJson; }
}
