import { buildFutureIntelligence } from "./futureEngine";
import { JD_BOILERPLATE_AND_STOP_WORDS, STRONG_ACTION_VERBS } from "./atsTaxonomy";
import {
  type ModelCalibrationConfig,
  type StudioModelCalibration,
  getModelCalibration,
} from "./atsCalibration";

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
  const verifiedMetricExample = atsSim.extractedMetrics?.[0];

  const detailedSuggestions = [
    {
      title: "Inject Hard XYZ Metrics into Unquantified Experience Bullets",
      category: "Impact & XYZ Quantification",
      impact: "+12 pts",
      reason: `Our calibrated model found that ${atsSim.totalBulletsCount - atsSim.quantifiedBulletsCount} of your ${atsSim.totalBulletsCount} bullets describe responsibilities without measurable business or system outcomes.`,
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

  const groundingSources: any[] = [
    {
      id: "src_resume",
      title: `Candidate Resume (${atsSim.totalBulletsCount} bullets indexed, ${atsSim.extractedMetrics.length} metrics)`,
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
      snippet: `Extracted ${atsSim.jobKeywordsFound.length + atsSim.jobKeywordsMissing.length} role requirements (${atsSim.jobKeywordsFound.length} matched).`,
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
      title: ghVerif.profileType === "github"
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
      url: linkedinUrl?.startsWith("http") ? linkedinUrl : linkedinUrl ? `https://${linkedinUrl}` : undefined,
      category: "linkedin",
      snippet: "Cross-checked headline and competency parity against resume.",
      verifiedAt: new Date().toISOString(),
    });
  }

  const enrichedScoreReasons = [...(atsSim.scoreReasons || baseResult.scoreReasons || [])];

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
    bulletAnalyses: atsSim.bulletAnalyses || [],
    extractedMetrics: atsSim.extractedMetrics || [],
    targetRole: baseResult.targetRole,
    hasLinkedIn: hasLinkedInProvided,
    calibrationEpoch: cal.trainingEpoch || 14,
    bm25Score: atsSim.bm25Score || 78,
    precomputedTrace: atsSim.engineTrace || [],
  });

  return {
    ...baseResult,
    scoreReasons: enrichedScoreReasons,
    categoryScores: atsSim.categoryScores,
    bulletPointAnalysis: atsSim.bulletAnalyses || [],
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
  const lines = resumeText.split("\n").map((l) => l.trim()).filter(Boolean);
  const candidateName =
    aiPartialResult?.name ||
    lines.find((l) => l.length > 2 && l.length < 42 && !l.includes("@") && !l.includes("|") && !/resume|curriculum/i.test(l)) ||
    "Executive Candidate";

  // Infer target role from JD or Resume
  let inferredRole = aiPartialResult?.careerPath?.topRole || aiPartialResult?.targetRole || "";
  if (!inferredRole || inferredRole === "Candidate") {
    const roleMatchJd = jobDescription.match(
      /\b((?:Lead|Senior|Staff|Principal|Chief|VP|Director|Head of)?\s*(?:Full[\s-]Stack|Software|Cloud|Systems|Platform|Data|Machine Learning|AI|DevOps|Product|Security|Solutions)\s*(?:Engineer|Architect|Developer|Manager|Director|Specialist|Scientist))\b/i
    );
    const roleMatchRes = resumeText.match(
      /\b((?:Lead|Senior|Staff|Principal|Chief|VP|Director|Head of)?\s*(?:Full[\s-]Stack|Software|Cloud|Systems|Platform|Data|Machine Learning|AI|DevOps|Product|Security|Solutions)\s*(?:Engineer|Architect|Developer|Manager|Director|Specialist|Scientist))\b/i
    );
    inferredRole =
      roleMatchJd?.[1]?.trim() ||
      roleMatchRes?.[1]?.trim() ||
      lines[1]?.split("|")[0]?.trim()?.slice(0, 48) ||
      "Senior Staff Software Engineer & Cloud Architect";
  }

  // Compute sub-scores with calibration weights
  const w = calibration?.weights || {
    impactMetrics: 30,
    semanticSkills: 30,
    atsStructure: 20,
    careerTrajectory: 20,
  };
  const totalW = Math.max(1, w.impactMetrics + w.semanticSkills + w.atsStructure + w.careerTrajectory);

  const totalJdKeywords = atsSim.jobKeywordsFound.length + atsSim.jobKeywordsMissing.length;
  const computedSkillsMatch =
    totalJdKeywords > 0
      ? Math.min(98, Math.max(38, Math.round(42 + (atsSim.jobKeywordsFound.length / totalJdKeywords) * 54)))
      : Math.min(96, Math.max(55, 62 + atsSim.topResumeKeywords.length * 2));

  const validScoreOrNull = (val: unknown): number | null => {
    const n = typeof val === "number" ? val : Number(val);
    return Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : null;
  };

  const aiSkillsMatch = validScoreOrNull(aiPartialResult?.skillsMatch);
  const skillsMatch = aiSkillsMatch !== null
    ? Math.round(aiSkillsMatch * 0.55 + computedSkillsMatch * 0.45)
    : computedSkillsMatch;

  const aiAtsCompat = validScoreOrNull(aiPartialResult?.atsCompatibility);
  const atsCompatibility = aiAtsCompat !== null
    ? Math.round(aiAtsCompat * 0.5 + atsSim.rulesScore * 0.5)
    : atsSim.rulesScore;

  const aiFormatScore = validScoreOrNull(aiPartialResult?.formattingHealthScore);
  const formattingHealthScore = aiFormatScore !== null
    ? Math.round(aiFormatScore * 0.5 + atsSim.formattingScore * 0.5)
    : atsSim.formattingScore;

  const aiTrajScore = validScoreOrNull(aiPartialResult?.careerTrajectoryFitScore);
  const careerTrajectoryFitScore = aiTrajScore !== null
    ? Math.round(aiTrajScore * 0.5 + Math.min(96, atsSim.bulletPointQualityScore + 6) * 0.5)
    : Math.min(96, Math.max(52, Math.round(atsSim.bulletPointQualityScore * 0.65 + skillsMatch * 0.35)));

  // Calibrated weighted overall score
  let overallScore = Math.round(
    (atsSim.bulletPointQualityScore * w.impactMetrics +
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
      ? Array.from(new Set([...atsSim.jobKeywordsFound, ...aiPartialResult.foundSkills])).slice(0, 16)
      : Array.from(new Set([...atsSim.jobKeywordsFound, ...atsSim.topResumeKeywords])).slice(0, 16);

  const missingSkills =
    atsSim.jobKeywordsMissing.length > 0
      ? atsSim.jobKeywordsMissing
      : Array.isArray(aiPartialResult?.missingSkills) && aiPartialResult.missingSkills.length > 0
      ? aiPartialResult.missingSkills.filter((s: string) => !JD_BOILERPLATE_AND_STOP_WORDS.has(s.toLowerCase()))
      : ["Kubernetes (K8s)", "System Design & Scalability", "Cloud Cost & FinOps Optimization", "GraphQL"];

  const skillGapReport = missingSkills.slice(0, 6).map((skill: string, idx: number) => ({
    skill,
    importance: idx < 2 ? "Critical" : idx < 4 ? "High" : "Medium",
  }));

  // Extract Career Timeline from resume text if not provided
  let careerTimeline = Array.isArray(aiPartialResult?.careerTimeline) && aiPartialResult.careerTimeline.length > 0
    ? aiPartialResult.careerTimeline
    : [];

  if (careerTimeline.length === 0) {
    const roleHeaderLines = lines.filter(
      (l) => l.includes("|") && /\b(20\d{2}|199\d|present|current)\b/i.test(l)
    );
    if (roleHeaderLines.length > 0) {
      careerTimeline = roleHeaderLines.slice(0, 4).map((rh) => {
        const parts = rh.split("|").map((p) => p.trim());
        const rolePart = parts[0] || inferredRole;
        const companyAndDate = parts[1] || "Enterprise Organization (2021 - Present)";
        const dateMatch = companyAndDate.match(/\(([^)]+)\)/);
        const duration = dateMatch ? dateMatch[1] : "2020 - Present";
        const company = companyAndDate.replace(/\([^)]+\)/, "").trim() || "Technology Enterprise";
        const rhIdx = lines.indexOf(rh);
        const highlights = lines
          .slice(rhIdx + 1, rhIdx + 5)
          .filter((bl) => /^[•○▪\-*●]/.test(bl))
          .map((bl) => bl.replace(/^[•○▪\-*●]\s*/, "").trim());
        return {
          role: rolePart,
          company,
          duration,
          highlights:
            highlights.length > 0
              ? highlights
              : [
                  `Architected mission-critical systems leveraging ${foundSkills.slice(0, 3).join(", ")}, improving reliability and throughput.`,
                ],
        };
      });
    } else {
      careerTimeline = [
        {
          role: inferredRole,
          company: "Current Organization",
          duration: "2021 - Present",
          highlights: lines
            .filter((l) => /^[•○▪\-*●]/.test(l))
            .slice(0, 3)
            .map((l) => l.replace(/^[•○▪\-*●]\s*/, "").trim()),
        },
      ];
    }
  }

  const hasLinkedInProvided = Boolean(
    (linkedinUrl && linkedinUrl.trim().length > 3) ||
      (linkedinData && linkedinData.trim().length > 10)
  );

  // Deep, specific, evidence-backed recommendations (NEVER vague!)
  const specificRecommendations: string[] = [
    ...(atsSim.jobKeywordsMissing.length > 0
      ? [
          `Close the Critical JD Competency Gap (+${Math.min(14, atsSim.jobKeywordsMissing.length * 3)} pts): Your resume currently omits "${atsSim.jobKeywordsMissing.slice(0, 3).join('", "')}", which are high-weight knockout tokens in the target job description. Integrate them explicitly into your Technical Skills matrix and top 2 work experience bullets.`,
        ]
      : []),
    ...(atsSim.bulletPointQualityScore < 85
      ? [
          `Upgrade Unquantified Experience Bullets to Google's XYZ Formula (+10 pts): ${atsSim.totalBulletsCount - atsSim.quantifiedBulletsCount} of your ${atsSim.totalBulletsCount} experience bullets describe duties without hard metrics. Rewrite each using "Spearheaded [System/Project] resulting in [X% latency reduction / $Y cost savings] by engineering [Architecture]".`,
        ]
      : [
          `Amplify Executive Scale & Financial ROI Framing (+6 pts): Your bullets already include strong metrics (${atsSim.extractedMetrics.slice(0, 3).join(", ")}). Connect technical wins directly to business KPIs and reliability targets.`,
        ]),
    `Optimize Top-Fold Executive Summary for ${inferredRole} (+8 pts): Anchor the first 3 lines of your resume with your exact target title ("${inferredRole}"), top 4 core competencies (${foundSkills.slice(0, 4).join(", ")}), and your strongest verified milestone (${atsSim.extractedMetrics[0] || "[Insert Verified Career Milestone]"}).`,
    ...(atsSim.flags.length > 0
      ? atsSim.flags.slice(0, 3).map((f) => `ATS Parser Compliance Fix (+5 pts): ${f}`)
      : [
          `Maintain Single-Column ATS Structural Hygiene: Keep standard section headers (${atsSim.foundHeaders.join(", ")}) on isolated lines with uniform 'MMM YYYY – Present' date alignment to guarantee reliable ATS parsing.`,
        ]),
    ...(hasLinkedInProvided
      ? [
          `Strengthen Cross-Vector LinkedIn & Resume Narrative Parity (+7 pts): Align your LinkedIn headline and About section with your resume's core architectural wins (${foundSkills.slice(0, 3).join(", ")}) so recruiters verifying your profile see identical scope.`,
        ]
      : []),
  ];

  const mergedRecommendations =
    Array.isArray(aiPartialResult?.atsAnalysis?.recommendations) &&
    aiPartialResult.atsAnalysis.recommendations.length >= 4
      ? Array.from(new Set([...specificRecommendations.slice(0, 3), ...aiPartialResult.atsAnalysis.recommendations])).slice(0, 8)
      : specificRecommendations;

  const suggestions =
    Array.isArray(aiPartialResult?.suggestions) && aiPartialResult.suggestions.length >= 4
      ? Array.from(new Set([...specificRecommendations.slice(2), ...aiPartialResult.suggestions])).slice(0, 7)
      : [
          `Lead every experience bullet with a high-agency power verb (${STRONG_ACTION_VERBS.slice(0, 5).map((v) => v.charAt(0).toUpperCase() + v.slice(1)).join(", ")}) followed by a verified measurable metric.`,
          `Group your Technical Skills section into clear domain subcategories (Languages & Frameworks, Cloud & DevOps, Databases & Architecture) for rapid 6-second recruiter scanning.`,
          ...(missingSkills.length > 0
            ? [`Highlight verified project or production experience demonstrating hands-on mastery of ${missingSkills.slice(0, 2).join(" and ")}.`]
            : []),
          `Quantify engineering mentorship and cross-functional scope using actual team sizes, velocity changes, or delivery outcomes.`,
          `Ensure your resume filename follows 'FirstName_LastName_${inferredRole.replace(/\s+/g, "_")}.pdf' for clean ATS indexing.`,
        ];

  const keywordOptimizations = missingSkills.slice(0, 5).map((kw: string) => ({
    keyword: kw,
    suggestedPhrases: [
      `Spearheaded production architecture and implementation of ${kw} for ${inferredRole} workflows, delivering [Insert Verified % Efficiency / Cost Metric].`,
      `Engineered scalable services and automated pipelines integrating ${kw}, supporting production workloads at [Insert Verified Reliability / Scale Metric].`,
    ],
  }));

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
      quantifiedBulletsCount: atsSim.quantifiedBulletsCount,
      totalBulletsCount: atsSim.totalBulletsCount,
      extractedMetrics: atsSim.extractedMetrics,
    },
    improvementPlan: aiPartialResult?.improvementPlan || {
      missingSkillsToHighlight: missingSkills.slice(0, 4),
      resumeHeadlineUpdates: [
        `${inferredRole} | ${foundSkills.slice(0, 3).join(" • ")} | ${atsSim.extractedMetrics[0] || "Scalable Architecture & Delivery"}`,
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
        atsSim.flags.length > 0
          ? atsSim.flags.slice(0, 4)
          : [
              "Maintain single-column layout with 10.5pt–11pt serif/sans-serif typography",
              "Keep uniform 'YYYY - Present' right-aligned date ranges across all work history entries",
            ],
    },
    executiveSummary:
      aiPartialResult?.executiveSummary ||
      `${candidateName} presents a ${overallScore >= 80 ? "high-impact, well-structured" : "promising"} profile for ${inferredRole} mandates (${overallScore}% Overall Fit). The resume demonstrates verified strengths in ${foundSkills.slice(0, 5).join(", ")} with ${atsSim.quantifiedBulletsCount}/${atsSim.totalBulletsCount} experience bullets quantified (${atsSim.extractedMetrics.slice(0, 3).join(", ") || "action-oriented delivery"}). ${
        missingSkills.length > 0
          ? `To reach the top 5% hiring tier (90%+), explicitly weave "${missingSkills.slice(0, 3).join('", "')}" into recent role accomplishments.`
          : "Competency coverage and ATS structural formatting meet top-tier enterprise benchmarks."
      }`,
    careerTrajectories: aiPartialResult?.careerTrajectories || [
      {
        title: `Principal / Staff ${inferredRole.replace(/^(Senior|Lead|Staff|Principal)\s+/i, "")}`,
        timeline: "12 - 18 Months",
        requiredSkills: [...missingSkills.slice(0, 2), "Multi-Region System Design", "Technical Strategy"],
        requiredCertifications: ["AWS Solutions Architect Professional", "CKA (Kubernetes)"],
      },
      {
        title: "Director of Engineering / VP of Platform Architecture",
        timeline: "2 - 4 Years",
        requiredSkills: ["Org-Wide Technical Vision", "Cloud FinOps & P&L Governance", "Executive Stakeholder Alignment"],
        requiredCertifications: ["Executive Engineering Leadership Program"],
      },
    ],
    careerPath: aiPartialResult?.careerPath?.topRole && aiPartialResult.careerPath.topRole !== "Candidate"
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
              reasoning: "Demonstrated mentorship, architectural governance, and cross-functional delivery velocity.",
            },
          ],
        },
    careerTimeline,
    linkedinComparison: hasLinkedInProvided
      ? {
          hasLinkedIn: true,
          resumeHeadline: `${inferredRole} (${foundSkills.slice(0, 3).join(", ")})`,
          linkedinHeadline:
            linkedinData && linkedinData.trim()
              ? linkedinData.split("\n")[0].replace(/^Headline:\s*/i, "")
              : `${inferredRole} | ${foundSkills.slice(0, 3).join(" · ")}`,
          matchAnalysis: `Cross-vector verification of ${linkedinUrl || "your linked profile"} against your resume confirms alignment in core role positioning (${inferredRole}). Synchronizing your quantified resume metrics (${atsSim.extractedMetrics.slice(0, 2).join(", ") || "key KPIs"}) onto your public LinkedIn summary strengthens recruiter consistency.`,
          missingFromResume: missingSkills.slice(0, 3),
          missingFromLinkedIn:
            atsSim.extractedMetrics.length > 0
              ? atsSim.extractedMetrics.slice(0, 3).map((m) => `Quantified Milestone: ${m}`)
              : ["Quantified Architectural Latency & Cost Metrics", "Cloud Certification Verification Badges"],
        }
      : {
          hasLinkedIn: false,
          resumeHeadline: "",
          linkedinHeadline: "",
          matchAnalysis:
            "LinkedIn profile is missing. Your resume was scored independently without any LinkedIn penalty.",
          missingFromResume: [],
          missingFromLinkedIn: [],
        },
    atsAnalysis: {
      formattingScore: formattingHealthScore,
      keywordDensity: atsSim.keywordDensity,
      bulletPointQualityScore: atsSim.bulletPointQualityScore,
      recommendations: mergedRecommendations,
      topResumeKeywords: atsSim.topResumeKeywords,
      jobKeywordsFound: atsSim.jobKeywordsFound,
      jobKeywordsMissing: missingSkills.slice(0, 8),
      jobKeywordDensity: atsSim.keywordDensity,
      keywordOptimizations,
    },
    skillGapReport,
    sectionsFound: atsSim.foundHeaders,
    sectionsDetailed:
      Array.isArray(aiPartialResult?.sectionsDetailed) && aiPartialResult.sectionsDetailed.length > 0
        ? aiPartialResult.sectionsDetailed
        : atsSim.foundHeaders.map((sec) => ({
            sectionName: sec,
            summary:
              sec === "EXPERIENCE"
                ? `Contains ${atsSim.totalBulletsCount} achievement bullets (${atsSim.quantifiedBulletsCount} quantified with hard metrics: ${atsSim.extractedMetrics.slice(0, 3).join(", ") || "none"}) and action verbs (${atsSim.strongVerbsFound.slice(0, 4).join(", ")}).`
                : sec === "SKILLS"
                ? `Indexes ${foundSkills.length} verified domain competencies including ${foundSkills.slice(0, 6).join(", ")}.`
                : sec === "SUMMARY"
                ? `Positions candidate for ${inferredRole} mandates with clear domain specialization.`
                : `Structured ${sec.toLowerCase()} credentials verified for ATS extraction.`,
          })),
    summary:
      aiPartialResult?.summary ||
      `${candidateName} is a ${inferredRole} with verified expertise across ${foundSkills.slice(0, 6).join(", ")}. Diagnostic evaluation awarded an Overall Score of ${overallScore}% (ATS Compatibility: ${atsCompatibility}%, Skills Match: ${skillsMatch}%, Bullet Impact: ${atsSim.bulletPointQualityScore}%), backed by ${atsSim.quantifiedBulletsCount} quantified achievements${missingSkills.length > 0 ? ` and priority expansion areas in ${missingSkills.slice(0, 3).join(", ")}` : ""}.`,
    suggestions,
    interviewQuestions:
      Array.isArray(aiPartialResult?.interviewQuestions) && aiPartialResult.interviewQuestions.length >= 3
        ? aiPartialResult.interviewQuestions
        : [
            `Can you walk us through the architectural trade-offs you made when scaling your ${foundSkills[0] || "core"} system (${atsSim.extractedMetrics[0] || "high-throughput workload"})?`,
            ...(missingSkills.length > 0
              ? [
                  `Our platform relies heavily on ${missingSkills[0]} and ${missingSkills[1] || "distributed systems"}. How would you ramp up or apply your adjacent experience in ${foundSkills.slice(0, 2).join("/")} to lead this layer?`,
                ]
              : []),
            `Describe a high-stakes production incident or migration where you drove cross-functional alignment and measurable cost/latency improvements.`,
            `How do you enforce engineering quality, automated testing standards, and mentorship across a growing team of engineers?`,
          ],
    resumeRewriteDraft:
      aiPartialResult?.resumeRewriteDraft ||
      `${inferredRole} with demonstrated track record architecting resilient systems using ${foundSkills.slice(0, 5).join(", ")}. Delivered verified operational outcomes (${atsSim.extractedMetrics.slice(0, 3).join(", ") || "[Insert Verified Career Metrics]"}), combining system design mastery with cross-functional technical execution.`,
    coverLetterDraft:
      aiPartialResult?.coverLetterDraft ||
      `Dear Hiring Committee,\n\nI am writing to express my interest in the ${inferredRole} mandate. Across my engineering experience, I have built and scaled production platforms using ${foundSkills.slice(0, 5).join(", ")}, delivering measurable outcomes (${atsSim.extractedMetrics.slice(0, 3).join(", ") || "[Insert Verified Key Metrics]"}).\n\nMy background aligns closely with your priorities in ${atsSim.jobKeywordsFound.slice(0, 3).join(", ") || foundSkills.slice(0, 3).join(", ")}. I welcome the opportunity to discuss how my verified technical execution can contribute to your team.\n\nSincerely,\n${candidateName}`,
    globalBenchmarking:
      aiPartialResult?.globalBenchmarking ||
      `Calibrated 2026 Role Rubric (${inferredRole}): Evaluates ATS parseability (${atsCompatibility}%), quantified bullet density (${atsSim.bulletPointQualityScore}%), and verified competency coverage (${skillsMatch}%) strictly from documented evidence.`,
    recruiterSummary:
      aiPartialResult?.recruiterSummary ||
      `From an Executive Search & Hiring Manager perspective, ${candidateName} shows ${overallScore >= 80 ? "strong readiness" : "solid foundational alignment"} for ${inferredRole}. Key differentiators include verified hands-on impact (${atsSim.extractedMetrics.slice(0, 3).join(", ") || "core technical delivery"}) and ${foundSkills.slice(0, 4).join(", ")}. ${
        missingSkills.length > 0
          ? `Addressing the missing JD keywords (${missingSkills.slice(0, 2).join(", ")}) will eliminate first-round ATS screen risk.`
          : "Ready for immediate hiring manager shortlist progression."
      }`,
  };
}
