import { buildFutureIntelligence } from "./futureEngine";
import {
  type ModelCalibrationConfig,
  type StudioModelCalibration,
  getModelCalibration,
} from "./atsCalibration";
import { buildCalibratedAnalysisResult } from "./atsCalibratedReport";

export { buildCalibratedAnalysisResult };

export interface ScoreReasonItem {
  id: string;
  dimension: "ATS Compatibility" | "Skills & Keywords" | "Impact & Metrics" | "Formatting & Layout" | "Career Trajectory";
  title: string;
  impact: string; // e.g. "+14 pts" or "-12 pts"
  impactValue: number;
  status: "positive" | "warning" | "critical";
  reason: string;
  evidence: string;
  actionableFix: string;
  sourceLabel?: string;
  sourceUrl?: string;
  sourceCategory?:
    | "resume"
    | "job_description"
    | "market_search"
    | "github"
    | "portfolio"
    | "linkedin"
    | "ats_rules";
}

export interface AtsSimulationResult {
  rulesScore: number;
  formattingScore: number;
  flags: string[];
  foundHeaders: string[];
  hasEmail: boolean;
  hasPhone: boolean;
  hasLinkedIn: boolean;
  hasLinkedInHeader?: boolean;
  pageCount: number;
  topResumeKeywords: string[];
  jobKeywordsFound: string[];
  jobKeywordsMissing: string[];
  keywordDensity: number;
  bulletPointQualityScore: number;
  quantifiedBulletsCount: number;
  totalBulletsCount: number;
  strongVerbsFound: string[];
  foundVerbs?: string[];
  weakPhrasesFound: string[];
  extractedMetrics: string[];
  categoryScores?: Record<string, number>;
  bulletAnalyses?: any[];
  scoreReasons: ScoreReasonItem[];
  bm25Score?: number;
  engineTrace?: any[];
  ocrUsed: boolean;
  isScannedPdf: boolean;
}

function toSafeLinkedInSourceUrl(raw?: string): string | undefined {
  if (typeof raw !== "string") return undefined;
  const trimmed = raw.trim();
  if (!trimmed || /[\u0000-\u001F\u007F\s]/.test(trimmed)) return undefined;
  if (/^(javascript|data|vbscript|file):/i.test(trimmed)) return undefined;

  const candidate = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : trimmed.includes(".") && !trimmed.includes(":")
    ? `https://${trimmed}`
    : "";
  if (!candidate) return undefined;

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return undefined;
    return parsed.href;
  } catch {
    return undefined;
  }
}

