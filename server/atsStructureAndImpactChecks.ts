import {
  BUZZWORDS_LIST,
  REDUNDANT_TERMS,
} from "./atsTaxonomy";
import type { ScoreReasonItem } from "./atsDiagnostics";
import { analyzeBulletsAndImpact } from "./atsBulletAnalyzer";
import type { AtsCheckContribution } from "./atsRuleChecks";

const STANDARD_HEADERS = [
  "EXPERIENCE",
  "WORK EXPERIENCE",
  "WORK HISTORY",
  "PROFESSIONAL EXPERIENCE",
  "EDUCATION",
  "SKILLS",
  "TECHNICAL SKILLS",
  "PROJECTS",
  "SUMMARY",
  "PROFESSIONAL SUMMARY",
  "CERTIFICATIONS",
  "AWARDS",
];

export function evaluateContactAndSectionChecks(
  resumeText: string
): AtsCheckContribution & {
  hasEmail: boolean;
  hasPhone: boolean;
  hasLinkedIn: boolean;
  foundHeaders: string[];
} {
  let rulesDelta = 0;
  let formattingDelta = 0;
  const flags: string[] = [];
  const reasons: ScoreReasonItem[] = [];

  const hasEmail = /[\w.-]+@([\w-]+\.)+[\w-]{2,6}/i.test(resumeText);
  const hasPhone =
    /(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/.test(resumeText);
  const hasLinkedIn = /linkedin\.com\/in\/[a-z0-9\-_%]+/i.test(resumeText);

  if (!hasEmail || !hasPhone) {
    const pen = (!hasEmail ? 10 : 0) + (!hasPhone ? 8 : 0);
    rulesDelta -= pen;
    if (!hasEmail) {
      flags.push(
        "Missing Email Address: Contact visibility is critical for ATS candidate profile creation."
      );
    }
    if (!hasPhone) {
      flags.push(
        "Missing Phone Number: Recruiter outreach accessibility is compromised."
      );
    }
    reasons.push({
      id: "contact-missing",
      dimension: "ATS Compatibility",
      title: "Incomplete Contact Header Metadata",
      impact: `-${pen} pts`,
      impactValue: -pen,
      status: "critical",
      reason:
        "ATS parsers require a valid Email address and Phone number near the top of your resume to create your candidate profile.",
      evidence: `Email: ${hasEmail ? "Present" : "Missing"} · Phone: ${hasPhone ? "Present" : "Missing"}`,
      actionableFix:
        "Place your Email and Phone number on a clean plain-text line directly below your name.",
      sourceLabel: "Resume Contact Header Parser",
      sourceCategory: "resume",
    });
  } else {
    reasons.push({
      id: "contact-verified",
      dimension: "ATS Compatibility",
      title: "Complete Contact & Identity Header",
      impact: "+6 pts",
      impactValue: 6,
      status: "positive",
      reason:
        "Email and phone number are cleanly positioned in plain text so ATS software extracts your contact info accurately.",
      evidence: `Email: Verified · Phone: Verified${hasLinkedIn ? " · LinkedIn URL: Verified" : ""}`,
      actionableFix: "Contact header is clean and ATS-readable.",
      sourceLabel: "Resume Contact Header Parser",
      sourceCategory: "resume",
    });
  }

  const foundHeaders = Array.from(
    new Set(
      STANDARD_HEADERS.filter((h) =>
        new RegExp(`\\b${h}\\b`, "i").test(resumeText)
      ).map((h) => {
        if (h.includes("EXPERIENCE") || h.includes("HISTORY")) return "EXPERIENCE";
        if (h.includes("SKILL")) return "SKILLS";
        if (h.includes("SUMMARY")) return "SUMMARY";
        return h;
      })
    )
  );

  if (foundHeaders.length < 3) {
    rulesDelta -= 15;
    formattingDelta -= 20;
    flags.push(
      `Incomplete Sectioning: Critical standard headers missing. Found: ${foundHeaders.join(", ") || "None"}`
    );
    reasons.push({
      id: "sections-incomplete",
      dimension: "ATS Compatibility",
      title: `Missing Standard ATS Section Headings (${foundHeaders.length}/4 Core Found)`,
      impact: "-15 pts",
      impactValue: -15,
      status: "critical",
      reason:
        "ATS parsers segment resumes by recognizing standard headers (Summary, Work Experience, Technical Skills, Education).",
      evidence: `Detected headers: ${foundHeaders.join(", ") || "Unstructured text"}`,
      actionableFix:
        "Add explicit, standalone lines for PROFESSIONAL SUMMARY, WORK EXPERIENCE, TECHNICAL SKILLS, and EDUCATION.",
      sourceLabel: "ATS Section Structure Parser",
      sourceCategory: "ats_rules",
    });
  } else {
    reasons.push({
      id: "sections-verified",
      dimension: "ATS Compatibility",
      title: `Standardized ATS Section Hierarchy (${foundHeaders.length} Sections Indexed)`,
      impact: "+8 pts",
      impactValue: 8,
      status: "positive",
      reason:
        "All mandatory chronological and competency sections are clearly delineated for parser segmentation.",
      evidence: `Indexed sections: ${foundHeaders.join(", ")}`,
      actionableFix:
        "Keep section headers in clean uppercase or title case on isolated lines.",
      sourceLabel: "ATS Section Structure Parser",
      sourceCategory: "ats_rules",
    });
  }

  return {
    rulesDelta,
    formattingDelta,
    flags,
    reasons,
    hasEmail,
    hasPhone,
    hasLinkedIn,
    foundHeaders,
  };
}

export function evaluateImpactAndLanguageChecks(params: {
  resumeText: string;
  strictnessMultiplier: number;
}): AtsCheckContribution & {
  bulletMetrics: ReturnType<typeof analyzeBulletsAndImpact>;
} {
  const { resumeText, strictnessMultiplier } = params;
  let rulesDelta = 0;
  let formattingDelta = 0;
  const flags: string[] = [];
  const reasons: ScoreReasonItem[] = [];

  const bulletMetrics = analyzeBulletsAndImpact(resumeText);
  const {
    extractedMetrics,
    strongVerbsFound,
    weakPhrasesFound,
    quantifiedBulletsCount,
    totalBulletsCount,
    bulletPointQualityScore,
  } = bulletMetrics;

  if (bulletPointQualityScore >= 75) {
    rulesDelta += 6;
    reasons.push({
      id: "bullet-impact-strong",
      dimension: "Impact & Metrics",
      title: `High-Impact XYZ Bullet Framing (${bulletPointQualityScore}/100)`,
      impact: "+14 pts",
      impactValue: 14,
      status: "positive",
      reason: `${quantifiedBulletsCount} of ${totalBulletsCount} experience bullets contain hard business/engineering metrics paired with strong action verbs.`,
      evidence: `Metrics verified: ${extractedMetrics.slice(0, 5).join(", ") || "Quantified outcomes"} · Verbs: ${strongVerbsFound.slice(0, 4).join(", ")}`,
      actionableFix:
        "Continue framing achievements using [Action Verb] + [Technical Scope] + [Quantified Business Outcome].",
      sourceLabel: "Resume Bullet Impact Audit",
      sourceCategory: "resume",
    });
  } else {
    const pen = Math.round(
      (75 - bulletPointQualityScore) * 0.25 * strictnessMultiplier
    );
    rulesDelta -= pen;
    flags.push(
      `Bullet Impact Deficit (Score ${bulletPointQualityScore}/100): Only ${quantifiedBulletsCount} of ${totalBulletsCount} bullets contain quantifiable metrics (%, $, latency/scale numbers).`
    );
    reasons.push({
      id: "bullet-impact-weak",
      dimension: "Impact & Metrics",
      title: `Low Quantified Metric Density in Experience (${bulletPointQualityScore}/100)`,
      impact: `-${pen} pts`,
      impactValue: -pen,
      status: bulletPointQualityScore < 50 ? "critical" : "warning",
      reason: `Hiring rubrics prioritize measurable outcomes over task lists. Only ${quantifiedBulletsCount}/${totalBulletsCount} bullets include measurable numbers.`,
      evidence:
        extractedMetrics.length > 0
          ? `Found metrics (${extractedMetrics.slice(0, 3).join(", ")}), but ${totalBulletsCount - quantifiedBulletsCount} bullets lack numbers.`
          : "Zero hard percentages (%), revenue/cost figures ($), or latency/scale multipliers detected.",
      actionableFix:
        "Rewrite unquantified bullets using [Action Verb] + [Work Done] + [Verified %/$/Time Impact] without guessing fake numbers.",
      sourceLabel: "Resume Bullet Impact Audit",
      sourceCategory: "resume",
    });
  }

  const lowerResume = resumeText.toLowerCase();
  const foundBuzzwords = BUZZWORDS_LIST.filter((b) => lowerResume.includes(b));
  if (foundBuzzwords.length > 0 || weakPhrasesFound.length > 0) {
    const pen = Math.min(12, (foundBuzzwords.length + weakPhrasesFound.length) * 3);
    rulesDelta -= pen;
    const allWeak = [...weakPhrasesFound, ...foundBuzzwords].slice(0, 4);
    flags.push(
      `Passive / Subjective Phrasing (${allWeak.length} instances): Detected '${allWeak.join("', '")}'. Replace subjective claims with verifiable metrics.`
    );
    reasons.push({
      id: "buzzwords-penalty",
      dimension: "Impact & Metrics",
      title: "Subjective Buzzwords or Passive Verbs Detected",
      impact: `-${pen} pts`,
      impactValue: -pen,
      status: "warning",
      reason:
        "Recruiter evaluation rubrics downgrade resumes that rely on passive phrasing ('responsible for') or clichés ('hardworking').",
      evidence: `Flagged terms: "${allWeak.join('", "')}"`,
      actionableFix:
        "Replace 'Responsible for / Worked on' with direct action verbs + a concrete verified metric.",
      sourceLabel: "Action Language Analyzer",
      sourceCategory: "resume",
    });
  }

  const foundRedundant = REDUNDANT_TERMS.filter((rt) =>
    new RegExp(`\\b${rt.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(
      resumeText
    )
  );
  if (foundRedundant.length > 0) {
    rulesDelta -= 8;
    formattingDelta -= 8;
    flags.push(
      `Redundant Content: Found '${foundRedundant.slice(0, 3).join("', '")}'. Remove high-school marks or personal demographic fields.`
    );
  }

  return { rulesDelta, formattingDelta, flags, reasons, bulletMetrics };
}

export function evaluateTimelineCheck(resumeText: string): AtsCheckContribution {
  let formattingDelta = 0;
  const flags: string[] = [];
  const reasons: ScoreReasonItem[] = [];

  const yearMatches = resumeText.match(/\b(20\d{2}|199\d)\b/g) || [];
  const hasPresent = /\b(present|current|now)\b/i.test(resumeText);
  if (yearMatches.length >= 2) {
    reasons.push({
      id: "timeline-verified",
      dimension: "Career Trajectory",
      title: "Clear Chronological Tenure Progression",
      impact: "+9 pts",
      impactValue: 9,
      status: "positive",
      reason:
        "Explicit start and end date markers allow ATS parsers to calculate cumulative domain experience accurately.",
      evidence: `Detected timeline markers (${Array.from(new Set(yearMatches)).slice(0, 4).join(", ")}${hasPresent ? " – Present" : ""}).`,
      actionableFix:
        "Ensure all roles use uniform 'YYYY - YYYY' or 'MMM YYYY - Present' date formatting.",
      sourceLabel: "Chronological Tenure Parser",
      sourceCategory: "resume",
    });
  } else {
    formattingDelta -= 10;
    flags.push(
      "Experience Section: Missing clear date ranges (e.g., '2021 - Present') for work history entries."
    );
    reasons.push({
      id: "timeline-missing",
      dimension: "Career Trajectory",
      title: "Ambiguous Employment Date Ranges",
      impact: "-10 pts",
      impactValue: -10,
      status: "warning",
      reason:
        "ATS experience calculators cannot compute total years of experience without explicit date intervals.",
      evidence:
        "Fewer than 2 standard four-digit year markers detected in work history.",
      actionableFix:
        "Add explicit 'MMM YYYY – MMM YYYY' or 'YYYY – Present' dates next to every role.",
      sourceLabel: "Chronological Tenure Parser",
      sourceCategory: "resume",
    });
  }

  return { rulesDelta: 0, formattingDelta, flags, reasons };
}
