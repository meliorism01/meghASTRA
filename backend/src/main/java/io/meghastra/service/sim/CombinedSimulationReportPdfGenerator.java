package io.meghastra.service.sim;

import com.lowagie.text.Document;
import com.lowagie.text.Element;
import com.lowagie.text.Font;
import com.lowagie.text.PageSize;
import com.lowagie.text.Paragraph;
import com.lowagie.text.Phrase;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import io.meghastra.domain.sim.SimulationBottleneckEntity;
import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Component;

/**
 * Part 12 Phase 6 — Generates the Combined Website Intelligence, Canonical IRM Architecture,
 * Deterministic Cost, Multi-Cloud Comparison, Simulation & AI Optimization PDF Report.
 */
@Component
public class CombinedSimulationReportPdfGenerator {
  private static final Color NAVY = new Color(10, 37, 64);
  private static final Color COBALT = new Color(36, 89, 201);
  private static final Color SLATE = new Color(66, 84, 102);
  private static final Color BORDER = new Color(220, 230, 245);
  private static final Color ROW_BG = new Color(248, 251, 255);

  @SuppressWarnings("unchecked")
  public byte[] renderCombinedPdf(Map<String, Object> bundle) {
    ByteArrayOutputStream out = new ByteArrayOutputStream();
    Document doc = new Document(PageSize.A4, 38, 38, 42, 42);
    try {
      PdfWriter.getInstance(doc, out);
      doc.open();

      Font eyebrowFont = new Font(Font.HELVETICA, 8.5f, Font.BOLD, COBALT);
      Font titleFont = new Font(Font.HELVETICA, 17f, Font.BOLD, NAVY);
      Font h2Font = new Font(Font.HELVETICA, 12f, Font.BOLD, NAVY);
      Font bodyFont = new Font(Font.HELVETICA, 9.5f, Font.NORMAL, SLATE);
      Font boldFont = new Font(Font.HELVETICA, 9.5f, Font.BOLD, NAVY);

      doc.add(new Paragraph("MEGHASTRA · DESIGN → RECOMMEND → CALCULATE → SIMULATE → COMPARE → OPTIMIZE", eyebrowFont));
      Paragraph title = new Paragraph("COMBINED INFRASTRUCTURE, COST & SIMULATION REPORT", titleFont);
      title.setSpacingBefore(3f);
      title.setSpacingAfter(12f);
      doc.add(title);

      Map<String, Object> job =
          bundle.get("simulationJob") instanceof Map<?, ?> m ? (Map<String, Object>) m : Map.of();
      Map<String, Object> res =
          job.get("results") instanceof Map<?, ?> m ? (Map<String, Object>) m : Map.of();
      Map<String, Object> cost =
          res.get("costBreakdown") instanceof Map<?, ?> m ? (Map<String, Object>) m : Map.of();

      PdfPTable meta = new PdfPTable(new float[] {32f, 68f});
      meta.setWidthPercentage(100f);
      addCell(meta, "Generated At", Instant.now().toString(), boldFont, bodyFont);
      addCell(meta, "Simulation Job ID", String.valueOf(job.getOrDefault("jobId", "N/A")), boldFont, bodyFont);
      addCell(meta, "Simulation Mode & Provenance", job.getOrDefault("simulationMode", "THEORETICAL") + " · " + job.getOrDefault("provenance", "SIMULATED_THEORETICAL_ESTIMATE"), boldFont, bodyFont);
      addCell(meta, "Workload Profile", String.valueOf(job.getOrDefault("profileCode", "college-erp")), boldFont, bodyFont);
      addCell(meta, "Canonical IRM & Pricing Version", job.getOrDefault("irmVersion", "v1.0.0") + " · Pricing " + job.getOrDefault("pricingVersion", "v2026.12"), boldFont, bodyFont);
      addCell(meta, "Performance Status", String.valueOf(res.getOrDefault("performanceStatus", "HEALTHY")), boldFont, bodyFont);
      doc.add(meta);

      // Section 1: Simulation & Load Test Metrics
      addSectionTitle(doc, "01. Simulation & Performance Telemetry (" + res.getOrDefault("provenance", "SIMULATED_THEORETICAL_ESTIMATE") + ")", h2Font);
      doc.add(new Paragraph("Telemetry Notice: " + res.getOrDefault("telemetryNotice", "Analytical simulation model."), bodyFont));
      PdfPTable kpi = new PdfPTable(new float[] {50f, 50f});
      kpi.setWidthPercentage(100f);
      kpi.setSpacingBefore(6f);
      addCell(kpi, "Average / P50 Latency", res.getOrDefault("avgLatencyMs", 0) + " ms / " + res.getOrDefault("p50LatencyMs", 0) + " ms", boldFont, bodyFont);
      addCell(kpi, "P95 / P99 Tail Latency", res.getOrDefault("p95LatencyMs", 0) + " ms / " + res.getOrDefault("p99LatencyMs", 0) + " ms", boldFont, bodyFont);
      addCell(kpi, "Achieved RPS & Total Requests", res.getOrDefault("achievedRps", 0) + " RPS (" + res.getOrDefault("totalRequests", 0) + " total)", boldFont, bodyFont);
      addCell(kpi, "Error Rate & Sustainable Cap", res.getOrDefault("errorRatePct", 0) + "% · Max Cap " + res.getOrDefault("maxSustainableRps", 0) + " RPS", boldFont, bodyFont);
      addCell(kpi, "CPU / Memory Utilization", String.valueOf(res.get("cpuUtilizationPct") != null ? res.get("cpuUtilizationPct") + "%" : "External HTTP Only") + " / " + String.valueOf(res.get("memoryUtilizationPct") != null ? res.get("memoryUtilizationPct") + "%" : "External HTTP Only"), boldFont, bodyFont);
      addCell(kpi, "Network Throughput", res.getOrDefault("networkThroughputMbps", 0) + " Mbps", boldFont, bodyFont);
      doc.add(kpi);

      // Section 2: Deterministic Cost Breakdown
      addSectionTitle(doc, "02. Deterministic Infrastructure Cost & Multi-Year TCO", h2Font);
      doc.add(new Paragraph("Pricing Source: " + cost.getOrDefault("pricingSource", "MEGHASTRA Pricing Catalog") + " (Effective: " + cost.getOrDefault("effectiveDate", "2026-12-01") + ")", bodyFont));
      PdfPTable ct = new PdfPTable(new float[] {50f, 50f});
      ct.setWidthPercentage(100f);
      ct.setSpacingBefore(6f);
      addCell(ct, "Monthly Total Spend (INR)", "INR " + cost.getOrDefault("totalMonthlyINR", 0), boldFont, bodyFont);
      addCell(ct, "Annual / 3-Year / 5-Year TCO", "INR " + cost.getOrDefault("annualCostINR", 0) + " / " + cost.getOrDefault("threeYearTcoINR", 0) + " / " + cost.getOrDefault("fiveYearTcoINR", 0), boldFont, bodyFont);
      addCell(ct, "Compute / DB / Cache", "INR " + cost.getOrDefault("computeCostINR", 0) + " / " + cost.getOrDefault("databaseCostINR", 0) + " / " + cost.getOrDefault("cacheCostINR", 0), boldFont, bodyFont);
      addCell(ct, "Storage / Egress / CDN", "INR " + cost.getOrDefault("storageCostINR", 0) + " / " + cost.getOrDefault("networkEgressCostINR", 0) + " / " + cost.getOrDefault("cdnCostINR", 0), boldFont, bodyFont);
      doc.add(ct);

      // Section 3: Multi-Cloud Comparison
      if (bundle.get("multiCloudComparison") instanceof Map<?, ?> mc
          && mc.get("configurations") instanceof List<?> cfgs) {
        addSectionTitle(doc, "03. Side-by-Side Multi-Cloud Configuration Comparison", h2Font);
        PdfPTable mct = new PdfPTable(new float[] {32f, 18f, 16f, 16f, 18f});
        mct.setWidthPercentage(100f);
        mct.setSpacingBefore(6f);
        for (String hdr : List.of("Configuration", "Monthly INR", "P95 ms", "Max RPS", "Status")) {
          PdfPCell hc = new PdfPCell(new Phrase(hdr, boldFont));
          hc.setBackgroundColor(ROW_BG);
          hc.setBorderColor(BORDER);
          hc.setPadding(5f);
          mct.addCell(hc);
        }
        for (Object item : cfgs) {
          if (!(item instanceof Map<?, ?> c)) continue;
          mct.addCell(simpleCell(String.valueOf(c.get("name")), bodyFont));
          mct.addCell(simpleCell("INR " + c.get("monthlyCostINR"), bodyFont));
          mct.addCell(simpleCell(c.get("p95LatencyMs") + " ms", bodyFont));
          mct.addCell(simpleCell(String.valueOf(c.get("maxSustainableRps")), bodyFont));
          mct.addCell(simpleCell(String.valueOf(c.get("performanceStatus")), bodyFont));
        }
        doc.add(mct);
      }

      // Section 4: Detected Bottlenecks
      addSectionTitle(doc, "04. Deterministic Infrastructure Bottleneck Analysis", h2Font);
      if (job.get("bottlenecks") instanceof List<?> bns && !bns.isEmpty()) {
        for (Object bo : bns) {
          String line;
          if (bo instanceof SimulationBottleneckEntity b) {
            line =
                "[" + b.getSeverity() + " · " + b.getCategory() + "] "
                    + b.getComponentAffected()
                    + " — "
                    + b.getObservedEvidence()
                    + " | Remediation: "
                    + b.getRecommendedRemediation()
                    + " | Trade-off: "
                    + b.getExpectedTradeoffs();
          } else if (bo instanceof Map<?, ?> bm) {
            line =
                "[" + bm.get("severity") + " · " + bm.get("category") + "] "
                    + bm.get("componentAffected")
                    + " — "
                    + bm.get("observedEvidence")
                    + " | Remediation: "
                    + bm.get("recommendedRemediation");
          } else {
            line = String.valueOf(bo);
          }
          Paragraph p = new Paragraph("• " + line, bodyFont);
          p.setSpacingBefore(3f);
          doc.add(p);
        }
      } else {
        doc.add(new Paragraph("• Zero capacity or latency bottlenecks triggered at current workload.", bodyFont));
      }

      // Section 5: Qwen AI Optimization Summary & Limitations
      addSectionTitle(doc, "05. Qwen AI Optimization Recommendations & Limitations", h2Font);
      if (job.get("aiAnalysis") instanceof Map<?, ?> ai
          && ai.get("structuredOutput") instanceof Map<?, ?> so
          && so.get("summary") != null) {
        doc.add(new Paragraph(String.valueOf(so.get("summary")), bodyFont));
        if (so.get("recommendations") instanceof List<?> recs) {
          for (Object r : recs) {
            doc.add(new Paragraph("• " + r, bodyFont));
          }
        }
      } else {
        doc.add(new Paragraph("• Deterministic results verified; run Qwen AI Advisor panel to attach narrative explanation.", bodyFont));
      }

      if (res.get("limitations") instanceof List<?> lims) {
        Paragraph lp = new Paragraph("Epistemic & Measurement Boundaries:", boldFont);
        lp.setSpacingBefore(8f);
        doc.add(lp);
        for (Object l : lims) {
          doc.add(new Paragraph("• " + l, bodyFont));
        }
      }

      doc.close();
      return out.toByteArray();
    } catch (Exception e) {
      throw new IllegalStateException("Failed to generate combined PDF report: " + e.getMessage(), e);
    }
  }

  private static void addSectionTitle(Document doc, String text, Font f) throws Exception {
    Paragraph p = new Paragraph(text, f);
    p.setSpacingBefore(13f);
    p.setSpacingAfter(4f);
    doc.add(p);
  }

  private static void addCell(PdfPTable t, String k, String v, Font kf, Font vf) {
    PdfPCell c1 = new PdfPCell(new Phrase(k, kf));
    c1.setBackgroundColor(ROW_BG);
    c1.setBorderColor(BORDER);
    c1.setPadding(5f);
    PdfPCell c2 = new PdfPCell(new Phrase(v, vf));
    c2.setBorderColor(BORDER);
    c2.setPadding(5f);
    t.addCell(c1);
    t.addCell(c2);
  }

  private static PdfPCell simpleCell(String text, Font f) {
    PdfPCell c = new PdfPCell(new Phrase(text, f));
    c.setBorderColor(BORDER);
    c.setHorizontalAlignment(Element.ALIGN_LEFT);
    c.setPadding(5f);
    return c;
  }
}
