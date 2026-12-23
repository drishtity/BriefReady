import { jsPDF } from "jspdf";
import { NOT_SPECIFIED_LABEL } from "./constants";
import type { ProjectBrief } from "./types";

function sanitizeFilename(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return `${slug || "briefready-project-brief"}.pdf`;
}

/**
 * Generates and downloads a clean, publication-grade Project Brief PDF using jsPDF.
 * Contains ONLY actual project information — zero fake data or invented AI accuracy metrics.
 */
export function exportBriefToPdf(brief: ProjectBrief): void {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "pt",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 48;
  const maxWidth = pageWidth - marginX * 2;
  const bottomLimit = pageHeight - 56;
  let y = 0;

  const ensureSpace = (neededHeight: number) => {
    if (y + neededHeight > bottomLimit) {
      doc.addPage();
      y = 52;
    }
  };

  // Top header banner (clean Navy + Blue brand accent)
  doc.setFillColor(15, 23, 42); // #0F172A
  doc.rect(0, 0, pageWidth, 84, "F");
  doc.setFillColor(37, 99, 235); // #2563EB
  doc.rect(0, 84, pageWidth, 3, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(17);
  doc.text("BriefReady", marginX, 38);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(203, 213, 225); // slate-300
  doc.text("CLARITY BEFORE COMMITMENT  ·  TEAM CODEX", marginX, 55);

  const dateLabel = new Date(brief.generatedAt).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
  doc.setFontSize(9);
  doc.text(`Generated: ${dateLabel}`, pageWidth - marginX, 38, {
    align: "right",
  });

  const sourceLabel =
    brief.source === "deterministic-demo"
      ? "Source: Deterministic Demo Mode (NOT AI-GENERATED)"
      : `Source: ${brief.provider}${brief.model ? ` (${brief.model})` : ""}`;
  doc.text(sourceLabel, pageWidth - marginX, 55, { align: "right" });

  y = 114;

  // Document Title
  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  const titleLines = doc.splitTextToSize(brief.title, maxWidth) as string[];
  doc.text(titleLines, marginX, y);
  y += titleLines.length * 22 + 8;

  // Draft disclaimer bar
  doc.setFillColor(239, 246, 255); // #EFF6FF
  doc.setDrawColor(191, 219, 254); // blue-200
  doc.roundedRect(marginX, y, maxWidth, 34, 4, 4, "FD");
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(30, 58, 138);
  doc.text(
    "Draft for review only — BriefReady does not automatically approve scope or create a binding contract.",
    marginX + 10,
    y + 21
  );
  y += 54;

  // Render every brief section
  for (const section of brief.sections) {
    const content = (section.content || "").trim() || NOT_SPECIFIED_LABEL;
    const bodyLines = doc.splitTextToSize(content, maxWidth - 4) as string[];

    // Reserve header + at least 2 lines so headings aren't orphaned
    ensureSpace(46);

    // Section accent line + title
    doc.setDrawColor(226, 232, 240); // slate-200
    doc.setLineWidth(0.75);
    doc.line(marginX, y - 4, pageWidth - marginX, y - 4);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(11.5);
    doc.setTextColor(15, 23, 42);
    doc.text(section.title, marginX, y + 12);

    // Status pill
    let badgeText = "";
    let badgeTextColor: [number, number, number] = [71, 85, 105];
    let badgeFill: [number, number, number] = [241, 245, 249];

    if (section.isConfirmedOnly) {
      if (section.hasConfirmedFacts || section.hasClarifiedFacts) {
        badgeText = "VERIFIED";
        badgeTextColor = [5, 150, 105];
        badgeFill = [236, 253, 245];
      } else {
        badgeText = "NOT SPECIFIED";
        badgeTextColor = [180, 83, 9];
        badgeFill = [255, 251, 235];
      }
    }

    if (badgeText) {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(6.5);
      const textWidth = doc.getTextWidth(badgeText);
      const padX = 6;
      const bx = pageWidth - marginX - textWidth - padX * 2;
      doc.setFillColor(...badgeFill);
      doc.roundedRect(bx, y + 2, textWidth + padX * 2, 13, 2, 2, "F");
      doc.setTextColor(...badgeTextColor);
      doc.text(badgeText, bx + padX, y + 10.5);
    }

    y += 26;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(51, 65, 85); // slate-700

    for (const line of bodyLines) {
      ensureSpace(15);
      doc.text(line, marginX + 2, y);
      y += 14;
    }

    y += 14;
  }

  // Add running footers with Page X of Y
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.5);
    doc.line(marginX, pageHeight - 36, pageWidth - marginX, pageHeight - 36);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      "BriefReady · Team CodeX — Evidence-Based Project Brief Draft",
      marginX,
      pageHeight - 22
    );
    doc.text(`Page ${p} of ${totalPages}`, pageWidth - marginX, pageHeight - 22, {
      align: "right",
    });
  }

  doc.save(sanitizeFilename(brief.title));
}
