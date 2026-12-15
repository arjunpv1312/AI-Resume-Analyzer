import { useState, useEffect, useRef } from "react";
import type { AtsResumeData } from "../utils/docxExport";
import { apiFetchWithTimeout } from "../utils/apiError";

export interface SectionStrengthMetric {
  id: "contact" | "summary" | "experience" | "skills" | "education";
  label: string;
  score: number;
  status: "strong" | "moderate" | "needs-work";
  diagnostic: string;
}

export interface AtsEngineResult {
  liveScore: number;
  rulesScore: number;
  formattingScore: number;
  bulletQualityScore: number;
  keywordCoveragePct: number;
  flags: string[];
  weakPhrasesDetected: string[];
  sectionMetrics: SectionStrengthMetric[];
  jobKeywordsFound: string[];
  jobKeywordsMissing: string[];
  isCalculating: boolean;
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
const WEAK_PHRASE_RX = new RegExp(
  `\\b(${WEAK_ACTION_PATTERNS.map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})\\b`,
  "gi"
);

const METRIC_IMPACT_RX =
  /\d+%|\$\d+|\d+\s*(k|m|million|billion|users|clients|team|x|hrs|%)|\b(increased|reduced|grew|saved|generated|accelerated|slashed|improved)\b/i;

/**
 * Builds O(N) unigram + bigram + trigram Set from serialized resume text for O(1) keyword lookup.
 */
function buildClientTokenSet(text: string): { words: Set<string>; phrases: Set<string> } {
  const tokens = (
    text
      .toLowerCase()
      .replace(/c\+\+/g, "cplusplus")
      .replace(/c#/g, "csharp")
      .replace(/ci\/cd/g, "cicd")
      .match(/[a-z0-9][a-z0-9._-]{0,32}/g) || []
  ).map((t) => t.replace(/^[._-]+|[._-]+$/g, "")).filter(Boolean);

  const words = new Set<string>();
  const phrases = new Set<string>();
  for (let i = 0; i < tokens.length; i++) {
    words.add(tokens[i]);
    if (i >= 1) phrases.add(`${tokens[i - 1]} ${tokens[i]}`);
    if (i >= 2) phrases.add(`${tokens[i - 2]} ${tokens[i - 1]} ${tokens[i]}`);
  }
  return { words, phrases };
}

function hasKeywordIndexed(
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

  if (data.experience && data.experience.length > 0) {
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
      if (list && list.length > 0) {
        lines.push(`${cat.toUpperCase()}: ${list.join(", ")}`);
      }
    });
    lines.push("\n");
  }

  if (data.education && data.education.length > 0) {
    lines.push("EDUCATION");
    data.education.forEach((edu) => {
      lines.push(`${edu.degree}, ${edu.institution} ${edu.year ? `(${edu.year})` : ""}`);
    });
  }

  return lines.join("\n");
}

