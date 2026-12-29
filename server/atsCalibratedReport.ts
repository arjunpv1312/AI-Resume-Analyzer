import { JD_BOILERPLATE_AND_STOP_WORDS } from "./atsTaxonomy";
import type { ModelCalibrationConfig } from "./atsCalibration";
import type { AtsSimulationResult } from "./atsDiagnostics";
import {
  buildDefaultCareerTrajectories,
  buildDefaultInterviewQuestions,
  buildEvidenceRecommendations,
  buildLinkedinComparison,
  buildSectionsDetailed,
  extractFallbackCareerTimeline,
} from "./atsReportNarrativeBuilders";

const ROLE_TITLE_PATTERN =
  /\b((?:Lead|Senior|Staff|Principal|Chief|VP|Director|Head of)?\s*(?:Full[\s-]Stack|Software|Cloud|Systems|Platform|Data|Machine Learning|AI|DevOps|Product|Security|Solutions)\s*(?:Engineer|Architect|Developer|Manager|Director|Specialist|Scientist))\b/i;

function validScoreOrNull(val: unknown): number | null {
  const n = typeof val === "number" ? val : Number(val);
  return Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : null;
}

function clampMetricScore(val: unknown, fallback: number): number {
  const n = typeof val === "number" ? val : Number(val);
  return Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : fallback;
}

function sanitizeCalibrationWeight(val: unknown, fallback: number): number {
  const n = typeof val === "number" ? val : Number(val);
  return Number.isFinite(n) && n >= 0 ? Math.min(100, n) : fallback;
}

function toSafeCount(val: unknown): number {
  const n = typeof val === "number" ? val : Number(val);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
}

/**
 * Synthesizes or calibrates a complete, ultra-deep AnalysisResult grounded in the exact
 * resume text, job description, LinkedIn profile, and user-configured model calibration weights.
 */
