import React from "react";
import { ModernExecutiveTemplate } from "./pdfTemplates/ModernExecutiveTemplate";
import { MinimalistAtsTemplate } from "./pdfTemplates/MinimalistAtsTemplate";
import { CreativeImpactTemplate } from "./pdfTemplates/CreativeImpactTemplate";

export type ExportTemplate = "modern-executive" | "minimalist-ats" | "creative-impact";
export type ReportAccentTheme = "violet" | "obsidian" | "mono";

export interface PdfPreviewTemplatesProps {
  exportTemplate: ExportTemplate;
  reportTheme: ReportAccentTheme;
  customTitle: string;
  customName: string;
  targetRole: string;
  fileName: string;
  linkedinUrl: string;
  linkedInTrustScore?: number | null;
  result: any;
  experienceItems: any[];
  educationItems: any[];
  certificationItems: string[];
  initials: string;
  overallScore: number;
  atsCompatibility: number;
  skillsMatch: number;
  formattingScore: number;
  includeSummary: boolean;
  includeExperience: boolean;
  includeEducation: boolean;
  includeBenchmarks: boolean;
  includeSkills: boolean;
  includeTrajectory: boolean;
  includeChecklist: boolean;
  includeLinkedIn: boolean;
}

export type TemplateBodyProps = Omit<PdfPreviewTemplatesProps, "exportTemplate">;

export const PdfPreviewTemplates: React.FC<PdfPreviewTemplatesProps> = ({ exportTemplate, ...props }) => {
  if (exportTemplate === "modern-executive") {
    return <ModernExecutiveTemplate {...props} />;
  }
  if (exportTemplate === "minimalist-ats") {
    return <MinimalistAtsTemplate {...props} />;
  }
  return <CreativeImpactTemplate {...props} />;
};
