import React from "react";
import { Award, AlignLeft, Wand2, Check, Layout } from "lucide-react";
import { sanitizeDownloadFilenameStem } from "../utils/fileDownload";
import type { ExportTemplate, ReportAccentTheme } from "./PdfPreviewTemplates";

export function clampPreviewScore(value: unknown, fallback = 85): number {
  const num = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(100, Math.max(0, Math.round(num)));
}

export function formatExportTemplateLabel(exportTemplate: ExportTemplate): string {
  if (exportTemplate === "modern-executive") return "Modern Executive";
  if (exportTemplate === "minimalist-ats") return "Minimalist ATS";
  return "Creative Impact";
}

export function buildPdfPreviewDocumentTitle(
  customName: string,
  exportTemplate: ExportTemplate
): string {
  const safeStem = sanitizeDownloadFilenameStem(customName, "Candidate");
  const templateSlug =
    exportTemplate === "modern-executive"
      ? "Modern_Executive"
      : exportTemplate === "minimalist-ats"
      ? "Minimalist_ATS"
      : "Creative_Impact";
  return `${safeStem}_${templateSlug}_ATS_Report`;
}

export function resolvePreviewFallbackData(result: any) {
  const experienceItems =
    result?.careerTimeline && result.careerTimeline.length > 0
      ? result.careerTimeline
      : [
          {
            role: result?.careerPath?.topRole || "Senior Technology & Engineering Leader",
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

  const educationItems =
    result?.education && result.education.length > 0
      ? result.education
      : result?.educationHistory && result.educationHistory.length > 0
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

  const certificationItems = result?.improvementPlan?.recommendedCertifications || [
    "AWS Certified Solutions Architect – Professional",
    "Google Cloud Certified Professional Cloud Architect",
    "Certified Kubernetes Administrator (CKA)",
  ];

  return { experienceItems, educationItems, certificationItems };
}

interface TemplateOptionMeta {
  id: ExportTemplate;
  title: string;
  badge: string;
  description: string;
  Icon: typeof Award;
  accent: "violet" | "purple" | "zinc";
}

const TEMPLATE_OPTIONS: TemplateOptionMeta[] = [
  {
    id: "modern-executive",
    title: "Modern Executive",
    badge: "Recommended",
    description:
      "Corporate balance with executive scorecards, strategic roadmaps & verified badges",
    Icon: Award,
    accent: "violet",
  },
  {
    id: "minimalist-ats",
    title: "Minimalist ATS",
    badge: "100% Parsable",
    description:
      "High-density linear architecture, hairline rules & clean text flow designed for parsing bots",
    Icon: AlignLeft,
    accent: "zinc",
  },
  {
    id: "creative-impact",
    title: "Creative Impact",
    badge: "Visual Focus",
    description:
      "Hero banner, visual horizontal score progress bars, dynamic two-column split & executive accents",
    Icon: Wand2,
    accent: "purple",
  },
];

export const ExportTemplateSelector: React.FC<{
  exportTemplate: ExportTemplate;
  onSelect: (template: ExportTemplate) => void;
}> = ({ exportTemplate, onSelect }) => (
  <div className="space-y-3">
    <div className="flex items-center justify-between">
      <span className="text-xs font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-400 flex items-center gap-1.5">
        <Layout className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" aria-hidden="true" />
        <span>Export Template</span>
      </span>
      <span className="text-[10px] text-violet-700 dark:text-violet-400 font-mono font-bold uppercase">
        {formatExportTemplateLabel(exportTemplate)}
      </span>
    </div>

    <div className="grid grid-cols-1 gap-2">
      {TEMPLATE_OPTIONS.map(({ id, title, badge, description, Icon, accent }) => {
        const isSelected = exportTemplate === id;
        const isPurple = accent === "purple";
        return (
          <button
            key={id}
            type="button"
            aria-pressed={isSelected}
            onClick={() => onSelect(id)}
            className={`p-2.5 rounded-2xl border text-left transition-all flex items-start justify-between cursor-pointer group ${
              isSelected
                ? isPurple
                  ? "bg-purple-50 dark:bg-purple-950/40 border-purple-500 ring-1 ring-purple-500/40 text-zinc-950 dark:text-white"
                  : "bg-violet-50 dark:bg-violet-950/40 border-violet-500 ring-1 ring-violet-500/40 text-zinc-950 dark:text-white"
                : "bg-white dark:bg-[#111116] border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-zinc-700"
            }`}
          >
            <div className="flex items-start gap-2.5">
              <div
                className={`p-1.5 rounded-xl mt-0.5 ${
                  isSelected
                    ? isPurple
                      ? "bg-purple-100 dark:bg-purple-900/50 text-purple-700 dark:text-purple-300"
                      : "bg-violet-100 dark:bg-violet-900/50 text-violet-700 dark:text-violet-300"
                    : "bg-zinc-100 dark:bg-[#16161d] text-zinc-500 dark:text-zinc-400 group-hover:text-zinc-950 dark:group-hover:text-white"
                }`}
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
              </div>
              <div>
                <div className="text-xs font-bold flex items-center gap-1.5">
                  <span>{title}</span>
                  <span
                    className={`text-[9px] px-1.5 py-0.5 rounded font-mono font-bold uppercase ${
                      accent === "purple"
                        ? "bg-purple-100 dark:bg-purple-900/60 text-purple-800 dark:text-purple-200"
                        : accent === "zinc"
                        ? "bg-zinc-200 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200"
                        : "bg-violet-100 dark:bg-violet-900/60 text-violet-800 dark:text-violet-200"
                    }`}
                  >
                    {badge}
                  </span>
                </div>
                <p className="text-[10px] text-zinc-500 dark:text-zinc-400 mt-0.5 leading-snug">
                  {description}
                </p>
              </div>
            </div>
            <div
              className={`w-4 h-4 rounded-full mt-1 flex items-center justify-center shrink-0 border ${
                isSelected
                  ? isPurple
                    ? "border-purple-600 bg-purple-600 text-white"
                    : "border-violet-600 bg-violet-600 text-white"
                  : "border-zinc-300 dark:border-zinc-700 bg-transparent text-transparent"
              }`}
            >
              <Check className="w-2.5 h-2.5 stroke-[3]" aria-hidden="true" />
            </div>
          </button>
        );
      })}
    </div>
  </div>
);

const PALETTE_OPTIONS: Array<{
  id: ReportAccentTheme;
  label: string;
  activeClass: string;
  hoverBorder: string;
}> = [
  {
    id: "violet",
    label: "Deep Violet",
    activeClass: "bg-violet-600 text-white font-black shadow-sm",
    hoverBorder: "hover:border-violet-400",
  },
  {
    id: "obsidian",
    label: "Obsidian",
    activeClass: "bg-zinc-950 text-white font-black shadow-sm border border-purple-500",
    hoverBorder: "hover:border-purple-400",
  },
  {
    id: "mono",
    label: "Classic Mono",
    activeClass: "bg-zinc-200 text-zinc-950 font-black shadow-sm",
    hoverBorder: "hover:border-zinc-400",
  },
];

export const ReportAccentPalettePicker: React.FC<{
  reportTheme: ReportAccentTheme;
  onSelect: (theme: ReportAccentTheme) => void;
}> = ({ reportTheme, onSelect }) => (
  <div className="space-y-2">
    <span className="text-[11px] font-semibold text-zinc-700 dark:text-zinc-300 block">
      Visual Accent Palette
    </span>
    <div className="grid grid-cols-3 gap-2">
      {PALETTE_OPTIONS.map(({ id, label, activeClass, hoverBorder }) => {
        const isActive = reportTheme === id;
        return (
          <button
            key={id}
            type="button"
            aria-pressed={isActive}
            onClick={() => onSelect(id)}
            className={`py-1.5 px-2 rounded-xl text-[11px] font-bold transition-all cursor-pointer ${
              isActive
                ? activeClass
                : `bg-white dark:bg-[#16161d] border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 ${hoverBorder}`
            }`}
          >
            {label}
          </button>
        );
      })}
    </div>
  </div>
);
