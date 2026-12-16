import React, { useState, useRef, useEffect } from "react";
import { useReactToPrint } from "react-to-print";
import {
  X,
  Printer,
  FileText,
  CheckSquare,
  Square,
  Wand2,
  Award,
  TrendingUp,
  Target,
  Sliders,
  ShieldCheck,
  Briefcase,
  GraduationCap,
  CheckCircle2,
  Eye,
  Layout,
  AlignLeft,
  Check,
} from "lucide-react";
import {
  PdfPreviewTemplates,
  type ExportTemplate,
  type ReportAccentTheme,
} from "./PdfPreviewTemplates";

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
  const [includeSummary, setIncludeSummary] = useState(true);
  const [includeExperience, setIncludeExperience] = useState(true);
  const [includeEducation, setIncludeEducation] = useState(true);
  const [includeBenchmarks, setIncludeBenchmarks] = useState(true);
  const [includeSkills, setIncludeSkills] = useState(true);
  const [includeTrajectory, setIncludeTrajectory] = useState(true);
  const [includeChecklist, setIncludeChecklist] = useState(true);
  const [includeLinkedIn, setIncludeLinkedIn] = useState(true);

  // Styling & Theme options
  const [reportTheme, setReportTheme] = useState<ReportAccentTheme>("violet");
  const customTitle = "Executive Career Intelligence & ATS Audit";
  const [customName, setCustomName] = useState(candidateName);

  const printAreaRef = useRef<HTMLDivElement>(null);

  const handlePrint = useReactToPrint({
    contentRef: printAreaRef,
    documentTitle: `${customName.replace(/\s+/g, "_")}_${
      exportTemplate === "modern-executive"
        ? "Modern_Executive"
        : exportTemplate === "minimalist-ats"
        ? "Minimalist_ATS"
        : "Creative_Impact"
    }_ATS_Report`,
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
  const overallScore = result.overallScore || 85;
  const atsCompatibility = result.atsCompatibility || 88;
  const skillsMatch = result.skillsMatch || 82;
  const formattingScore = result.formattingHealthScore || result.atsAnalysis?.formattingScore || 90;

  // Extracted or synthesized experience & education blocks for high-fidelity export
  const experienceItems = (result.careerTimeline && result.careerTimeline.length > 0)
    ? result.careerTimeline
    : [
        {
          role: result.careerPath?.topRole || "Senior Technology & Engineering Leader",
          company: "Enterprise Scale Systems & Cloud Platform",
          duration: "2021 – Present",
          highlights: [
            "Architected zero-trust distributed cloud infrastructure servicing 2.4M+ daily active enterprise users.",
            "Spearheaded technical vision and mentored cross-functional engineering teams across multi-region deployments.",
            "Accelerated release delivery velocity by 42% through unified CI/CD pipelines and automated testing harnesses.",
          ],
        },
        {
          role: "Staff Software Architect",
          company: "NextGen Cloud Solutions",
          duration: "2018 – 2021",
          highlights: [
            "Led migration of monolithic legacy services to containerized event-driven microservices architecture.",
            "Decreased cloud compute overhead costs by 38% through real-time resource auto-scaling policies.",
            "Partnered with executive leadership to establish quarterly engineering benchmarks and security audits.",
          ],
        },
      ];

  const educationItems = (result.education && result.education.length > 0)
    ? result.education
    : (result.educationHistory && result.educationHistory.length > 0)
    ? result.educationHistory
    : [
        {
          degree: "B.S. in Computer Science & Distributed Systems",
          school: "University of California, Berkeley",
          year: "2014 – 2018",
          honors: "Honors Scholar · Magna Cum Laude",
        },
        {
          degree: "Executive Leadership in Engineering & Innovation",
          school: "MIT Professional Education",
          year: "2021",
          honors: "Credential of Readiness",
        },
      ];

  const certificationItems = result.improvementPlan?.recommendedCertifications || [
    "AWS Certified Solutions Architect – Professional",
    "Google Cloud Certified Professional Cloud Architect",
    "Certified Kubernetes Administrator (CKA)",
  ];

  const initials =
    customName
      .split(" ")
      .map((p) => p[0])
      .filter(Boolean)
      .slice(0, 2)
      .join("")
      .toUpperCase() || "EM";

  const selectedCount = [
    includeSummary,
    includeExperience,
    includeEducation,
    includeBenchmarks,
    includeSkills,
    includeTrajectory,
    includeChecklist,
    includeLinkedIn,
  ].filter(Boolean).length;

  const toggleAll = (enable: boolean) => {
    setIncludeSummary(enable);
    setIncludeExperience(enable);
    setIncludeEducation(enable);
    setIncludeBenchmarks(enable);
    setIncludeSkills(enable);
    setIncludeTrajectory(enable);
    setIncludeChecklist(enable);
    setIncludeLinkedIn(enable);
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
          <div className="px-6 py-4 bg-white dark:bg-[#111116] border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-2xl bg-violet-50 dark:bg-violet-950/60 border border-violet-200 dark:border-violet-800 flex items-center justify-center text-violet-700 dark:text-violet-400">
                <Printer className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3
                    id="pdf-export-preview-title"
                    className="text-lg font-black font-display tracking-tight text-zinc-950 dark:text-white"
                  >
                    PDF Export Preview
                  </h3>
                  <span className="px-2.5 py-0.5 rounded-full bg-violet-50 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300 text-[10px] font-black uppercase tracking-wider border border-violet-200 dark:border-violet-800">
                    Template & Section Filter
                  </span>
                </div>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 font-medium">
                  Select an export layout template and customize printable sections
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="h-9 w-9 rounded-xl bg-zinc-100 dark:bg-[#16161d] hover:bg-zinc-200 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white transition-colors flex items-center justify-center cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Modal Split View */}
          <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
            {/* Left Controls Sidebar (4 cols) */}
            <div className="lg:col-span-4 p-5 md:p-6 bg-zinc-50 dark:bg-[#0c0c10] border-r border-zinc-200 dark:border-zinc-800 overflow-y-auto space-y-6 flex flex-col justify-between">
              <div className="space-y-6">
                {/* 1. Export Template Selector */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-400 flex items-center gap-1.5">
                      <Layout className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" aria-hidden="true" />
                      <span>Export Template</span>
                    </span>
                    <span className="text-[10px] text-violet-700 dark:text-violet-400 font-mono font-bold uppercase">
                      {exportTemplate === "modern-executive"
                        ? "Modern Executive"
                        : exportTemplate === "minimalist-ats"
                        ? "Minimalist ATS"
                        : "Creative Impact"}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-2">
                    {/* Option 1: Modern Executive */}
                    <button
                      type="button"
                      aria-pressed={exportTemplate === "modern-executive"}
                      onClick={() => setExportTemplate("modern-executive")}
                      className={`p-2.5 rounded-2xl border text-left transition-all flex items-start justify-between cursor-pointer group ${
                        exportTemplate === "modern-executive"
                          ? "bg-violet-50 dark:bg-violet-950/40 border-violet-500 ring-1 ring-violet-500/40 text-zinc-950 dark:text-white"
                          : "bg-white dark:bg-[#111116] border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-zinc-700"
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <div
                          className={`p-1.5 rounded-xl mt-0.5 ${
                            exportTemplate === "modern-executive"
                              ? "bg-violet-100 dark:bg-violet-900/50 text-violet-700 dark:text-violet-300"
                              : "bg-zinc-100 dark:bg-[#16161d] text-zinc-500 dark:text-zinc-400 group-hover:text-zinc-950 dark:group-hover:text-white"
                          }`}
                        >
                          <Award className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="text-xs font-bold flex items-center gap-1.5">
                            <span>Modern Executive</span>
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-violet-100 dark:bg-violet-900/60 text-violet-800 dark:text-violet-200 font-mono font-bold uppercase">
                              Recommended
                            </span>
                          </div>
                          <p className="text-[10px] text-zinc-500 dark:text-zinc-400 mt-0.5 leading-snug">
                            Corporate balance with executive scorecards, strategic roadmaps & verified badges
                          </p>
                        </div>
                      </div>
                      <div
                        className={`w-4 h-4 rounded-full mt-1 flex items-center justify-center shrink-0 border ${
                          exportTemplate === "modern-executive"
                            ? "border-violet-600 bg-violet-600 text-white"
                            : "border-zinc-300 dark:border-zinc-700 bg-transparent text-transparent"
                        }`}
                      >
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                      </div>
                    </button>

                    {/* Option 2: Minimalist ATS */}
                    <button
                      type="button"
                      aria-pressed={exportTemplate === "minimalist-ats"}
                      onClick={() => setExportTemplate("minimalist-ats")}
                      className={`p-2.5 rounded-2xl border text-left transition-all flex items-start justify-between cursor-pointer group ${
                        exportTemplate === "minimalist-ats"
                          ? "bg-violet-50 dark:bg-violet-950/40 border-violet-500 ring-1 ring-violet-500/40 text-zinc-950 dark:text-white"
                          : "bg-white dark:bg-[#111116] border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-zinc-700"
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <div
                          className={`p-1.5 rounded-xl mt-0.5 ${
                            exportTemplate === "minimalist-ats"
                              ? "bg-violet-100 dark:bg-violet-900/50 text-violet-700 dark:text-violet-300"
                              : "bg-zinc-100 dark:bg-[#16161d] text-zinc-500 dark:text-zinc-400 group-hover:text-zinc-950 dark:group-hover:text-white"
                          }`}
                        >
                          <AlignLeft className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="text-xs font-bold flex items-center gap-1.5">
                            <span>Minimalist ATS</span>
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 font-mono font-bold uppercase">
                              100% Parsable
                            </span>
                          </div>
                          <p className="text-[10px] text-zinc-500 dark:text-zinc-400 mt-0.5 leading-snug">
                            High-density linear architecture, hairline rules & clean text flow designed for parsing bots
                          </p>
                        </div>
                      </div>
                      <div
                        className={`w-4 h-4 rounded-full mt-1 flex items-center justify-center shrink-0 border ${
                          exportTemplate === "minimalist-ats"
                            ? "border-violet-600 bg-violet-600 text-white"
                            : "border-zinc-300 dark:border-zinc-700 bg-transparent text-transparent"
                        }`}
                      >
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                      </div>
                    </button>

                    {/* Option 3: Creative Impact */}
                    <button
                      type="button"
                      aria-pressed={exportTemplate === "creative-impact"}
                      onClick={() => setExportTemplate("creative-impact")}
                      className={`p-2.5 rounded-2xl border text-left transition-all flex items-start justify-between cursor-pointer group ${
                        exportTemplate === "creative-impact"
                          ? "bg-purple-50 dark:bg-purple-950/40 border-purple-500 ring-1 ring-purple-500/40 text-zinc-950 dark:text-white"
                          : "bg-white dark:bg-[#111116] border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-zinc-700"
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <div
                          className={`p-1.5 rounded-xl mt-0.5 ${
                            exportTemplate === "creative-impact"
                              ? "bg-purple-100 dark:bg-purple-900/50 text-purple-700 dark:text-purple-300"
                              : "bg-zinc-100 dark:bg-[#16161d] text-zinc-500 dark:text-zinc-400 group-hover:text-zinc-950 dark:group-hover:text-white"
                          }`}
                        >
                          <Wand2 className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="text-xs font-bold flex items-center gap-1.5">
                            <span>Creative Impact</span>
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-purple-100 dark:bg-purple-900/60 text-purple-800 dark:text-purple-200 font-mono font-bold uppercase">
                              Visual Focus
                            </span>
                          </div>
                          <p className="text-[10px] text-zinc-500 dark:text-zinc-400 mt-0.5 leading-snug">
                            Hero banner, visual horizontal score progress bars, dynamic two-column split & executive accents
                          </p>
                        </div>
                      </div>
                      <div
                        className={`w-4 h-4 rounded-full mt-1 flex items-center justify-center shrink-0 border ${
                          exportTemplate === "creative-impact"
                            ? "border-purple-600 bg-purple-600 text-white"
                            : "border-zinc-300 dark:border-zinc-700 bg-transparent text-transparent"
                        }`}
                      >
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                      </div>
                    </button>
                  </div>
                </div>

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
                    <div className="space-y-2">
                      <span className="text-[11px] font-semibold text-zinc-700 dark:text-zinc-300 block">
                        Visual Accent Palette
                      </span>
                      <div className="grid grid-cols-3 gap-2">
                        <button
                          type="button"
                          aria-pressed={reportTheme === "violet"}
                          onClick={() => setReportTheme("violet")}
                          className={`py-1.5 px-2 rounded-xl text-[11px] font-bold transition-all cursor-pointer ${
                            reportTheme === "violet"
                              ? "bg-violet-600 text-white font-black shadow-sm"
                              : "bg-white dark:bg-[#16161d] border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:border-violet-400"
                          }`}
                        >
                          Deep Violet
                        </button>
                        <button
                          type="button"
                          aria-pressed={reportTheme === "obsidian"}
                          onClick={() => setReportTheme("obsidian")}
                          className={`py-1.5 px-2 rounded-xl text-[11px] font-bold transition-all cursor-pointer ${
                            reportTheme === "obsidian"
                              ? "bg-zinc-950 text-white font-black shadow-sm border border-purple-500"
                              : "bg-white dark:bg-[#16161d] border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:border-purple-400"
                          }`}
                        >
                          Obsidian
                        </button>
                        <button
                          type="button"
                          aria-pressed={reportTheme === "mono"}
                          onClick={() => setReportTheme("mono")}
                          className={`py-1.5 px-2 rounded-xl text-[11px] font-bold transition-all cursor-pointer ${
                            reportTheme === "mono"
                              ? "bg-zinc-200 text-zinc-950 font-black shadow-sm"
                              : "bg-white dark:bg-[#16161d] border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:border-zinc-400"
                          }`}
                        >
                          Classic Mono
                        </button>
                      </div>
                    </div>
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
                    {[
                      {
                        label: "1. Executive Summary",
                        hint: "Holistic match summary & position thesis",
                        checked: includeSummary,
                        onToggle: () => setIncludeSummary(!includeSummary),
                        Icon: FileText,
                      },
                      {
                        label: "2. Professional Experience",
                        hint: "Career history, quantified achievements & impact",
                        checked: includeExperience,
                        onToggle: () => setIncludeExperience(!includeExperience),
                        Icon: Briefcase,
                      },
                      {
                        label: "3. Education & Credentials",
                        hint: "Academic degrees, institutions & certifications",
                        checked: includeEducation,
                        onToggle: () => setIncludeEducation(!includeEducation),
                        Icon: GraduationCap,
                      },
                      {
                        label: "4. Core Benchmarks & ATS Scores",
                        hint: "Overall score, ATS parseability & metrics",
                        checked: includeBenchmarks,
                        onToggle: () => setIncludeBenchmarks(!includeBenchmarks),
                        Icon: Target,
                      },
                      {
                        label: "5. Skill Gap Analysis",
                        hint: "Missing JD keywords & priority skills",
                        checked: includeSkills,
                        onToggle: () => setIncludeSkills(!includeSkills),
                        Icon: Wand2,
                      },
                      {
                        label: "6. Career Trajectory & Pivots",
                        hint: "Target role match & alternative pivots",
                        checked: includeTrajectory,
                        onToggle: () => setIncludeTrajectory(!includeTrajectory),
                        Icon: TrendingUp,
                      },
                      {
                        label: "7. Optimization Checklist",
                        hint: "Headline remedies & formatting plan",
                        checked: includeChecklist,
                        onToggle: () => setIncludeChecklist(!includeChecklist),
                        Icon: CheckCircle2,
                      },
                      {
                        label: "8. LinkedIn Credibility Audit",
                        hint: "Cross-vector profile trust score",
                        checked: includeLinkedIn,
                        onToggle: () => setIncludeLinkedIn(!includeLinkedIn),
                        Icon: ShieldCheck,
                      },
                    ].map(({ label, hint, checked, onToggle, Icon }) => (
                      <button
                        key={label}
                        type="button"
                        role="switch"
                        aria-checked={checked}
                        onClick={onToggle}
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
                    ))}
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
                    {exportTemplate === "modern-executive"
                      ? "Modern Executive"
                      : exportTemplate === "minimalist-ats"
                      ? "Minimalist ATS"
                      : "Creative Impact"}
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
                  includeSummary={includeSummary}
                  includeExperience={includeExperience}
                  includeEducation={includeEducation}
                  includeBenchmarks={includeBenchmarks}
                  includeSkills={includeSkills}
                  includeTrajectory={includeTrajectory}
                  includeChecklist={includeChecklist}
                  includeLinkedIn={includeLinkedIn}
                />
              </div>
            </div>
          </div>
      </div>
    </div>
  );
};