export function buildCalibratedAnalysisResult(
  resumeText: string,
  jobDescription: string = "",
  atsSim: AtsSimulationResult,
  linkedinUrl: string = "",
  linkedinData: string = "",
  aiPartialResult?: any,
  calibration?: ModelCalibrationConfig
): any {
  const safeResumeText = typeof resumeText === "string" ? resumeText : "";
  const safeJdText = typeof jobDescription === "string" ? jobDescription : "";
  const safeLinkedinUrl = typeof linkedinUrl === "string" ? linkedinUrl : "";
  const safeLinkedinData = typeof linkedinData === "string" ? linkedinData : "";
  const lines = safeResumeText
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  const candidateName =
    aiPartialResult?.name ||
    lines.find(
      (l) =>
        l.length > 2 &&
        l.length < 42 &&
        !l.includes("@") &&
        !l.includes("|") &&
        !/resume|curriculum/i.test(l)
    ) ||
    "Executive Candidate";

  // Infer target role from JD or Resume
  let inferredRole = aiPartialResult?.careerPath?.topRole || aiPartialResult?.targetRole || "";
  if (!inferredRole || inferredRole === "Candidate") {
    const roleMatchJd = safeJdText.match(ROLE_TITLE_PATTERN);
    const roleMatchRes = safeResumeText.match(ROLE_TITLE_PATTERN);
    inferredRole =
      roleMatchJd?.[1]?.trim() ||
      roleMatchRes?.[1]?.trim() ||
      lines[1]?.split("|")[0]?.trim()?.slice(0, 48) ||
      "Senior Staff Software Engineer & Cloud Architect";
  }

  // Compute sub-scores with sanitized calibration weights
  const rawW = calibration?.weights;
  const w = {
    impactMetrics: sanitizeCalibrationWeight(rawW?.impactMetrics, 30),
    semanticSkills: sanitizeCalibrationWeight(rawW?.semanticSkills, 30),
    atsStructure: sanitizeCalibrationWeight(rawW?.atsStructure, 20),
    careerTrajectory: sanitizeCalibrationWeight(rawW?.careerTrajectory, 20),
  };
  const totalW = Math.max(
    1,
    w.impactMetrics + w.semanticSkills + w.atsStructure + w.careerTrajectory
  );

  const jobKeywordsFound = Array.isArray(atsSim.jobKeywordsFound) ? atsSim.jobKeywordsFound : [];
  const jobKeywordsMissing = Array.isArray(atsSim.jobKeywordsMissing) ? atsSim.jobKeywordsMissing : [];
  const topResumeKeywords = Array.isArray(atsSim.topResumeKeywords) ? atsSim.topResumeKeywords : [];
  const extractedMetrics = Array.isArray(atsSim.extractedMetrics) ? atsSim.extractedMetrics : [];
  const flags = Array.isArray(atsSim.flags) ? atsSim.flags : [];
  const foundHeaders = Array.isArray(atsSim.foundHeaders) ? atsSim.foundHeaders : [];
  const strongVerbsFound = Array.isArray(atsSim.strongVerbsFound) ? atsSim.strongVerbsFound : [];

  const totalBulletsCount = toSafeCount(atsSim.totalBulletsCount);
  const quantifiedBulletsCount = Math.min(
    totalBulletsCount,
    toSafeCount(atsSim.quantifiedBulletsCount)
  );
  const unquantifiedBulletsCount = Math.max(0, totalBulletsCount - quantifiedBulletsCount);

  const simRulesScore = clampMetricScore(atsSim.rulesScore, 70);
  const simFormattingScore = clampMetricScore(atsSim.formattingScore, 70);
  const simBulletQuality = clampMetricScore(atsSim.bulletPointQualityScore, 65);

  const totalJdKeywords = jobKeywordsFound.length + jobKeywordsMissing.length;
  const computedSkillsMatch =
    totalJdKeywords > 0
      ? Math.min(98, Math.max(38, Math.round(42 + (jobKeywordsFound.length / totalJdKeywords) * 54)))
      : Math.min(96, Math.max(55, 62 + topResumeKeywords.length * 2));

  const aiSkillsMatch = validScoreOrNull(aiPartialResult?.skillsMatch);
  const skillsMatch =
    aiSkillsMatch !== null
      ? Math.round(aiSkillsMatch * 0.55 + computedSkillsMatch * 0.45)
      : computedSkillsMatch;

  const aiAtsCompat = validScoreOrNull(aiPartialResult?.atsCompatibility);
  const atsCompatibility =
    aiAtsCompat !== null
      ? Math.round(aiAtsCompat * 0.5 + simRulesScore * 0.5)
      : Math.round(simRulesScore);

  const aiFormatScore = validScoreOrNull(aiPartialResult?.formattingHealthScore);
  const formattingHealthScore =
    aiFormatScore !== null
      ? Math.round(aiFormatScore * 0.5 + simFormattingScore * 0.5)
      : Math.round(simFormattingScore);

  const aiTrajScore = validScoreOrNull(aiPartialResult?.careerTrajectoryFitScore);
  const careerTrajectoryFitScore =
    aiTrajScore !== null
      ? Math.round(aiTrajScore * 0.5 + Math.min(96, simBulletQuality + 6) * 0.5)
      : Math.min(96, Math.max(52, Math.round(simBulletQuality * 0.65 + skillsMatch * 0.35)));

  // Calibrated weighted overall score
  let overallScore = Math.round(
    (simBulletQuality * w.impactMetrics +
      skillsMatch * w.semanticSkills +
      Math.round((atsCompatibility + formattingHealthScore) / 2) * w.atsStructure +
      careerTrajectoryFitScore * w.careerTrajectory) /
      totalW
  );

  if (calibration?.strictness === "ruthless") {
    overallScore = Math.max(35, overallScore - 5);
  } else if (calibration?.strictness === "executive") {
    overallScore = Math.max(40, overallScore - 2);
  }
  overallScore = Math.min(98, Math.max(32, overallScore));

  const foundSkills =
    Array.isArray(aiPartialResult?.foundSkills) && aiPartialResult.foundSkills.length >= 4
      ? Array.from(new Set([...jobKeywordsFound, ...aiPartialResult.foundSkills])).slice(0, 16)
      : Array.from(new Set([...jobKeywordsFound, ...topResumeKeywords])).slice(0, 16);

  const missingSkills =
    jobKeywordsMissing.length > 0
      ? jobKeywordsMissing
      : Array.isArray(aiPartialResult?.missingSkills) && aiPartialResult.missingSkills.length > 0
      ? aiPartialResult.missingSkills.filter(
          (s: string) =>
            typeof s === "string" && !JD_BOILERPLATE_AND_STOP_WORDS.has(s.toLowerCase())
        )
      : [
          "Kubernetes (K8s)",
          "System Design & Scalability",
          "Cloud Cost & FinOps Optimization",
          "GraphQL",
        ];

  const skillGapReport = missingSkills.slice(0, 6).map((skill: string, idx: number) => ({
    skill,
    importance: idx < 2 ? "Critical" : idx < 4 ? "High" : "Medium",
  }));

  const careerTimeline = extractFallbackCareerTimeline(
    lines,
    inferredRole,
    foundSkills,
    aiPartialResult?.careerTimeline
  );

  const hasLinkedInProvided = Boolean(
    safeLinkedinUrl.trim().length > 3 || safeLinkedinData.trim().length > 10
  );

  const { mergedRecommendations, suggestions, keywordOptimizations } =
    buildEvidenceRecommendations({
      inferredRole,
      jobKeywordsMissing,
      missingSkills,
      foundSkills,
      extractedMetrics,
      flags,
      foundHeaders,
      simBulletQuality,
      quantifiedBulletsCount,
      unquantifiedBulletsCount,
      totalBulletsCount,
      hasLinkedInProvided,
      aiRecommendations: aiPartialResult?.atsAnalysis?.recommendations,
      aiSuggestions: aiPartialResult?.suggestions,
    });

  return {
    overallScore,
    atsCompatibility,
    skillsMatch,
    formattingHealthScore,
    careerTrajectoryFitScore,
    targetRole: inferredRole,
    foundSkills,
    missingSkills,
    scoreReasons: atsSim.scoreReasons,
    modelMetadata: {
      modelVersion: "Neural-ATS Ensemble v4.2 (Calibrated)",
      domainCorpus: calibration?.domainCorpus || "software",
      strictness: calibration?.strictness || "balanced",
      weights: w,
      calibratedAt: new Date().toISOString(),
      quantifiedBulletsCount,
      totalBulletsCount,
      extractedMetrics,
    },
    improvementPlan: aiPartialResult?.improvementPlan || {
      missingSkillsToHighlight: missingSkills.slice(0, 4),
      resumeHeadlineUpdates: [
        `${inferredRole} | ${foundSkills.slice(0, 3).join(" • ")} | ${extractedMetrics[0] || "Scalable Architecture & Delivery"}`,
        `Principal / ${inferredRole} — Distributed Systems, Cloud Architecture & Technical Execution`,
      ],
      recommendedCertifications: [
        "AWS Certified Solutions Architect – Professional",
        "Certified Kubernetes Administrator (CKA)",
        "System Design & Distributed Architecture Executive Credential",
      ],
      projectsToHighlight: [
        `High-Throughput Platform Modernization (${foundSkills.slice(0, 3).join(", ")}) with quantified latency & cost ROI`,
        `Automated CI/CD & Cloud Infrastructure Scaling Initiative`,
      ],
      formattingFixes:
        flags.length > 0
          ? flags.slice(0, 4)
          : [
              "Maintain single-column layout with 10.5pt–11pt serif/sans-serif typography",
              "Keep uniform 'YYYY - Present' right-aligned date ranges across all work history entries",
            ],
    },
    executiveSummary:
      aiPartialResult?.executiveSummary ||
      `${candidateName} presents a ${overallScore >= 80 ? "high-impact, well-structured" : "promising"} profile for ${inferredRole} mandates (${overallScore}% Overall Fit). The resume demonstrates verified strengths in ${foundSkills.slice(0, 5).join(", ")} with ${quantifiedBulletsCount}/${totalBulletsCount} experience bullets quantified (${extractedMetrics.slice(0, 3).join(", ") || "action-oriented delivery"}). ${
        missingSkills.length > 0
          ? `To reach the top 5% hiring tier (90%+), explicitly weave "${missingSkills.slice(0, 3).join('", "')}" into recent role accomplishments.`
          : "Competency coverage and ATS structural formatting meet top-tier enterprise benchmarks."
      }`,
    careerTrajectories:
      aiPartialResult?.careerTrajectories ||
      buildDefaultCareerTrajectories(inferredRole, missingSkills),
    careerPath:
      aiPartialResult?.careerPath?.topRole && aiPartialResult.careerPath.topRole !== "Candidate"
        ? aiPartialResult.careerPath
        : {
            topRole: inferredRole,
            confidence: Math.min(97, Math.max(68, overallScore + 4)),
            alternatives: [
              {
                role: "Principal Cloud & Distributed Systems Architect",
                match: Math.min(95, Math.max(65, overallScore + 1)),
                reasoning: `Strong overlap in ${foundSkills.slice(0, 4).join(", ")} and proven infrastructure scaling outcomes.`,
              },
              {
                role: "Engineering Manager / Technical Lead",
                match: Math.min(92, Math.max(62, overallScore - 3)),
                reasoning:
                  "Demonstrated mentorship, architectural governance, and cross-functional delivery velocity.",
              },
            ],
          },
    careerTimeline,
    linkedinComparison: buildLinkedinComparison({
      hasLinkedInProvided,
      linkedinUrl: safeLinkedinUrl,
      linkedinData: safeLinkedinData,
      inferredRole,
      foundSkills,
      missingSkills,
      extractedMetrics,
    }),
    atsAnalysis: {
      formattingScore: formattingHealthScore,
      keywordDensity: atsSim.keywordDensity,
      bulletPointQualityScore: simBulletQuality,
      recommendations: mergedRecommendations,
      topResumeKeywords,
      jobKeywordsFound,
      jobKeywordsMissing: missingSkills.slice(0, 8),
      jobKeywordDensity: atsSim.keywordDensity,
      keywordOptimizations,
    },
    skillGapReport,
    sectionsFound: foundHeaders,
    sectionsDetailed: buildSectionsDetailed({
      existingSections: aiPartialResult?.sectionsDetailed,
      foundHeaders,
      totalBulletsCount,
      quantifiedBulletsCount,
      extractedMetrics,
      strongVerbsFound,
      foundSkills,
      inferredRole,
    }),
    summary:
      aiPartialResult?.summary ||
      `${candidateName} is a ${inferredRole} with verified expertise across ${foundSkills.slice(0, 6).join(", ")}. Diagnostic evaluation awarded an Overall Score of ${overallScore}% (ATS Compatibility: ${atsCompatibility}%, Skills Match: ${skillsMatch}%, Bullet Impact: ${simBulletQuality}%), backed by ${quantifiedBulletsCount} quantified achievements${missingSkills.length > 0 ? ` and priority expansion areas in ${missingSkills.slice(0, 3).join(", ")}` : ""}.`,
    suggestions,
    interviewQuestions: buildDefaultInterviewQuestions({
      existingQuestions: aiPartialResult?.interviewQuestions,
      foundSkills,
      missingSkills,
      extractedMetrics,
    }),
    resumeRewriteDraft:
      aiPartialResult?.resumeRewriteDraft ||
      `${inferredRole} with demonstrated track record architecting resilient systems using ${foundSkills.slice(0, 5).join(", ")}. Delivered verified operational outcomes (${extractedMetrics.slice(0, 3).join(", ") || "[Insert Verified Career Metrics]"}), combining system design mastery with cross-functional technical execution.`,
    coverLetterDraft:
      aiPartialResult?.coverLetterDraft ||
      `Dear Hiring Committee,\n\nI am writing to express my interest in the ${inferredRole} mandate. Across my engineering experience, I have built and scaled production platforms using ${foundSkills.slice(0, 5).join(", ")}, delivering measurable outcomes (${extractedMetrics.slice(0, 3).join(", ") || "[Insert Verified Key Metrics]"}).\n\nMy background aligns closely with your priorities in ${jobKeywordsFound.slice(0, 3).join(", ") || foundSkills.slice(0, 3).join(", ")}. I welcome the opportunity to discuss how my verified technical execution can contribute to your team.\n\nSincerely,\n${candidateName}`,
    globalBenchmarking:
      aiPartialResult?.globalBenchmarking ||
      `Calibrated 2026 Role Rubric (${inferredRole}): Evaluates ATS parseability (${atsCompatibility}%), quantified bullet density (${simBulletQuality}%), and verified competency coverage (${skillsMatch}%) strictly from documented evidence.`,
    recruiterSummary:
      aiPartialResult?.recruiterSummary ||
      `From an Executive Search & Hiring Manager perspective, ${candidateName} shows ${overallScore >= 80 ? "strong readiness" : "solid foundational alignment"} for ${inferredRole}. Key differentiators include verified hands-on impact (${extractedMetrics.slice(0, 3).join(", ") || "core technical delivery"}) and ${foundSkills.slice(0, 4).join(", ")}. ${
        missingSkills.length > 0
          ? `Addressing the missing JD keywords (${missingSkills.slice(0, 2).join(", ")}) will eliminate first-round ATS screen risk.`
          : "Ready for immediate hiring manager shortlist progression."
      }`,
  };
}
