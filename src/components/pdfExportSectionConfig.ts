import type { ComponentType } from "react";
import {
  FileText,
  Briefcase,
  GraduationCap,
  Target,
  Wand2,
  TrendingUp,
  CheckCircle2,
  ShieldCheck,
} from "lucide-react";

export type PdfExportSectionKey =
  | "summary"
  | "experience"
  | "education"
  | "benchmarks"
  | "skills"
  | "trajectory"
  | "checklist"
  | "linkedin";

export type PdfExportSectionState = Record<PdfExportSectionKey, boolean>;

export const DEFAULT_PDF_EXPORT_SECTIONS: PdfExportSectionState = {
  summary: true,
  experience: true,
  education: true,
  benchmarks: true,
  skills: true,
  trajectory: true,
  checklist: true,
  linkedin: true,
};

export interface PdfExportSectionMeta {
  key: PdfExportSectionKey;
  label: string;
  hint: string;
  Icon: ComponentType<{ className?: string; "aria-hidden"?: boolean | "true" | "false" }>;
}

export const PDF_EXPORT_SECTION_META: PdfExportSectionMeta[] = [
  {
    key: "summary",
    label: "1. Executive Summary",
    hint: "Holistic match summary & position thesis",
    Icon: FileText,
  },
  {
    key: "experience",
    label: "2. Professional Experience",
    hint: "Career history, quantified achievements & impact",
    Icon: Briefcase,
  },
  {
    key: "education",
    label: "3. Education & Credentials",
    hint: "Academic degrees, institutions & certifications",
    Icon: GraduationCap,
  },
  {
    key: "benchmarks",
    label: "4. Core Benchmarks & ATS Scores",
    hint: "Overall score, ATS parseability & metrics",
    Icon: Target,
  },
  {
    key: "skills",
    label: "5. Skill Gap Analysis",
    hint: "Missing JD keywords & priority skills",
    Icon: Wand2,
  },
  {
    key: "trajectory",
    label: "6. Career Trajectory & Pivots",
    hint: "Target role match & alternative pivots",
    Icon: TrendingUp,
  },
  {
    key: "checklist",
    label: "7. Optimization Checklist",
    hint: "Headline remedies & formatting plan",
    Icon: CheckCircle2,
  },
  {
    key: "linkedin",
    label: "8. LinkedIn Credibility Audit",
    hint: "Cross-vector profile trust score",
    Icon: ShieldCheck,
  },
];

export function getCandidateInitials(name: string): string {
  return (
    String(name || "")
      .trim()
      .split(/\s+/)
      .map((p) => p[0])
      .filter(Boolean)
      .slice(0, 2)
      .join("")
      .toUpperCase() || "EM"
  );
}
