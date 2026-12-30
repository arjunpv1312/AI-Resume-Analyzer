import React, { useState, useRef, useEffect } from "react";
import { useReactToPrint } from "react-to-print";
import {
  Printer,
  CheckSquare,
  Square,
  Sliders,
  Eye,
} from "lucide-react";
import {
  PdfPreviewTemplates,
  type ExportTemplate,
  type ReportAccentTheme,
} from "./PdfPreviewTemplates";
import {
  ExportTemplateSelector,
  ReportAccentPalettePicker,
  clampPreviewScore,
  formatExportTemplateLabel,
  buildPdfPreviewDocumentTitle,
  resolvePreviewFallbackData,
} from "./PdfExportTemplateControls";
import { PdfExportModalHeader } from "./PdfExportModalHeader";
import {
  DEFAULT_PDF_EXPORT_SECTIONS,
  PDF_EXPORT_SECTION_META,
  getCandidateInitials,
  type PdfExportSectionKey,
  type PdfExportSectionState,
} from "./pdfExportSectionConfig";

export type { ExportTemplate };

export interface PdfExportPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  result: any;
  fileName?: string;
  linkedinUrl?: string;
  linkedInTrustScore?: number | null;
  candidateName?: string;
  initialTemplate?: ExportTemplate;
}

