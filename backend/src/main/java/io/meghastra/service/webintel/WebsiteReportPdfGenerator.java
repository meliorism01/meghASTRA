package io.meghastra.service.webintel;

import com.lowagie.text.Document;
import com.lowagie.text.Element;
import com.lowagie.text.Font;
import com.lowagie.text.FontFactory;
import com.lowagie.text.PageSize;
import com.lowagie.text.Paragraph;
import com.lowagie.text.Phrase;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Component;

/**
 * Generates a downloadable, multi-page binary PDF for the 20-Section
 * MEGHASTRA WEBSITE INTELLIGENCE REPORT using OpenPDF.
 */
@Component
public class WebsiteReportPdfGenerator {

  @SuppressWarnings("unchecked")
  public byte[] renderReportPdf(Map<String, Object> reportDto) {
    try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
      Document doc = new Document(PageSize.A4, 42, 42, 46, 46);
      PdfWriter.getInstance(doc, out);
      doc.open();

      Font brandFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 10, new Color(36, 89, 201));
      Font titleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 18, new Color(10, 37, 64));
      Font metaFont = FontFactory.getFont(FontFactory.HELVETICA, 9, new Color(66, 84, 102));
      Font secHeadingFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 12, new Color(10, 37, 64));
      Font bodyFont = FontFactory.getFont(FontFactory.HELVETICA, 9.5f, new Color(30, 41, 59));
      Font boldBody = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 9.5f, new Color(10, 37, 64));
      Font tableHeaderFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 8.5f, Color.WHITE);
      Font tableCellFont = FontFactory.getFont(FontFactory.HELVETICA, 8f, new Color(30, 41, 59));

      // Header Banner
      Paragraph brand = new Paragraph("MEGHASTRA CLOUD INFRASTRUCTURE INTELLIGENCE", brandFont);
      brand.setSpacingAfter(4f);
      doc.add(brand);

      Paragraph title = new Paragraph("MEGHASTRA WEBSITE INTELLIGENCE REPORT", titleFont);
      title.setSpacingAfter(10f);
      doc.add(title);

      // Metadata Table
      PdfPTable metaTable = new PdfPTable(2);
      metaTable.setWidthPercentage(100f);
      metaTable.setSpacingAfter(16f);
      addMetaRow(metaTable, "Target Website URL", String.valueOf(reportDto.getOrDefault("targetUrl", "—")), boldBody, metaFont);
      addMetaRow(metaTable, "Audit ID", String.valueOf(reportDto.getOrDefault("auditId", "—")), boldBody, metaFont);
      addMetaRow(metaTable, "Audit Executed At", String.valueOf(reportDto.getOrDefault("auditDate", "—")), boldBody, metaFont);
      addMetaRow(metaTable, "Report Generated At", String.valueOf(reportDto.getOrDefault("generatedAt", "—")), boldBody, metaFont);
      addMetaRow(metaTable, "Audit Status", String.valueOf(reportDto.getOrDefault("auditStatus", "REPORT_READY")), boldBody, metaFont);
      addMetaRow(metaTable, "AI Model Profile", String.valueOf(reportDto.getOrDefault("modelSummary", "Qwen Apache-2.0")), boldBody, metaFont);
      addMetaRow(metaTable, "Methodology", "Passive HTTP/DNS/TLS Crawling + Normalized Evidence + Qwen Structured Analysis", boldBody, metaFont);
      doc.add(metaTable);

      // Render all 20 required sections
      Object rawSections = reportDto.get("sections");
      if (rawSections instanceof List<?> secList) {
        for (Object item : secList) {
          if (!(item instanceof Map<?, ?> secRaw)) continue;
          Map<String, Object> sec = (Map<String, Object>) secRaw;
          String num = String.valueOf(sec.getOrDefault("number", ""));
          String heading = String.valueOf(sec.getOrDefault("title", ""));
          String summary = String.valueOf(sec.getOrDefault("summary", ""));

          Paragraph sh = new Paragraph(num + ". " + heading, secHeadingFont);
          sh.setSpacingBefore(10f);
          sh.setSpacingAfter(4f);
          doc.add(sh);

          if (!summary.isBlank() && !"null".equals(summary)) {
            Paragraph sp = new Paragraph(summary, bodyFont);
            sp.setLeading(13.5f);
            sp.setSpacingAfter(6f);
            doc.add(sp);
          }

          if (sec.get("bullets") instanceof List<?> bullets && !bullets.isEmpty()) {
            for (Object b : bullets) {
              Paragraph bp = new Paragraph("  • " + String.valueOf(b), bodyFont);
              bp.setLeading(13f);
              bp.setSpacingAfter(2.5f);
              doc.add(bp);
            }
          }
        }
      }

      // Normalized Evidence & Confidence Appendix Table
      if (reportDto.get("normalizedEvidence") instanceof List<?> evList && !evList.isEmpty()) {
        Paragraph appHeader = new Paragraph("Normalized Evidence Ledger (Parameter / Classification / Confidence)", secHeadingFont);
        appHeader.setSpacingBefore(14f);
        appHeader.setSpacingAfter(6f);
        doc.add(appHeader);

        PdfPTable evTable = new PdfPTable(new float[] {2.4f, 2.2f, 1.4f, 1.0f});
        evTable.setWidthPercentage(100f);
        for (String col : List.of("Parameter", "Observed / Provided Value", "Classification", "Confidence")) {
          PdfPCell hc = new PdfPCell(new Phrase(col, tableHeaderFont));
          hc.setBackgroundColor(new Color(10, 37, 64));
          hc.setPadding(5f);
          evTable.addCell(hc);
        }

        for (Object obj : evList) {
          if (!(obj instanceof Map<?, ?> evRaw)) continue;
          Map<String, Object> ev = (Map<String, Object>) evRaw;
          evTable.addCell(cell(String.valueOf(ev.getOrDefault("parameter", "")), tableCellFont));
          Object val = ev.get("value");
          evTable.addCell(cell(val == null ? "UNKNOWN" : String.valueOf(val), tableCellFont));
          evTable.addCell(cell(String.valueOf(ev.getOrDefault("classification", "UNKNOWN")), tableCellFont));
          evTable.addCell(cell(String.valueOf(ev.getOrDefault("confidence", 0.0)), tableCellFont));
        }
        doc.add(evTable);
      }

      doc.close();
      return out.toByteArray();
    } catch (Exception ex) {
      throw new IllegalStateException("Failed to render Website Intelligence PDF report: " + ex.getMessage(), ex);
    }
  }

  private void addMetaRow(PdfPTable table, String key, String val, Font keyFont, Font valFont) {
    PdfPCell c1 = new PdfPCell(new Phrase(key, keyFont));
    c1.setBackgroundColor(new Color(246, 249, 252));
    c1.setBorderColor(new Color(227, 232, 238));
    c1.setPadding(5f);

    PdfPCell c2 = new PdfPCell(new Phrase(val, valFont));
    c2.setBorderColor(new Color(227, 232, 238));
    c2.setPadding(5f);

    table.addCell(c1);
    table.addCell(c2);
  }

  private PdfPCell cell(String text, Font font) {
    PdfPCell c = new PdfPCell(new Phrase(text.length() > 140 ? text.substring(0, 137) + "..." : text, font));
    c.setBorderColor(new Color(227, 232, 238));
    c.setVerticalAlignment(Element.ALIGN_MIDDLE);
    c.setPadding(4.5f);
    return c;
  }
}
