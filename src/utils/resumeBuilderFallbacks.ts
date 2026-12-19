import type { AtsResumeData } from "./docxExport";
import type { AtsChatMessage } from "../types";

export interface BulletImprovementResult {
  improvedBullet: string;
  variations: string[];
  metricsAdded: string[];
  explanation: string;
}

export function createDefaultStudioCopilotMessages(): AtsChatMessage[] {
  return [
    {
      id: "copilot_init",
      role: "model",
      text: "I scanned your resume against the target role. Ask what is missing for a crisp breakdown, or click any quick gap check to get one-click resume fixes.",
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      persona: "scanner",
      modelUsed: "gemini-4-hydrogen",
      followUpPrompts: [
        "Find what is missing for this job",
        "Fix my weakest bullets",
      ],
    },
  ];
}

export function buildFallbackBuilderResume(
  rawResumeText: string,
  analysisResult: any
): AtsResumeData {
  return {
    name: "Candidate Name",
    title: analysisResult?.careerPath?.topRole || analysisResult?.targetRole || "Professional",
    contact: { email: "", phone: "", location: "" },
    summary: rawResumeText ? rawResumeText.slice(0, 260) : "Results-driven professional.",
    experience: [
      {
        id: "exp_1",
        company: "Previous Organization",
        position: analysisResult?.targetRole || "Specialist",
        duration: "2021 - Present",
        bulletPoints: [
          "Spearheaded key initiatives delivering measurable improvements across core deliverables.",
          "Collaborated cross-functionally to execute high-priority product milestones.",
        ],
      },
    ],
    education: [
      {
        id: "edu_1",
        degree: "Bachelor's Degree",
        institution: "University",
        year: "2020",
      },
    ],
    skills: {
      core: analysisResult?.atsAnalysis?.jobKeywordsFound || ["Leadership", "System Design"],
    },
    estimatedAtsScore: analysisResult?.overallScore || 75,
  };
}

export function buildFallbackBulletImprovement(
  company: string,
  position: string
): BulletImprovementResult {
  return {
    improvedBullet: `Spearheaded key initiatives at ${company}, accelerating performance by 35% and delivering measurable impact across cross-functional teams.`,
    variations: [
      `Engineered strategic process improvements, slashing operational overhead by 25% while expanding throughput.`,
      `Orchestrated delivery for ${position} initiatives, boosting reliability by 40% and saving 15+ hours weekly.`,
    ],
    metricsAdded: ["+35% performance gain", "25% overhead reduction", "15+ hours saved weekly"],
    explanation: "Injected quantifiable metrics and active executive power verbs.",
  };
}

export function parseSelectedBulletKey(
  selectedExpKey: string
): { expId: string; bpIdx: number } | null {
  if (!selectedExpKey || !selectedExpKey.includes(":")) return null;
  const lastColon = selectedExpKey.lastIndexOf(":");
  const expId = selectedExpKey.slice(0, lastColon);
  const bpIdx = Number.parseInt(selectedExpKey.slice(lastColon + 1), 10);
  if (!expId || !Number.isInteger(bpIdx) || bpIdx < 0) return null;
  return { expId, bpIdx };
}