export const PdfExportPreviewModal: React.FC<PdfExportPreviewModalProps> = ({
  isOpen,
  onClose,
  result,
  fileName = "Resume.pdf",
  linkedinUrl = "",
  linkedInTrustScore,
  candidateName = "Candidate",
  initialTemplate = "modern-executive",
}) => {
  // Export Template layout state
  const [exportTemplate, setExportTemplate] = useState<ExportTemplate>(initialTemplate);

  // Toggle states for report sections
  const [sections, setSections] = useState<PdfExportSectionState>(
    DEFAULT_PDF_EXPORT_SECTIONS
  );

  // Styling & Theme options
  const [reportTheme, setReportTheme] = useState<ReportAccentTheme>("violet");
  const customTitle = "Executive Career Intelligence & ATS Audit";
  const [customName, setCustomName] = useState(candidateName);

  const printAreaRef = useRef<HTMLDivElement>(null);

  const handlePrint = useReactToPrint({
    contentRef: printAreaRef,
    documentTitle: buildPdfPreviewDocumentTitle(customName, exportTemplate),
  });

  useEffect(() => {
    if (!isOpen || !result) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, result, onClose]);

  if (!isOpen || !result) return null;

  const targetRole = result.careerPath?.topRole || result.targetRole || "Executive Leader";
  const overallScore = clampPreviewScore(result.overallScore, 85);
  const atsCompatibility = clampPreviewScore(result.atsCompatibility, 88);
  const skillsMatch = clampPreviewScore(result.skillsMatch, 82);
  const formattingScore = clampPreviewScore(
    result.formattingHealthScore ?? result.atsAnalysis?.formattingScore,
    90
  );

  // Extracted or synthesized experience & education blocks for high-fidelity export
  const { experienceItems, educationItems, certificationItems } =
    resolvePreviewFallbackData(result);

  const initials = getCandidateInitials(customName);
  const selectedCount = Object.values(sections).filter(Boolean).length;

  const toggleSection = (key: PdfExportSectionKey) => {
    setSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const toggleAll = (enable: boolean) => {
    setSections({
      summary: enable,
      experience: enable,
      education: enable,
      benchmarks: enable,
      skills: enable,
      trajectory: enable,
      checklist: enable,
      linkedin: enable,
    });
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[140] flex items-center justify-center p-3 md:p-6 bg-black/75 backdrop-blur-md overflow-hidden"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="pdf-export-preview-title"
        onClick={(e) => e.stopPropagation()}
        className="max-w-6xl w-full h-[92vh] bg-white dark:bg-[#111116] border border-zinc-200 dark:border-zinc-800 rounded-3xl shadow-2xl flex flex-col overflow-hidden text-zinc-900 dark:text-zinc-100"
      >
          {/* Header */}
          <PdfExportModalHeader onClose={onClose} />

          {/* Modal Split View */}
          <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
            {/* Left Controls Sidebar (4 cols) */}
            <div className="lg:col-span-4 p-5 md:p-6 bg-zinc-50 dark:bg-[#0c0c10] border-r border-zinc-200 dark:border-zinc-800 overflow-y-auto space-y-6 flex flex-col justify-between">
              <div className="space-y-6">
                {/* 1. Export Template Selector */}
                <ExportTemplateSelector
                  exportTemplate={exportTemplate}
                  onSelect={setExportTemplate}
                />

                {/* 2. Document Customization Options */}
                <div className="space-y-3 pt-4 border-t border-zinc-200 dark:border-zinc-800">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-400 flex items-center gap-1.5">
                    <Sliders className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
                    <span>Report Customization</span>
                  </h4>

                  <div className="space-y-2">
                    <label
                      htmlFor="pdf-candidate-display-name"
                      className="text-[11px] font-semibold text-zinc-700 dark:text-zinc-300"
                    >
                      Candidate Display Name
                    </label>
                    <input
                      id="pdf-candidate-display-name"
                      type="text"
                      value={customName}
                      onChange={(e) => setCustomName(e.target.value)}
                      placeholder="Candidate Name"
                      className="w-full bg-white dark:bg-[#111116] border border-zinc-200 dark:border-zinc-700 rounded-xl px-3 py-2 text-xs text-zinc-950 dark:text-white focus:outline-none focus:border-violet-500 font-medium"
                    />
                  </div>

                  {exportTemplate !== "minimalist-ats" && (
                    <ReportAccentPalettePicker
                      reportTheme={reportTheme}
                      onSelect={setReportTheme}
                    />
                  )}
                </div>

                {/* 3. Export Settings Section (Section Inclusion & Content Filtering) */}
                <div className="space-y-3 pt-4 border-t border-zinc-200 dark:border-zinc-800">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-950 dark:text-white flex items-center gap-1.5">
                        <Sliders className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" aria-hidden="true" />
                        <span>Export Settings</span>
                        <span
                          aria-live="polite"
                          className="px-2 py-0.5 rounded-full bg-violet-50 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300 text-[9px] font-mono font-bold uppercase border border-violet-200 dark:border-violet-800"
                        >
                          {selectedCount}/8 Active
                        </span>
                      </h4>
                      <p className="text-[10px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                        Toggle specific resume sections on/off before generating the final PDF
                      </p>
                    </div>
                    <div className="flex items-center gap-2 text-[10px] shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleAll(true)}
                        className="text-violet-700 dark:text-violet-400 hover:underline font-bold cursor-pointer"
                      >
                        All
                      </button>
                      <span className="text-zinc-400 dark:text-zinc-600" aria-hidden="true">|</span>
                      <button
                        type="button"
                        onClick={() => toggleAll(false)}
                        className="text-zinc-500 dark:text-zinc-400 hover:underline font-bold cursor-pointer"
                      >
                        None
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    {PDF_EXPORT_SECTION_META.map(({ key, label, hint, Icon }) => {
                      const checked = sections[key];
                      return (
                        <button
                          key={label}
                          type="button"
                          role="switch"
                          aria-checked={checked}
                          onClick={() => toggleSection(key)}
                          className={`w-full text-left flex items-center justify-between p-3 rounded-2xl border transition-all cursor-pointer select-none ${
                            checked
                              ? "bg-violet-50 dark:bg-violet-950/30 border-violet-300 dark:border-violet-800 text-violet-950 dark:text-violet-200"
                              : "bg-white dark:bg-[#111116] border-zinc-200 dark:border-zinc-800 text-zinc-500 hover:border-zinc-300 dark:hover:border-zinc-700"
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <Icon
                              className={`w-4 h-4 ${
                                checked
                                  ? "text-violet-600 dark:text-violet-400"
                                  : "text-zinc-400 dark:text-zinc-600"
                              }`}
                              aria-hidden="true"
                            />
                            <div>
                              <span className="text-xs font-bold block">{label}</span>
                              <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                                {hint}
                              </span>
                            </div>
                          </div>
                          {checked ? (
                            <CheckSquare className="w-4 h-4 text-violet-600 dark:text-violet-400" aria-hidden="true" />
                          ) : (
                            <Square className="w-4 h-4 text-zinc-400 dark:text-zinc-600" aria-hidden="true" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Bottom Action in Sidebar */}
              <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => handlePrint()}
                  disabled={selectedCount === 0}
                  className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-violet-700 to-purple-600 hover:from-violet-600 hover:to-purple-500 text-white font-black text-xs uppercase tracking-wider transition-all shadow-lg shadow-violet-600/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Printer className="w-4 h-4" />
                  <span>Generate & Print PDF</span>
                </button>
              </div>
            </div>

            {/* Right Printable Preview Pane (8 cols) */}
            <div className="lg:col-span-8 bg-zinc-200/60 dark:bg-[#09090b] p-4 md:p-8 overflow-y-auto flex flex-col items-center">
              <div className="w-full max-w-[210mm] mb-3 flex items-center justify-between text-xs text-zinc-600 dark:text-zinc-400 px-2">
                <span className="font-semibold flex items-center gap-1.5">
                  <Eye className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
                  <span>Real-Time Printable Page Representation</span>
                </span>
                <span className="text-[11px] font-mono bg-white dark:bg-[#111116] px-2.5 py-1 rounded-lg border border-zinc-200 dark:border-zinc-800 flex items-center gap-1.5">
                  <span className="text-violet-700 dark:text-violet-400 font-bold uppercase">
                    {formatExportTemplateLabel(exportTemplate)}
                  </span>
                  <span className="text-zinc-400 dark:text-zinc-600">·</span>
                  <span>{selectedCount} Sections</span>
                </span>
              </div>

              {/* Printable Document Canvas */}
              <div ref={printAreaRef} className="w-full max-w-[210mm]">
                <PdfPreviewTemplates
                  exportTemplate={exportTemplate}
                  reportTheme={reportTheme}
                  customTitle={customTitle}
                  customName={customName}
                  targetRole={targetRole}
                  fileName={fileName}
                  linkedinUrl={linkedinUrl}
                  linkedInTrustScore={linkedInTrustScore}
                  result={result}
                  experienceItems={experienceItems}
                  educationItems={educationItems}
                  certificationItems={certificationItems}
                  initials={initials}
                  overallScore={overallScore}
                  atsCompatibility={atsCompatibility}
                  skillsMatch={skillsMatch}
                  formattingScore={formattingScore}
                  includeSummary={sections.summary}
                  includeExperience={sections.experience}
                  includeEducation={sections.education}
                  includeBenchmarks={sections.benchmarks}
                  includeSkills={sections.skills}
                  includeTrajectory={sections.trajectory}
                  includeChecklist={sections.checklist}
                  includeLinkedIn={sections.linkedin}
                />
              </div>
            </div>
          </div>
      </div>
    </div>
  );
};
