import { STRONG_ACTION_VERBS, WEAK_PASSIVE_PHRASES } from "./atsTaxonomy";
import type { ModelCalibrationConfig } from "./atsCalibration";
import type { ScoreReasonItem } from "./atsDiagnostics";

const BULLET_MARKER_REGEX = /^[•○▪\-*●]\s*/;
const METRIC_EXTRACTION_REGEX =
  /\b(?:\d+(?:\.\d+)?%|\$\d+(?:[.,]\d+)*(?:\s*[kmbKMB]|(?:\s*million|\s*billion|\s*annually))?|\d+(?:\.\d+)?x|\d+\+\s*(?:years|engineers|developers|users|clients|deployments|transactions|microservices)|p99|p95|\d+\s*ms)\b/gi;
const QUANTIFIED_BULLET_REGEX =
  /\d+%|\$\d+|\b\d+(?:\.\d+)?x\b|\b\d{1,3}(?:,\d{3})+\+?\b|\b\d+\+?\s*(?:ms|seconds|hours|days|weeks|months|engineers|developers|users|deployments|M|K)\b/i;

export interface BulletDiagnosticItem {
  original: string;
  hasActionVerb: boolean;
  hasMetric: boolean;
  hasWeakPhrase: boolean;
  score: number;
  issueReason: string;
  suggestedRewrite: string;
}

export interface BulletImpactAnalysisResult {
  extractedMetrics: string[];
  strongVerbsFound: string[];
  weakPhrasesFound: string[];
  quantifiedBulletsCount: number;
  totalBulletsCount: number;
  verbRatio: number;
  bulletPointQualityScore: number;
  bulletAnalyses: BulletDiagnosticItem[];
}

export function resolveStrictnessMultiplier(calibration?: ModelCalibrationConfig): number {
  const mode = calibration?.strictness as string | undefined;
  if (mode === "ruthless" || mode === "faang_strict") return 1.25;
  if (mode === "executive" || mode === "executive_leadership") return 1.15;
  return 1.0;
}

export function clampSimulationPageCount(pages: number): number {
  if (typeof pages !== "number" || !Number.isFinite(pages)) return 1;
  return Math.min(50, Math.max(1, Math.round(pages)));
}

function findLeadingActionVerb(lowerBullet: string): string | undefined {
  const head = lowerBullet.slice(0, 35);
  return STRONG_ACTION_VERBS.find(
    (verb) => lowerBullet.startsWith(verb) || new RegExp(`\\b${verb}\\b`, "i").test(head)
  );
}

