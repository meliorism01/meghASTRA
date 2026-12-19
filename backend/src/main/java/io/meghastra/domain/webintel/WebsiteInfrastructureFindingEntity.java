package io.meghastra.domain.webintel;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "website_infrastructure_findings")
public class WebsiteInfrastructureFindingEntity {
  @Id
  @Column(length = 64)
  private String id;

  @Column(name = "audit_id", nullable = false, unique = true, length = 64)
  private String auditId;

  @Column(nullable = false, length = 255)
  private String hostname;

  @Column(name = "resolved_ips_json", nullable = false, columnDefinition = "TEXT")
  private String resolvedIpsJson;

  @Column(name = "dns_records_json", nullable = false, columnDefinition = "TEXT")
  private String dnsRecordsJson;

  @Column(name = "http_protocol", length = 32)
  private String httpProtocol;

  @Column(name = "server_header", length = 255)
  private String serverHeader;

  @Column(name = "cdn_detected", nullable = false)
  private boolean cdnDetected;

  @Column(name = "cdn_provider", length = 120)
  private String cdnProvider;

  @Column(name = "reverse_proxy", length = 120)
  private String reverseProxy;

  @Column(length = 64)
  private String compression;

  @Column(name = "cache_control", length = 255)
  private String cacheControl;

  @Column(name = "hosting_indicators_json", nullable = false, columnDefinition = "TEXT")
  private String hostingIndicatorsJson;

  @Column(name = "tls_certificate_json", nullable = false, columnDefinition = "TEXT")
  private String tlsCertificateJson;

  public WebsiteInfrastructureFindingEntity() {}

  public String getId() { return id; }
  public void setId(String id) { this.id = id; }
  public String getAuditId() { return auditId; }
  public void setAuditId(String auditId) { this.auditId = auditId; }
  public String getHostname() { return hostname; }
  public void setHostname(String hostname) { this.hostname = hostname; }
  public String getResolvedIpsJson() { return resolvedIpsJson; }
  public void setResolvedIpsJson(String resolvedIpsJson) { this.resolvedIpsJson = resolvedIpsJson; }
  public String getDnsRecordsJson() { return dnsRecordsJson; }
  public void setDnsRecordsJson(String dnsRecordsJson) { this.dnsRecordsJson = dnsRecordsJson; }
  public String getHttpProtocol() { return httpProtocol; }
  public void setHttpProtocol(String httpProtocol) { this.httpProtocol = httpProtocol; }
  public String getServerHeader() { return serverHeader; }
  public void setServerHeader(String serverHeader) { this.serverHeader = serverHeader; }
  public boolean isCdnDetected() { return cdnDetected; }
  public void setCdnDetected(boolean cdnDetected) { this.cdnDetected = cdnDetected; }
  public String getCdnProvider() { return cdnProvider; }
  public void setCdnProvider(String cdnProvider) { this.cdnProvider = cdnProvider; }
  public String getReverseProxy() { return reverseProxy; }
  public void setReverseProxy(String reverseProxy) { this.reverseProxy = reverseProxy; }
  public String getCompression() { return compression; }
  public void setCompression(String compression) { this.compression = compression; }
  public String getCacheControl() { return cacheControl; }
  public void setCacheControl(String cacheControl) { this.cacheControl = cacheControl; }
  public String getHostingIndicatorsJson() { return hostingIndicatorsJson; }
  public void setHostingIndicatorsJson(String hostingIndicatorsJson) { this.hostingIndicatorsJson = hostingIndicatorsJson; }
  public String getTlsCertificateJson() { return tlsCertificateJson; }
  public void setTlsCertificateJson(String tlsCertificateJson) { this.tlsCertificateJson = tlsCertificateJson; }
}
