import type { AtsResumeData } from "../utils/docxExport";

export interface SectionStrengthMetric {
  id: "contact" | "summary" | "experience" | "skills" | "education";
  label: string;
  score: number;
  status: "strong" | "moderate" | "needs-work";
  diagnostic: string;
}

const WEAK_ACTION_PATTERNS = [
  "responsible for",
  "worked on",
  "helped with",
  "assisted in",
  "tasked with",
  "participated in",
  "duties included",
  "handled",
  "involved in",
];

// Single-pass precompiled global weak-phrase detector + impact metric matcher
export const WEAK_PHRASE_RX = new RegExp(
  `\\b(${WEAK_ACTION_PATTERNS.map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})\\b`,
  "gi"
);

export const METRIC_IMPACT_RX =
  /\d+%|\$\d+|\d+\s*(k|m|million|billion|users|clients|team|x|hrs|%)|\b(increased|reduced|grew|saved|generated|accelerated|slashed|improved)\b/i;

/**
 * Builds O(N) unigram + bigram + trigram Set from serialized resume text for O(1) keyword lookup.
 */
export function buildClientTokenSet(text: string): { words: Set<string>; phrases: Set<string> } {
  const tokens = (
    text
      .toLowerCase()
      .replace(/c\+\+/g, "cplusplus")
      .replace(/c#/g, "csharp")
      .replace(/ci\/cd/g, "cicd")
      .match(/[a-z0-9][a-z0-9._-]{0,32}/g) || []
  )
    .map((t) => t.replace(/^[._-]+|[._-]+$/g, ""))
    .filter(Boolean);

  const words = new Set<string>();
  const phrases = new Set<string>();
  for (let i = 0; i < tokens.length; i++) {
    words.add(tokens[i]);
    if (i >= 1) phrases.add(`${tokens[i - 1]} ${tokens[i]}`);
    if (i >= 2) phrases.add(`${tokens[i - 2]} ${tokens[i - 1]} ${tokens[i]}`);
  }
  return { words, phrases };
}

export function hasKeywordIndexed(
  kw: string,
  index: { words: Set<string>; phrases: Set<string> },
  lowerText: string
): boolean {
  const norm = kw
    .toLowerCase()
    .replace(/c\+\+/g, "cplusplus")
    .replace(/c#/g, "csharp")
    .replace(/ci\/cd/g, "cicd")
    .trim();
  if (!norm) return false;
  const parts = norm.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return index.words.has(parts[0]) || lowerText.includes(norm);
  }
  if (parts.length <= 3) {
    return index.phrases.has(parts.join(" ")) || lowerText.includes(norm);
  }
  return lowerText.includes(norm);
}

/**
 * Converts structured AtsResumeData into formatted plain text
 * suitable for ATS parser simulation engines.
 */
export function serializeResumeDataToText(data: AtsResumeData | null): string {
  if (!data) return "";

  const lines: string[] = [];

  if (data.name) lines.push(data.name.toUpperCase());
  if (data.title) lines.push(data.title);

  const contacts = [
    data.contact?.phone,
    data.contact?.email,
    data.contact?.location,
    data.contact?.linkedin,
    data.contact?.portfolio,
  ].filter(Boolean);
  if (contacts.length > 0) lines.push(contacts.join(" | "));

  lines.push("\n");

  if (data.summary) {
    lines.push("PROFESSIONAL SUMMARY");
    lines.push(data.summary);
    lines.push("\n");
  }

  if (Array.isArray(data.experience) && data.experience.length > 0) {
    lines.push("WORK EXPERIENCE");
    data.experience.forEach((exp) => {
      lines.push(`${exp.position} — ${exp.company} ${exp.duration ? `(${exp.duration})` : ""}`);
      exp.bulletPoints?.forEach((bp) => {
        lines.push(`• ${bp}`);
      });
      lines.push("");
    });
    lines.push("\n");
  }

  if (data.skills) {
    lines.push("TECHNICAL SKILLS");
    Object.entries(data.skills).forEach(([cat, list]) => {
      if (Array.isArray(list) && list.length > 0) {
        lines.push(`${cat.toUpperCase()}: ${list.join(", ")}`);
      }
    });
    lines.push("\n");
  }

  if (Array.isArray(data.education) && data.education.length > 0) {
    lines.push("EDUCATION");
    data.education.forEach((edu) => {
      lines.push(`${edu.degree}, ${edu.institution} ${edu.year ? `(${edu.year})` : ""}`);
    });
  }

  return lines.join("\n");
}

export function computeSectionStrengths(
  resumeData: AtsResumeData | null,
  quantifiedCount: number,
  totalBullets: number,
  weakCount: number
): SectionStrengthMetric[] {
  if (!resumeData) return [];

  const contactFilled = [
    resumeData.name,
    resumeData.contact?.email,
    resumeData.contact?.phone,
    resumeData.contact?.linkedin,
  ].filter((x) => Boolean(x && x.trim())).length;
  const contactScore = Math.min(100, contactFilled * 25);

  const summaryWords = (resumeData.summary || "").trim().split(/\s+/).filter(Boolean).length;
  const summaryHasMetric = /\d+%|\$\d+|\d+\+/.test(resumeData.summary || "");
  const summaryScore =
    summaryWords === 0
      ? 20
      : Math.min(100, (summaryWords >= 28 && summaryWords <= 90 ? 80 : 60) + (summaryHasMetric ? 20 : 0));

  const metricRatio = totalBullets > 0 ? quantifiedCount / totalBullets : 0;
  const expScore =
    totalBullets === 0
      ? 30
      : Math.min(100, Math.max(35, Math.round(50 + metricRatio * 50 - weakCount * 8)));

  const totalSkills = Object.values(resumeData.skills || {}).flat().filter(Boolean).length;
  const skillsScore = Math.min(100, totalSkills >= 10 ? 96 : totalSkills >= 5 ? 78 : Math.max(30, totalSkills * 14));

  const eduCount = resumeData.education?.length || 0;
  const eduScore = eduCount > 0 ? 95 : 40;

  const toStatus = (s: number): "strong" | "moderate" | "needs-work" =>
    s >= 82 ? "strong" : s >= 65 ? "moderate" : "needs-work";

  return [
    {
      id: "contact",
      label: "Header & Contact",
      score: contactScore,
      status: toStatus(contactScore),
      diagnostic:
        contactFilled >= 4
          ? "Complete ATS contact header with email, phone & LinkedIn."
          : `${4 - contactFilled} key header field(s) missing (add email, phone, LinkedIn).`,
    },
    {
      id: "summary",
      label: "Executive Summary",
      score: summaryScore,
      status: toStatus(summaryScore),
      diagnostic:
        summaryWords === 0
          ? "Summary is empty — add a 3-line target value proposition."
          : summaryHasMetric
          ? `${summaryWords} words with impact proof.`
          : `${summaryWords} words — add 1–2 quantified proof metrics.`,
    },
    {
      id: "experience",
      label: "Experience & Impact",
      score: expScore,
      status: toStatus(expScore),
      diagnostic:
        totalBullets === 0
          ? "No experience bullets detected."
          : `${quantifiedCount} of ${totalBullets} bullets quantified${weakCount > 0 ? ` · ${weakCount} passive phrase(s)` : ""}.`,
    },
    {
      id: "skills",
      label: "Skills Taxonomy",
      score: skillsScore,
      status: toStatus(skillsScore),
      diagnostic:
        totalSkills >= 10
          ? `${totalSkills} structured skills indexed for ATS matching.`
          : `Only ${totalSkills} skills listed — inject missing JD skills.`,
    },
    {
      id: "education",
      label: "Education & Certs",
      score: eduScore,
      status: toStatus(eduScore),
      diagnostic: eduCount > 0 ? `${eduCount} verified credential(s) formatted.` : "Add degree or certification.",
    },
  ];
}
