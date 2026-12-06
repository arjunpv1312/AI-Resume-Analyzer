import writeXlsxFile from "write-excel-file/browser";
import type { Row, SheetData } from "write-excel-file/browser";
import type { AnalysisResult } from "../types";

/**
 * Generates and downloads a clean Excel workbook (.xlsx) for the analysis report
 * using write-excel-file/browser (zero-vulnerability strict OOXML writer).
 */
export async function exportAnalysisToExcel(result: AnalysisResult): Promise<void> {
  const rows: SheetData = [
    [
      { value: "Category", fontWeight: "bold" },
      { value: "Metric / Finding", fontWeight: "bold" },
      { value: "Notes", fontWeight: "bold" },
    ],
    [
      { value: "Overall Intelligence Score" },
      { value: result.overallScore, type: Number },
      { value: "Composite resume-to-role fit" },
    ],
    [
      { value: "ATS Engine Compatibility" },
      { value: result.atsCompatibility, type: Number },
      { value: "Automated parser extraction score" },
    ],
    [
      { value: "Skill Vector Density" },
      { value: result.skillsMatch, type: Number },
      { value: "Direct JD competency alignment" },
    ],
    [
      { value: "Formatting Health" },
      { value: result.atsAnalysis?.formattingScore ?? 0, type: Number },
      { value: "Structure & section parsing score" },
    ],
    [
      { value: "Primary Trajectory" },
      { value: result.careerPath?.topRole || "Candidate" },
      { value: `Confidence: ${result.careerPath?.confidence ?? 0}%` },
    ],
    [
      { value: "LinkedIn Profile Status" },
      {
        value: result.linkedinComparison?.hasLinkedIn
          ? "Linked & Cross-Checked"
          : "Missing (Excluded — No Penalty)",
      },
      { value: result.linkedinComparison?.hasLinkedIn ? result.linkedinComparison.linkedinHeadline || "" : "Optional check" },
    ],
  ];

  (result.skillGapReport || []).forEach((sg) => {
    const row: Row = [
      { value: `Skill Gap: ${sg.skill}` },
      { value: sg.importance || "Recommended" },
      { value: sg.reason || "Target role alignment opportunity" },
    ];
    rows.push(row);
  });

  if (result.futureIntelligence?.skillHalfLives?.length) {
    result.futureIntelligence.skillHalfLives.slice(0, 10).forEach((hl) => {
      const row: Row = [
        { value: `5026 Half-Life: ${hl.skill}` },
        { value: `${hl.retention5026}% (t1/2 = ${hl.halfLifeYears}y)` },
        { value: `${hl.tier} · Anchor: ${hl.invariantAnchor}` },
      ];
      rows.push(row);
    });
  }

  await writeXlsxFile(rows, {
    sheet: "Career_Audit",
  }).toFile("Autonomous_Career_Report.xlsx");
}
