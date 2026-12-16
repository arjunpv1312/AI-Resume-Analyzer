import React from "react";
import { Download, Printer, RefreshCcw, ShieldCheck, ZoomIn, ZoomOut } from "lucide-react";
import { Document, Page, pdfjs } from "react-pdf";
import type { AtsResumeData } from "../utils/docxExport";
import type { AtsBuilderTemplateStyle } from "../utils/pdfExport";

if (!pdfjs.GlobalWorkerOptions.workerSrc) {
  pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    "pdfjs-dist/build/pdf.worker.min.mjs",
    import.meta.url,
  ).toString();
}

interface AtsSingleColumnHtmlSheetProps {
  resumeData: AtsResumeData | null;
  templateStyle?: AtsBuilderTemplateStyle;
  variant: "stage" | "html-preview";
  sheetRef?: React.RefObject<HTMLDivElement | null>;
}

const AtsSingleColumnHtmlSheet: React.FC<AtsSingleColumnHtmlSheetProps> = ({
  resumeData,
  templateStyle = "classic-executive",
  variant,
  sheetRef,
}) => {
  const isStage = variant === "stage";
  const isModernMinimalist = isStage && templateStyle === "modern-minimalist";
  const headingStyleClass = isModernMinimalist
    ? "text-violet-800 border-violet-600"
    : "text-zinc-950 border-zinc-300";

  const containerClass = isStage
    ? `w-[816px] min-h-[1056px] bg-white text-zinc-900 shadow-2xl font-sans text-xs leading-normal border border-zinc-300 ${
        templateStyle === "compact-technical" ? "p-8 space-y-3.5" : "p-12 space-y-5"
      }`
    : "bg-white text-zinc-900 p-8 sm:p-12 rounded-xl shadow-2xl font-sans text-xs leading-normal border border-zinc-300 space-y-5";

  return (
    <div ref={sheetRef} className={containerClass}>
      <div
        className={`space-y-1 pb-3 border-b border-zinc-300 ${
          isModernMinimalist ? "text-left" : "text-center"
        }`}
      >
        <h1 className="text-2xl font-bold uppercase tracking-wide text-zinc-950">
          {resumeData?.name || "Candidate Name"}
        </h1>
        <p
          className={`text-sm font-semibold ${
            isStage ? (templateStyle === "modern-minimalist" ? "text-violet-700" : "text-zinc-700") : "text-violet-700"
          }`}
        >
          {resumeData?.title || "Target Professional Title"}
        </p>
        <p className="text-[11px] text-zinc-600">
          {[
            resumeData?.contact?.phone,
            resumeData?.contact?.email,
            resumeData?.contact?.location,
            resumeData?.contact?.linkedin,
            resumeData?.contact?.portfolio,
          ]
            .filter(Boolean)
            .join("  |  ")}
        </p>
      </div>

      {resumeData?.summary && (
        <div className="space-y-1">
          <h2 className={`text-xs font-bold uppercase tracking-wider border-b pb-0.5 ${headingStyleClass}`}>
            Professional Summary
          </h2>
          <p className="text-zinc-800 leading-relaxed text-[11px]">{resumeData.summary}</p>
        </div>
      )}

      {resumeData?.experience && resumeData.experience.length > 0 && (
        <div className="space-y-3">
          <h2 className={`text-xs font-bold uppercase tracking-wider border-b pb-0.5 ${headingStyleClass}`}>
            Professional Work Experience
          </h2>
          {resumeData.experience.map((exp, idx) => (
            <div key={`${variant}-exp-${exp.id || idx}`} className="space-y-1">
              <div className="flex justify-between items-baseline font-bold text-zinc-950 text-[11px]">
                <span>
                  {exp.position} <span className="font-normal text-zinc-700">— {exp.company}</span>
                </span>
                <span className={`text-zinc-600 text-[10px] ${isStage ? "font-mono tabular-nums" : ""}`}>
                  {exp.duration}
                </span>
              </div>
              <ul className="list-disc list-inside space-y-1 text-zinc-800 text-[11px] pl-1">
                {exp.bulletPoints?.map((bp, bIdx) => (
                  <li key={`${variant}-bp-${idx}-${bIdx}`} className="leading-snug">
                    {bp}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}

      {resumeData?.skills && (
        <div className="space-y-1">
          <h2 className={`text-xs font-bold uppercase tracking-wider border-b pb-0.5 ${headingStyleClass}`}>
            Core Competencies & Technical Skills
          </h2>
          <div className="space-y-0.5 text-[11px]">
            {Object.entries(resumeData.skills).map(([cat, list]) =>
              list && list.length > 0 ? (
                <p key={`${variant}-skill-${cat}`} className="text-zinc-800">
                  <strong className="capitalize text-zinc-950">{cat}: </strong>
                  {list.join(", ")}
                </p>
              ) : null,
            )}
          </div>
        </div>
      )}

      {resumeData?.education && resumeData.education.length > 0 && (
        <div className="space-y-1">
          <h2 className={`text-xs font-bold uppercase tracking-wider border-b pb-0.5 ${headingStyleClass}`}>
            {isStage ? "Education & Credentials" : "Education & Certifications"}
          </h2>
          {resumeData.education.map((edu, idx) => (
            <div key={`${variant}-edu-${edu.id || idx}`} className="flex justify-between text-[11px] text-zinc-800">
              <span>
                <strong className="text-zinc-950">{edu.degree}</strong>, {edu.institution}
              </span>
              <span className="text-zinc-600 text-[10px]">{edu.year}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export interface ResumeBuilderPdfPreviewTabProps {
  resumeData: AtsResumeData | null;
  templateStyle: AtsBuilderTemplateStyle;
  pdfZoom: number;
  onZoomOut: () => void;
  onZoomIn: () => void;
  pdfViewType: "native" | "stage";
  onPdfViewTypeChange: (view: "native" | "stage") => void;
  isGeneratingPdf: boolean;
  pdfBlobUrl: string | null;
  vectorNumPages: number;
  vectorRenderError: boolean;
  onVectorLoadSuccess: (numPages: number) => void;
  onVectorLoadError: () => void;
}

export const ResumeBuilderPdfPreviewTab: React.FC<ResumeBuilderPdfPreviewTabProps> = ({
  resumeData,
  templateStyle,
  pdfZoom,
  onZoomOut,
  onZoomIn,
  pdfViewType,
  onPdfViewTypeChange,
  isGeneratingPdf,
  pdfBlobUrl,
  vectorNumPages,
  vectorRenderError,
  onVectorLoadSuccess,
  onVectorLoadError,
}) => (
  <div className="h-full flex flex-col space-y-3 max-w-4xl mx-auto">
    <div className="p-2.5 rounded-xl bg-white dark:bg-[#111116] border border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2 shrink-0">
      <div className="text-[11px] text-zinc-600 dark:text-zinc-400 flex items-center gap-2">
        <ShieldCheck className="w-4 h-4 text-violet-600 dark:text-violet-400" />
        <span>8.5 × 11" Letter · Vector Helvetica · 1-Column Safe</span>
      </div>

      <div className="flex items-center gap-2">
        <div className="flex items-center bg-zinc-100 dark:bg-[#16161d] rounded-lg border border-zinc-200 dark:border-zinc-800 p-0.5">
          <button
            type="button"
            onClick={onZoomOut}
            disabled={pdfZoom <= 60}
            aria-label="Zoom out PDF"
            className="p-1 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white disabled:opacity-30 cursor-pointer"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="px-2 text-[11px] font-mono tabular-nums text-zinc-900 dark:text-zinc-100">{pdfZoom}%</span>
          <button
            type="button"
            onClick={onZoomIn}
            disabled={pdfZoom >= 150}
            aria-label="Zoom in PDF"
            className="p-1 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white disabled:opacity-30 cursor-pointer"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex items-center bg-zinc-100 dark:bg-[#16161d] rounded-lg border border-zinc-200 dark:border-zinc-800 p-0.5 text-[11px]">
          <button
            type="button"
            onClick={() => onPdfViewTypeChange("native")}
            className={`px-2.5 py-1 rounded-md font-medium cursor-pointer transition-colors ${
              pdfViewType === "native"
                ? "bg-violet-600 text-white"
                : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
            }`}
          >
            PDF Vector
          </button>
          <button
            type="button"
            onClick={() => onPdfViewTypeChange("stage")}
            className={`px-2.5 py-1 rounded-md font-medium cursor-pointer transition-colors ${
              pdfViewType === "stage"
                ? "bg-violet-600 text-white"
                : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
            }`}
          >
            Paper Stage
          </button>
        </div>
      </div>
    </div>

    <div className="flex-1 min-h-[580px] rounded-xl overflow-hidden relative flex items-center justify-center bg-zinc-200/70 dark:bg-[#0c0c10] border border-zinc-200 dark:border-zinc-800 p-2 sm:p-4">
      {isGeneratingPdf && !pdfBlobUrl ? (
        <div className="flex flex-col items-center space-y-2">
          <RefreshCcw className="w-7 h-7 text-violet-600 dark:text-violet-400 animate-spin" />
          <span className="text-xs text-zinc-700 dark:text-zinc-300">Compiling PDF...</span>
        </div>
      ) : pdfViewType === "native" && pdfBlobUrl && !vectorRenderError ? (
        <div className="w-full h-full min-h-[580px] max-h-[68vh] relative rounded-lg overflow-auto flex flex-col items-center py-3 px-2 bg-zinc-200/50 dark:bg-[#0c0c10]">
          {isGeneratingPdf && (
            <div className="sticky top-2 right-2 self-end z-10 px-2.5 py-1 rounded-lg bg-white/95 dark:bg-[#16161d]/95 border border-zinc-300 dark:border-zinc-700 text-violet-700 dark:text-violet-300 text-[11px] font-medium flex items-center gap-1.5 shadow-sm">
              <RefreshCcw className="w-3 h-3 animate-spin" />
              <span>Updating PDF...</span>
            </div>
          )}
          <Document
            file={pdfBlobUrl}
            onLoadSuccess={({ numPages }) => onVectorLoadSuccess(Math.max(1, numPages))}
            onLoadError={onVectorLoadError}
            loading={
              <div className="flex flex-col items-center justify-center py-16 space-y-2">
                <RefreshCcw className="w-6 h-6 text-violet-600 dark:text-violet-400 animate-spin" />
                <span className="text-xs text-zinc-700 dark:text-zinc-300">Rendering PDF canvas...</span>
              </div>
            }
            className="flex flex-col items-center gap-4"
          >
            {Array.from({ length: vectorNumPages }, (_, pageIdx) => (
              <div
                key={`vector-page-${pageIdx + 1}`}
                className="bg-white rounded shadow-xl overflow-hidden border border-zinc-300 dark:border-zinc-700"
              >
                <Page
                  pageNumber={pageIdx + 1}
                  scale={(pdfZoom / 100) * 1.05}
                  renderTextLayer={false}
                  renderAnnotationLayer={false}
                />
              </div>
            ))}
          </Document>
        </div>
      ) : (
        <div
          className="transition-transform duration-150 origin-top flex justify-center py-2"
          style={{ transform: `scale(${pdfZoom / 100})` }}
        >
          <AtsSingleColumnHtmlSheet resumeData={resumeData} templateStyle={templateStyle} variant="stage" />
        </div>
      )}
    </div>
  </div>
);

export interface ResumeBuilderHtmlPreviewTabProps {
  resumeData: AtsResumeData | null;
  printPreviewRef: React.RefObject<HTMLDivElement | null>;
  onPrint: () => void;
}

export const ResumeBuilderHtmlPreviewTab: React.FC<ResumeBuilderHtmlPreviewTabProps> = ({
  resumeData,
  printPreviewRef,
  onPrint,
}) => (
  <div className="max-w-3xl mx-auto space-y-3">
    <div className="flex justify-end">
      <button
        type="button"
        onClick={onPrint}
        className="px-3.5 py-1.5 rounded-lg bg-zinc-900 dark:bg-violet-600 hover:bg-zinc-800 dark:hover:bg-violet-700 border border-zinc-800 dark:border-violet-500 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer transition-colors"
      >
        <Printer className="w-3.5 h-3.5" /> Print HTML Preview
      </button>
    </div>
    <AtsSingleColumnHtmlSheet resumeData={resumeData} variant="html-preview" sheetRef={printPreviewRef} />
  </div>
);

export interface ResumeBuilderExportTabProps {
  hasResumeData: boolean;
  isDownloadingPdf: boolean;
  isDownloadingDocx: boolean;
  docxDownloaded: boolean;
  onDownloadPdf: () => void;
  onDownloadDocx: () => void;
}

export const ResumeBuilderExportTab: React.FC<ResumeBuilderExportTabProps> = ({
  hasResumeData,
  isDownloadingPdf,
  isDownloadingDocx,
  docxDownloaded,
  onDownloadPdf,
  onDownloadDocx,
}) => (
  <div className="max-w-3xl mx-auto space-y-5">
    <div className="p-6 rounded-2xl bg-white dark:bg-[#111116] border border-zinc-200 dark:border-zinc-800 space-y-6">
      <div className="border-b border-zinc-200 dark:border-zinc-800 pb-4">
        <h3 className="text-base font-bold text-zinc-950 dark:text-white">Export Optimized Resume</h3>
        <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-0.5">
          All applied patches and template presets are immediately included in both exports.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-5 rounded-xl bg-zinc-50 dark:bg-[#16161d] border border-zinc-200 dark:border-zinc-800 flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-violet-700 dark:text-violet-400 font-semibold">
              <span>ATS Vector PDF</span>
              <span className="font-mono text-zinc-500 dark:text-zinc-400">.PDF</span>
            </div>
            <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
              Single-column Letter layout using clean Helvetica text streams verified for Workday, Greenhouse, and
              Lever.
            </p>
          </div>
          <button
            type="button"
            onClick={onDownloadPdf}
            disabled={isDownloadingPdf || !hasResumeData}
            className="w-full py-2.5 px-4 rounded-xl bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>{isDownloadingPdf ? "Compiling PDF..." : "Download PDF Resume"}</span>
          </button>
        </div>

        <div className="p-5 rounded-xl bg-zinc-50 dark:bg-[#16161d] border border-zinc-200 dark:border-zinc-800 flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-purple-700 dark:text-purple-400 font-semibold">
              <span>Editable Word Document</span>
              <span className="font-mono text-zinc-500 dark:text-zinc-400">.DOCX</span>
            </div>
            <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
              Structured Microsoft Word file preserving Heading styles, bullet lists, and clean section breaks.
            </p>
          </div>
          <button
            type="button"
            onClick={onDownloadDocx}
            disabled={isDownloadingDocx || !hasResumeData}
            className="w-full py-2.5 px-4 rounded-xl bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>
              {isDownloadingDocx
                ? "Generating DOCX..."
                : docxDownloaded
                ? "DOCX Downloaded"
                : "Download DOCX Resume"}
            </span>
          </button>
        </div>
      </div>
    </div>
  </div>
);