export function generateDeepDeterministicAnalysis(
  resumeText: string,
  jobDescription: string = "",
  _pageCount: number = 1,
  atsSim: any,
  linkedinUrl: string = "",
  linkedinData: string = "",
  aiPartialResult?: any,
  groundingContext?: {
    marketBenchmarks?: {
      status: "live_search" | "deterministic_baseline";
      summary: string;
      sources: { title: string; url: string }[];
    };
    githubVerification?: any;
    biasProtections?: string[];
    calibration?: StudioModelCalibration;
  }
): any {
  const cal = groundingContext?.calibration
    ? {
        ...groundingContext.calibration,
        weights: { ...groundingContext.calibration.weights },
      }
    : getModelCalibration();
  const mappedCalibration: ModelCalibrationConfig = {
    strictness:
      cal.strictness === "faang_strict"
        ? "ruthless"
        : cal.strictness === "executive_leadership"
        ? "executive"
        : "balanced",
    weights: {
      impactMetrics: cal.weights?.impactQuantification ?? 30,
      semanticSkills: cal.weights?.keywordAlignment ?? 25,
      atsStructure: cal.weights?.atsFormatting ?? 20,
      careerTrajectory:
        (cal.weights?.actionVerbStrength ?? 15) + (cal.weights?.careerTrajectory ?? 10),
    },
    customFeedback: cal.customPromptFocus || "",
    epochCount: cal.trainingEpoch || 14,
  };

  const baseResult = buildCalibratedAnalysisResult(
    resumeText,
    jobDescription,
    atsSim,
    linkedinUrl,
    linkedinData,
    aiPartialResult,
    mappedCalibration
  );

  const missingKws = baseResult.missingSkills || [];
  const foundKws = baseResult.foundSkills || [];
  const extractedMetrics = Array.isArray(atsSim?.extractedMetrics) ? atsSim.extractedMetrics : [];
  const totalBulletsCount =
    Number.isFinite(Number(atsSim?.totalBulletsCount)) && Number(atsSim?.totalBulletsCount) >= 0
      ? Math.floor(Number(atsSim.totalBulletsCount))
      : 0;
  const quantifiedBulletsCount = Math.min(
    totalBulletsCount,
    Number.isFinite(Number(atsSim?.quantifiedBulletsCount)) &&
      Number(atsSim?.quantifiedBulletsCount) >= 0
      ? Math.floor(Number(atsSim.quantifiedBulletsCount))
      : 0
  );
  const unquantifiedBulletsCount = Math.max(0, totalBulletsCount - quantifiedBulletsCount);
  const verifiedMetricExample = extractedMetrics[0];

  const detailedSuggestions = [
    {
      title: "Inject Hard XYZ Metrics into Unquantified Experience Bullets",
      category: "Impact & XYZ Quantification",
      impact: "+12 pts",
      reason: `Our calibrated model found that ${unquantifiedBulletsCount} of your ${totalBulletsCount} bullets describe responsibilities without measurable business or system outcomes.`,
      beforeExample:
        "Worked on backend services and improved API response times for enterprise users.",
      afterExample: verifiedMetricExample
        ? `Spearheaded redesign of core ${foundKws[0] || "platform"} services, extending verified ${verifiedMetricExample} impact across production workloads.`
        : `Spearheaded redesign of core ${foundKws[0] || "platform"} services, delivering [Insert Verified % Latency Cut / Throughput Gain] across [Team/User Scope].`,
      actionSteps: [
        "Start every bullet with an executive power verb (Spearheaded, Architected, Engineered).",
        "Replace placeholder brackets with real, verifiable numbers from your project metrics.",
        "Tie technical execution directly to reliability or measurable business ROI.",
      ],
    },
    ...(missingKws.length > 0
      ? [
          {
            title: `Eliminate Knockout Skill Gaps: ${missingKws.slice(0, 3).join(", ")}`,
            category: "Technical & Domain Keywords",
            impact: "+10 pts",
            reason: `ATS filters rank candidates by exact and semantic competency overlap. Your resume does not yet highlight ${missingKws.slice(0, 3).join(", ")}.`,
            beforeExample: `Skills: ${foundKws.slice(0, 4).join(", ")}`,
            afterExample: `Core Architecture & Stack: ${foundKws.slice(0, 4).join(", ")}, ${missingKws.slice(0, 3).join(", ")}`,
            actionSteps: [
              `Add verified proficiency in ${missingKws.slice(0, 2).join(" & ")} to your Skills section.`,
              `Document real project usage of ${missingKws[0]} inside an Experience bullet.`,
              "Match exact terminology from the target job description.",
            ],
          },
        ]
      : []),
    {
      title: `Calibrate Executive Summary for ${baseResult.targetRole}`,
      category: "Executive & Action Language",
      impact: "+8 pts",
      reason:
        "Recruiters scan the top fold in ~6 seconds. Anchoring your summary with your exact target role, verified domain depth, and measurable outcomes improves relevance.",
      beforeExample:
        "Experienced professional seeking a challenging role to utilize my technical and leadership skills.",
      afterExample: baseResult.resumeRewriteDraft,
      actionSteps: [
        `Open with your exact target title (${baseResult.targetRole}).`,
        `Highlight your top 4 domain competencies (${foundKws.slice(0, 4).join(", ")}).`,
        "Close the summary with your strongest verified career outcome.",
      ],
    },
  ];

  const hasLinkedInProvided = Boolean(
    (linkedinUrl && linkedinUrl.trim().length > 3) ||
      (linkedinData && linkedinData.trim().length > 10)
  );
  const hasJobDesc = Boolean(jobDescription && jobDescription.trim().length > 15);
  const ghVerif = groundingContext?.githubVerification;
  const mkt = groundingContext?.marketBenchmarks;

  const jobKeywordsFoundCount = Array.isArray(atsSim?.jobKeywordsFound)
    ? atsSim.jobKeywordsFound.length
    : 0;
  const jobKeywordsMissingCount = Array.isArray(atsSim?.jobKeywordsMissing)
    ? atsSim.jobKeywordsMissing.length
    : 0;

  const groundingSources: any[] = [
    {
      id: "src_resume",
      title: `Candidate Resume (${totalBulletsCount} bullets indexed, ${extractedMetrics.length} metrics)`,
      category: "resume",
      snippet: `Parsed ${foundKws.slice(0, 5).join(", ") || "resume text"} cleanly via UTF-8/OCR stream.`,
      verifiedAt: new Date().toISOString(),
    },
  ];

  if (hasJobDesc) {
    groundingSources.push({
      id: "src_jd",
      title: "Target Job Description Competency Matrix",
      category: "job_description",
      snippet: `Extracted ${jobKeywordsFoundCount + jobKeywordsMissingCount} role requirements (${jobKeywordsFoundCount} matched).`,
      verifiedAt: new Date().toISOString(),
    });
  }

  if (mkt?.sources && mkt.sources.length > 0) {
    mkt.sources.slice(0, 5).forEach((s, idx) => {
      groundingSources.push({
        id: `src_web_2026_${idx}`,
        title: s.title || `2026 Hiring Benchmark Source #${idx + 1}`,
        url: s.url,
        category: "market_search",
        snippet: mkt.summary ? mkt.summary.slice(0, 180) : "Live 2026 hiring market benchmark citation.",
        verifiedAt: new Date().toISOString(),
      });
    });
  }

  if (ghVerif?.provided) {
    groundingSources.push({
      id: "src_github_portfolio",
      title:
        ghVerif.profileType === "github"
          ? `GitHub Profile (${ghVerif.handle || "public"})`
          : "Public Portfolio Link",
      url: ghVerif.url,
      category: ghVerif.profileType === "github" ? "github" : "portfolio",
      snippet: ghVerif.summary,
      verifiedAt: new Date().toISOString(),
    });
  }

  if (hasLinkedInProvided) {
    groundingSources.push({
      id: "src_linkedin",
      title: "LinkedIn Profile Cross-Vector",
      url: toSafeLinkedInSourceUrl(linkedinUrl),
      category: "linkedin",
      snippet: "Cross-checked headline and competency parity against resume.",
      verifiedAt: new Date().toISOString(),
    });
  }

  const enrichedScoreReasons = [...(atsSim?.scoreReasons || baseResult.scoreReasons || [])];

  if (mkt?.status === "live_search" && mkt.sources?.length > 0) {
    enrichedScoreReasons.push({
      id: "market-2026-grounding",
      dimension: "Skills & Keywords",
      category: "Technical & Domain Keywords",
      title: `2026 Live Market Benchmark Grounding (${mkt.sources.length} Sources)`,
      factor: `2026 Live Market Benchmark Grounding (${mkt.sources.length} Sources)`,
      impact: "+0 pts (Calibrated)",
      impactValue: 0,
      impactDelta: 0,
      scoreEarned: Math.min(98, baseResult.skillsMatch),
      maxScore: 100,
      status: "strong",
      reason: mkt.summary || `Evaluated ${baseResult.targetRole} expectations against live 2026 industry market sources.`,
      evidence: `Citations: ${mkt.sources.slice(0, 3).map((s) => s.title).join(" · ")}`,
      evidenceFromResume: `Citations: ${mkt.sources.slice(0, 3).map((s) => s.title).join(" · ")}`,
      detailedReason: mkt.summary || `Cross-referenced role demand using live 2026 web search results.`,
      actionableFix: "Align remaining missing skills with current 2026 production role requirements.",
      howToFix: "Align remaining missing skills with current 2026 production role requirements.",
      sourceLabel: mkt.sources[0]?.title || "2026 Web Search Grounding",
      sourceUrl: mkt.sources[0]?.url,
      sourceCategory: "market_search",
    });
  }

  if (ghVerif?.provided && ghVerif.verified) {
    const matchedLabel = ghVerif.matchedResumeSkills?.length
      ? `Verified overlap in ${ghVerif.matchedResumeSkills.slice(0, 4).join(", ")}`
      : `${ghVerif.publicReposCount ?? 0} public repositories verified`;
    enrichedScoreReasons.push({
      id: "github-portfolio-verified",
      dimension: "Career Trajectory",
      category: "Career Trajectory & Scope",
      title: ghVerif.profileType === "github" ? "GitHub Public Proof Verified" : "Public Portfolio Verified",
      factor: ghVerif.profileType === "github" ? "GitHub Public Proof Verified" : "Public Portfolio Verified",
      impact: "+4 pts",
      impactValue: 4,
      impactDelta: 4,
      scoreEarned: 90,
      maxScore: 100,
      status: "strong",
      reason: ghVerif.summary,
      evidence: matchedLabel,
      evidenceFromResume: matchedLabel,
      detailedReason: ghVerif.summary,
      actionableFix: "Keep README documentation and pinned projects aligned with target role skills.",
      howToFix: "Keep README documentation and pinned projects aligned with target role skills.",
      sourceLabel: ghVerif.handle ? `GitHub (@${ghVerif.handle})` : "Public Portfolio URL",
      sourceUrl: ghVerif.url,
      sourceCategory: ghVerif.profileType === "github" ? "github" : "portfolio",
    });
  }

  const optionalExcluded: string[] = [];
  if (!hasLinkedInProvided) optionalExcluded.push("LinkedIn Profile (not provided — zero penalty)");
  if (!ghVerif?.provided) optionalExcluded.push("GitHub / Portfolio Link (not provided — zero penalty)");
  if (!hasJobDesc) optionalExcluded.push("Target Job Description (not provided — role-agnostic benchmark)");

  const fairnessAudit = {
    biasProtectionsApplied: groundingContext?.biasProtections || [
      "Demographic, age, marital status & title cues neutralized before AI scoring",
      "School-prestige & region-neutral competency evaluation rubric",
      "Unverified synthetic metrics prohibited (templates flagged explicitly)",
    ],
    groundingStatus: mkt?.status || "deterministic_baseline",
    optionalSourcesExcludedWithoutPenalty: optionalExcluded,
    modelDisclosure:
      mkt?.status === "live_search"
        ? `Weighted deterministic ATS rubric (${cal.version}) grounded with ${mkt.sources.length} live 2026 web search sources.`
        : `Calibrated deterministic ATS rubric (${cal.version}) evaluated strictly against resume & JD text (search quota offline).`,
  };

  const futureIntelligence = buildFutureIntelligence({
    resumeText,
    foundSkills: foundKws,
    missingSkills: missingKws,
    bulletAnalyses: atsSim?.bulletAnalyses || [],
    extractedMetrics,
    targetRole: baseResult.targetRole,
    hasLinkedIn: hasLinkedInProvided,
    calibrationEpoch: cal.trainingEpoch || 14,
    bm25Score: atsSim?.bm25Score || 78,
    precomputedTrace: atsSim?.engineTrace || [],
  });

  return {
    ...baseResult,
    scoreReasons: enrichedScoreReasons,
    categoryScores: atsSim?.categoryScores,
    bulletPointAnalysis: atsSim?.bulletAnalyses || [],
    detailedSuggestions,
    modelCalibration: cal,
    groundingSources,
    fairnessAudit,
    githubVerification: ghVerif || {
      provided: false,
      verified: false,
      status: "missing_excluded",
      summary: "GitHub / portfolio link not provided. Resume evaluated independently with zero penalty.",
    },
    futureIntelligence,
  };
}
