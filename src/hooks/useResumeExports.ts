import React, { useState } from "react";
import { useReactToPrint } from "react-to-print";
import { triggerBlobDownload } from "../utils/fileDownload";
import type { AnalysisResult } from "../types";

export function escapeCsvCell(value: unknown): string {
  let str = String(value ?? "").replace(/\r?\n/g, " ");
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildAnalysisCsvContent(result: AnalysisResult): string {
  const rows: Array<[string, string | number]> = [
    ["Category", "Value"],
    ["Overall Intelligence Score", result.overallScore],
    ["ATS Engine Compatibility", result.atsCompatibility],
    ["Skill Vector Density", result.skillsMatch],
    ["Formatting Health", result.atsAnalysis.formattingScore],
    ["Primary Trajectory", result.careerPath.topRole],
    ...result.skillGapReport.map((sg): [string, string] => [`Gap: ${sg.skill}`, sg.importance]),
  ];
  return rows.map((row) => row.map(escapeCsvCell).join(",")).join("\n");
}

interface UseResumeExportsParams {
  result: AnalysisResult | null;
  file: File | null;
  linkedinUrl: string;
  linkedInTrustScore: number | null;
  linkedInTrustReport: any | null;
  fullReportPrintRef: React.RefObject<HTMLDivElement | null>;
  setError: React.Dispatch<React.SetStateAction<string | null>>;
}

export function useResumeExports({
  result,
  file,
  linkedinUrl,
  linkedInTrustScore,
  linkedInTrustReport,
  fullReportPrintRef,
  setError,
}: UseResumeExportsParams) {
  const [isDownloadingNetworkDossier, setIsDownloadingNetworkDossier] = useState(false);
  const [networkDossierSuccess, setNetworkDossierSuccess] = useState(false);

  const handleFullReportPdfPrint = useReactToPrint({
    contentRef: fullReportPrintRef,
    documentTitle: "Executive_Career_Intelligence_Report",
  });

  const handleDownloadNetworkDossier = async () => {
    if (isDownloadingNetworkDossier) return;
    setIsDownloadingNetworkDossier(true);
    try {
      const candidateName =
        linkedInTrustReport?.candidateName ||
        (file ? file.name.replace(/\.[^/.]+$/, "") : "Executive Candidate");
      const { downloadNetworkDossierPdf } = await import("../utils/networkDossierPdf");
      await downloadNetworkDossierPdf({
        candidateName,
        targetRole: result?.careerPath?.topRole || "Executive Leadership",
        linkedinUrl,
        credibilityScore: linkedInTrustScore,
        credibilityTier: linkedInTrustReport?.credibilityTier,
        trustFactors: linkedInTrustReport?.trustFactors,
        verificationSummary: linkedInTrustReport?.verificationSummary,
        linkedinComparison: result?.linkedinComparison,
        overallAtsScore: result?.overallScore,
      });
      setNetworkDossierSuccess(true);
      setTimeout(() => setNetworkDossierSuccess(false), 2500);
    } catch (err: any) {
      console.error("Failed to generate LinkedIn Network PDF dossier:", err);
      setError(
        err?.message || "Unable to generate the network PDF dossier. Please retry."
      );
    } finally {
      setIsDownloadingNetworkDossier(false);
    }
  };

  const exportToExcel = async () => {
    if (!result) return;
    const { exportAnalysisToExcel } = await import("../utils/excelExport");
    await exportAnalysisToExcel(result);
  };

  const exportToCSV = () => {
    if (!result) return;
    const csvContent = buildAnalysisCsvContent(result);
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    triggerBlobDownload(blob, "Autonomous_Career_Report.csv");
  };

  const resetExportState = () => {
    setIsDownloadingNetworkDossier(false);
    setNetworkDossierSuccess(false);
  };

  return {
    handleFullReportPdfPrint,
    isDownloadingNetworkDossier,
    networkDossierSuccess,
    handleDownloadNetworkDossier,
    exportToExcel,
    exportToCSV,
    resetExportState,
  };
}