function computeSectionStrengths(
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

/**
 * Hook calling the ATS analyzer engine whenever the resume text content is modified,
 * using O(N) inverted indexing for instant client scoring before async server sync.
 */
export function useAtsScoreEngine({
  resumeData,
  jobDescription,
  initialScore = 75,
  initialKeywordsMissing = [],
  initialKeywordsFound = [],
}: {
  resumeData: AtsResumeData | null;
  jobDescription: string;
  initialScore?: number;
  initialKeywordsMissing?: string[];
  initialKeywordsFound?: string[];
}): AtsEngineResult {
  const [liveScore, setLiveScore] = useState<number>(initialScore);
  const [rulesScore, setRulesScore] = useState<number>(initialScore);
  const [formattingScore, setFormattingScore] = useState<number>(85);
  const [bulletQualityScore, setBulletQualityScore] = useState<number>(75);
  const [flags, setFlags] = useState<string[]>([]);
  const [weakPhrasesDetected, setWeakPhrasesDetected] = useState<string[]>([]);
  const [sectionMetrics, setSectionMetrics] = useState<SectionStrengthMetric[]>([]);
  const [jobKeywordsFound, setJobKeywordsFound] = useState<string[]>(initialKeywordsFound);
  const [jobKeywordsMissing, setJobKeywordsMissing] = useState<string[]>(initialKeywordsMissing);
  const [isCalculating, setIsCalculating] = useState<boolean>(false);

  const debounceTimerRef = useRef<any>(null);
  const lastAnalyzedTextRef = useRef<string>("");

  useEffect(() => {
    if (!resumeData) return;

    const currentText = serializeResumeDataToText(resumeData);
    if (!currentText.trim()) return;

    const lowerText = currentText.toLowerCase();
    const tokenIndex = buildClientTokenSet(lowerText);
    const missingSet = new Set((initialKeywordsMissing || []).map((m) => m.toLowerCase()));
    const allTrackedKeywords = Array.from(
      new Set([...(initialKeywordsFound || []), ...(initialKeywordsMissing || [])])
    ).filter(Boolean);

    const localFound: string[] = [];
    const localMissing: string[] = [];
    let newlyMatchedCount = 0;

    for (const kw of allTrackedKeywords) {
      if (hasKeywordIndexed(kw, tokenIndex, lowerText)) {
        localFound.push(kw);
        if (missingSet.has(kw.toLowerCase())) {
          newlyMatchedCount++;
        }
      } else {
        localMissing.push(kw);
      }
    }

    // Single-pass quantified bullets & weak-phrase detection
    const bullets = resumeData.experience?.flatMap((e) => e.bulletPoints || []) || [];
    let quantifiedCount = 0;
    const foundWeakSet = new Set<string>();

    for (const b of bullets) {
      if (METRIC_IMPACT_RX.test(b)) {
        quantifiedCount++;
      }
      WEAK_PHRASE_RX.lastIndex = 0;
      let match: RegExpExecArray | null;
      while ((match = WEAK_PHRASE_RX.exec(b)) !== null) {
        foundWeakSet.add(match[1].toLowerCase());
      }
    }
    const foundWeak = Array.from(foundWeakSet);

    const metricRatio = bullets.length > 0 ? quantifiedCount / bullets.length : 0;
    const instantBulletScore = Math.round(metricRatio * 100);
    const instantMetricBonus = Math.round(metricRatio * 10);
    const instantBonus = newlyMatchedCount * 2.5;

    setSectionMetrics(
      computeSectionStrengths(resumeData, quantifiedCount, bullets.length, foundWeak.length)
    );
    setWeakPhrasesDetected(foundWeak);
    setBulletQualityScore(instantBulletScore);
    if (allTrackedKeywords.length > 0) {
      setJobKeywordsFound(localFound);
      setJobKeywordsMissing(localMissing);
    }

    const calculatedInstantScore = Math.min(
      99,
      Math.max(55, Math.round(initialScore + instantBonus + instantMetricBonus - foundWeak.length * 1.5))
    );
    setLiveScore(calculatedInstantScore);

    if (currentText === lastAnalyzedTextRef.current) {
      return;
    }

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    setIsCalculating(true);
    debounceTimerRef.current = setTimeout(async () => {
      try {
        lastAnalyzedTextRef.current = currentText;

        const res = await apiFetchWithTimeout("/api/ats-analyze-text", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          timeoutMs: 12_000,
          body: JSON.stringify({
            resumeText: currentText,
            jobDescription,
            fileName: `${(resumeData.name || "Resume").replace(/\s+/g, "_")}_ATS.pdf`,
          }),
        });

        if (res.ok) {
          const data = await res.json();
          if (typeof data.overallAtsScore === "number") {
            setLiveScore(Math.max(data.overallAtsScore, calculatedInstantScore));
          }
          if (typeof data.rulesScore === "number") setRulesScore(data.rulesScore);
          if (typeof data.formattingScore === "number") setFormattingScore(data.formattingScore);
          if (typeof data.bulletPointQualityScore === "number") {
            setBulletQualityScore(data.bulletPointQualityScore);
          }
          if (Array.isArray(data.flags)) setFlags(data.flags);
          if (Array.isArray(data.jobKeywordsFound) && data.jobKeywordsFound.length > 0) {
            setJobKeywordsFound(Array.from(new Set([...localFound, ...data.jobKeywordsFound])));
          }
          if (Array.isArray(data.jobKeywordsMissing) && data.jobKeywordsMissing.length > 0) {
            const trulyMissing = data.jobKeywordsMissing.filter(
              (k: string) => !hasKeywordIndexed(k, tokenIndex, lowerText)
            );
            setJobKeywordsMissing(trulyMissing);
          }
        }
      } catch (err) {
        console.warn("Live ATS engine background calculation error:", err);
      } finally {
        setIsCalculating(false);
      }
    }, 350);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [resumeData, jobDescription, initialScore, initialKeywordsMissing, initialKeywordsFound]);

  const totalKw = jobKeywordsFound.length + jobKeywordsMissing.length;
  const keywordCoveragePct = totalKw > 0 ? Math.round((jobKeywordsFound.length / totalKw) * 100) : 100;

  return {
    liveScore,
    rulesScore,
    formattingScore,
    bulletQualityScore,
    keywordCoveragePct,
    flags,
    weakPhrasesDetected,
    sectionMetrics,
    jobKeywordsFound,
    jobKeywordsMissing,
    isCalculating,
  };
}