export function analyzeBulletsAndImpact(resumeText: string): BulletImpactAnalysisResult {
  const safeText = typeof resumeText === "string" ? resumeText : "";
  const lines = safeText
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  const bulletLines = lines.filter(
    (line) =>
      BULLET_MARKER_REGEX.test(line) ||
      (line.length > 45 &&
        STRONG_ACTION_VERBS.some((verb) => line.toLowerCase().startsWith(verb)))
  );

  const extractedMetrics = Array.from(new Set(safeText.match(METRIC_EXTRACTION_REGEX) || [])).slice(
    0,
    12
  );
  const effectiveBullets =
    bulletLines.length > 0 ? bulletLines : lines.filter((line) => line.length > 50);

  const strongVerbsFound: string[] = [];
  const weakPhrasesFound: string[] = [];
  let quantifiedBulletsCount = 0;
  let strongVerbBulletsCount = 0;
  const bulletAnalyses: BulletDiagnosticItem[] = [];

  for (let idx = 0; idx < effectiveBullets.length; idx++) {
    const cleanBl = effectiveBullets[idx].replace(BULLET_MARKER_REGEX, "").trim();
    const lowerBl = cleanBl.toLowerCase();

    const matchedVerb = findLeadingActionVerb(lowerBl);
    const hasActionVerb = Boolean(matchedVerb);
    if (matchedVerb) {
      strongVerbBulletsCount++;
      const capVerb = matchedVerb.charAt(0).toUpperCase() + matchedVerb.slice(1);
      if (!strongVerbsFound.includes(capVerb)) strongVerbsFound.push(capVerb);
    }

    let hasWeakPhrase = false;
    for (const wp of WEAK_PASSIVE_PHRASES) {
      if (lowerBl.includes(wp)) {
        hasWeakPhrase = true;
        if (!weakPhrasesFound.includes(wp)) weakPhrasesFound.push(wp);
      }
    }

    const hasMetric = QUANTIFIED_BULLET_REGEX.test(cleanBl);
    if (hasMetric) quantifiedBulletsCount++;

    if (idx < 10) {
      let score = 42;
      if (hasActionVerb) score += 26;
      if (hasMetric) score += 30;
      if (hasWeakPhrase) score -= 18;
      score = Math.min(98, Math.max(25, score));

      const issueReason =
        hasActionVerb && hasMetric && !hasWeakPhrase
          ? "Strong XYZ bullet: Combines an authoritative action verb with a concrete, verifiable metric."
          : !hasActionVerb && !hasMetric
          ? "Missing both a strong leading action verb and a quantifiable outcome metric (%, $, latency, or scale)."
          : !hasMetric
          ? "Good action verb, but lacks a measurable outcome (e.g., % latency reduction, $ saved, or user scale)."
          : "Contains a metric, but starts with weak or passive phrasing instead of a high-agency executive verb.";

      const stripped = cleanBl
        .replace(
          /^(responsible for|worked on|helped with|assisted in|duties included|tasked with)\s+/i,
          ""
        )
        .replace(/\.$/, "");
      const lowerCore = stripped ? stripped.charAt(0).toLowerCase() + stripped.slice(1) : "";
      const suggestedRewrite =
        hasActionVerb && hasMetric
          ? cleanBl
          : `Spearheaded ${lowerCore}, delivering [Insert Verified Metric: e.g., +X% throughput or -Yms latency] across [Scope/System].`;

      bulletAnalyses.push({
        original: cleanBl,
        hasActionVerb,
        hasMetric,
        hasWeakPhrase,
        score,
        issueReason,
        suggestedRewrite,
      });
    }
  }

  const totalBulletsCount = Math.max(1, effectiveBullets.length);
  const verbRatio = strongVerbBulletsCount / totalBulletsCount;
  const metricRatio = quantifiedBulletsCount / totalBulletsCount;
  const rawQuality =
    verbRatio * 48 +
    metricRatio * 52 +
    (extractedMetrics.length >= 4 ? 8 : 0) -
    weakPhrasesFound.length * 6;
  const bulletPointQualityScore = Number.isFinite(rawQuality)
    ? Math.min(98, Math.max(32, Math.round(rawQuality)))
    : 32;

  return {
    extractedMetrics,
    strongVerbsFound,
    weakPhrasesFound,
    quantifiedBulletsCount,
    totalBulletsCount,
    verbRatio,
    bulletPointQualityScore,
    bulletAnalyses,
  };
}

export function mapScoreReasonsForSchema(scoreReasons: ScoreReasonItem[]) {
  return scoreReasons.map((sr) => ({
    ...sr,
    category:
      sr.dimension === "Impact & Metrics"
        ? "Impact & XYZ Quantification"
        : sr.dimension === "Skills & Keywords"
        ? "Technical & Domain Keywords"
        : sr.dimension === "Career Trajectory"
        ? "Career Trajectory & Scope"
        : "ATS Structure & Parsing",
    factor: sr.title,
    impactDelta: sr.impactValue,
    scoreEarned: Math.max(35, Math.min(98, 78 + sr.impactValue)),
    maxScore: 100,
    status:
      sr.status === "positive"
        ? "strong"
        : sr.status === "warning"
        ? "moderate"
        : "critical",
    evidenceFromResume: sr.evidence,
    detailedReason: sr.reason,
    howToFix: sr.actionableFix,
  }));
}

export function buildSimulationTrace(params: {
  tokenCount: number;
  tIndexMs: number;
  canonicalSkillCount: number;
  topKeywordCount: number;
  bm25VectorCount: number;
  tBm25Ms: number;
  bm25Score: number;
  foundCount: number;
  missingCount: number;
}) {
  const timestamp = new Date().toISOString();
  return [
    {
      id: "trace-tokenize",
      stage: "Inverted N-Gram Token Indexing",
      algorithm: "Single-Pass Tokenizer (1/2/3-grams + Alias Hints)",
      complexity: `O(N) over ${params.tokenCount} tokens`,
      durationMs: params.tIndexMs,
      status: "passed",
      detail: `Extracted ${params.canonicalSkillCount} canonical skills and ${params.topKeywordCount} priority terms.`,
      timestamp,
    },
    {
      id: "trace-bm25",
      stage: "Okapi BM25 Semantic Saturation",
      algorithm: "BM25 (k1=1.2, b=0.75)",
      complexity: `O(|Q|) across ${params.bm25VectorCount} competency vectors`,
      durationMs: params.tBm25Ms,
      status: params.bm25Score >= 70 ? "passed" : "warn",
      detail: `BM25 Alignment Score: ${params.bm25Score}% · Matched: ${params.foundCount} · Gaps: ${params.missingCount}`,
      timestamp,
    },
  ];
}
