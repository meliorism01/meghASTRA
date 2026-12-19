package io.meghastra.domain.webintel;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "website_security_findings")
public class WebsiteSecurityFindingEntity {
  @Id
  @Column(length = 64)
  private String id;

  @Column(name = "audit_id", nullable = false, unique = true, length = 64)
  private String auditId;

  @Column(name = "https_available", nullable = false)
  private boolean httpsAvailable;

  @Column(name = "redirected_to_https", nullable = false)
  private boolean redirectedToHttps;

  @Column(name = "tls_certificate_valid", nullable = false)
  private boolean tlsCertificateValid;

  @Column(name = "hsts_present", nullable = false)
  private boolean hstsPresent;

  @Column(name = "csp_present", nullable = false)
  private boolean cspPresent;

  @Column(name = "x_content_type_options_nosniff", nullable = false)
  private boolean xContentTypeOptionsNosniff;

  @Column(name = "referrer_policy_present", nullable = false)
  private boolean referrerPolicyPresent;

  @Column(name = "permissions_policy_present", nullable = false)
  private boolean permissionsPolicyPresent;

  @Column(name = "mixed_content_detected", nullable = false)
  private boolean mixedContentDetected;

  @Column(name = "passive_header_hygiene_pct", nullable = false)
  private int passiveHeaderHygienePct;

  @Column(name = "missing_headers_json", nullable = false, columnDefinition = "TEXT")
  private String missingHeadersJson;

  @Column(name = "cookies_json", nullable = false, columnDefinition = "TEXT")
  private String cookiesJson;

  public WebsiteSecurityFindingEntity() {}

  public String getId() { return id; }
  public void setId(String id) { this.id = id; }
  public String getAuditId() { return auditId; }
  public void setAuditId(String auditId) { this.auditId = auditId; }
  public boolean isHttpsAvailable() { return httpsAvailable; }
  public void setHttpsAvailable(boolean httpsAvailable) { this.httpsAvailable = httpsAvailable; }
  public boolean isRedirectedToHttps() { return redirectedToHttps; }
  public void setRedirectedToHttps(boolean redirectedToHttps) { this.redirectedToHttps = redirectedToHttps; }
  public boolean isTlsCertificateValid() { return tlsCertificateValid; }
  public void setTlsCertificateValid(boolean tlsCertificateValid) { this.tlsCertificateValid = tlsCertificateValid; }
  public boolean isHstsPresent() { return hstsPresent; }
  public void setHstsPresent(boolean hstsPresent) { this.hstsPresent = hstsPresent; }
  public boolean isCspPresent() { return cspPresent; }
  public void setCspPresent(boolean cspPresent) { this.cspPresent = cspPresent; }
  public boolean isxContentTypeOptionsNosniff() { return xContentTypeOptionsNosniff; }
  public void setxContentTypeOptionsNosniff(boolean xContentTypeOptionsNosniff) { this.xContentTypeOptionsNosniff = xContentTypeOptionsNosniff; }
  public boolean isReferrerPolicyPresent() { return referrerPolicyPresent; }
  public void setReferrerPolicyPresent(boolean referrerPolicyPresent) { this.referrerPolicyPresent = referrerPolicyPresent; }
  public boolean isPermissionsPolicyPresent() { return permissionsPolicyPresent; }
  public void setPermissionsPolicyPresent(boolean permissionsPolicyPresent) { this.permissionsPolicyPresent = permissionsPolicyPresent; }
  public boolean isMixedContentDetected() { return mixedContentDetected; }
  public void setMixedContentDetected(boolean mixedContentDetected) { this.mixedContentDetected = mixedContentDetected; }
  public int getPassiveHeaderHygienePct() { return passiveHeaderHygienePct; }
  public void setPassiveHeaderHygienePct(int passiveHeaderHygienePct) { this.passiveHeaderHygienePct = passiveHeaderHygienePct; }
  public String getMissingHeadersJson() { return missingHeadersJson; }
  public void setMissingHeadersJson(String missingHeadersJson) { this.missingHeadersJson = missingHeadersJson; }
  public String getCookiesJson() { return cookiesJson; }
  public void setCookiesJson(String cookiesJson) { this.cookiesJson = cookiesJson; }
}
