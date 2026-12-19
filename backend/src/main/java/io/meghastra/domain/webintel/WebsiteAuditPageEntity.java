package io.meghastra.domain.webintel;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "website_audit_pages")
public class WebsiteAuditPageEntity {
  @Id
  @Column(length = 64)
  private String id;

  @Column(name = "audit_id", nullable = false, length = 64)
  private String auditId;

  @Column(nullable = false, length = 2048)
  private String url;

  @Column(name = "final_url", nullable = false, length = 2048)
  private String finalUrl;

  @Column(nullable = false)
  private int depth;

  @Column(name = "status_code", nullable = false)
  private int statusCode;

  @Column(length = 300)
  private String title;

  @Column(name = "meta_description", length = 600)
  private String metaDescription;

  @Column(name = "canonical_url", length = 2048)
  private String canonicalUrl;

  @Column(name = "html_bytes", nullable = false)
  private int htmlBytes;

  @Column(name = "ttfb_ms", nullable = false)
  private double ttfbMs;

  @Column(name = "response_time_ms", nullable = false)
  private double responseTimeMs;

  @Column(name = "script_count", nullable = false)
  private int scriptCount;

  @Column(name = "stylesheet_count", nullable = false)
  private int stylesheetCount;

  @Column(name = "image_count", nullable = false)
  private int imageCount;

  @Column(name = "form_count", nullable = false)
  private int formCount;

  public WebsiteAuditPageEntity() {}

  public String getId() { return id; }
  public void setId(String id) { this.id = id; }
  public String getAuditId() { return auditId; }
  public void setAuditId(String auditId) { this.auditId = auditId; }
  public String getUrl() { return url; }
  public void setUrl(String url) { this.url = url; }
  public String getFinalUrl() { return finalUrl; }
  public void setFinalUrl(String finalUrl) { this.finalUrl = finalUrl; }
  public int getDepth() { return depth; }
  public void setDepth(int depth) { this.depth = depth; }
  public int getStatusCode() { return statusCode; }
  public void setStatusCode(int statusCode) { this.statusCode = statusCode; }
  public String getTitle() { return title; }
  public void setTitle(String title) { this.title = title; }
  public String getMetaDescription() { return metaDescription; }
  public void setMetaDescription(String metaDescription) { this.metaDescription = metaDescription; }
  public String getCanonicalUrl() { return canonicalUrl; }
  public void setCanonicalUrl(String canonicalUrl) { this.canonicalUrl = canonicalUrl; }
  public int getHtmlBytes() { return htmlBytes; }
  public void setHtmlBytes(int htmlBytes) { this.htmlBytes = htmlBytes; }
  public double getTtfbMs() { return ttfbMs; }
  public void setTtfbMs(double ttfbMs) { this.ttfbMs = ttfbMs; }
  public double getResponseTimeMs() { return responseTimeMs; }
  public void setResponseTimeMs(double responseTimeMs) { this.responseTimeMs = responseTimeMs; }
  public int getScriptCount() { return scriptCount; }
  public void setScriptCount(int scriptCount) { this.scriptCount = scriptCount; }
  public int getStylesheetCount() { return stylesheetCount; }
  public void setStylesheetCount(int stylesheetCount) { this.stylesheetCount = stylesheetCount; }
  public int getImageCount() { return imageCount; }
  public void setImageCount(int imageCount) { this.imageCount = imageCount; }
  public int getFormCount() { return formCount; }
  public void setFormCount(int formCount) { this.formCount = formCount; }
}
