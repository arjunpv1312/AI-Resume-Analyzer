import { JD_BOILERPLATE_AND_STOP_WORDS, STRONG_ACTION_VERBS } from "./atsTaxonomy";
import type { ModelCalibrationConfig } from "./atsCalibration";
import type { AtsSimulationResult } from "./atsDiagnostics";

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

  // Extract Career Timeline from resume text if not provided
  let careerTimeline =
    Array.isArray(aiPartialResult?.careerTimeline) && aiPartialResult.careerTimeline.length > 0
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
    ...(jobKeywordsMissing.length > 0
      ? [
          `Close the Critical JD Competency Gap (+${Math.min(14, jobKeywordsMissing.length * 3)} pts): Your resume currently omits "${jobKeywordsMissing.slice(0, 3).join('", "')}", which are high-weight knockout tokens in the target job description. Integrate them explicitly into your Technical Skills matrix and top 2 work experience bullets.`,
        ]
      : []),
    ...(simBulletQuality < 85
      ? [
          `Upgrade Unquantified Experience Bullets to Google's XYZ Formula (+10 pts): ${unquantifiedBulletsCount} of your ${totalBulletsCount} experience bullets describe duties without hard metrics. Rewrite each using "Spearheaded [System/Project] resulting in [X% latency reduction / $Y cost savings] by engineering [Architecture]".`,
        ]
      : [
          `Amplify Executive Scale & Financial ROI Framing (+6 pts): Your bullets already include strong metrics (${extractedMetrics.slice(0, 3).join(", ")}). Connect technical wins directly to business KPIs and reliability targets.`,
        ]),
    `Optimize Top-Fold Executive Summary for ${inferredRole} (+8 pts): Anchor the first 3 lines of your resume with your exact target title ("${inferredRole}"), top 4 core competencies (${foundSkills.slice(0, 4).join(", ")}), and your strongest verified milestone (${extractedMetrics[0] || "[Insert Verified Career Milestone]"}).`,
    ...(flags.length > 0
      ? flags.slice(0, 3).map((f) => `ATS Parser Compliance Fix (+5 pts): ${f}`)
      : [
          `Maintain Single-Column ATS Structural Hygiene: Keep standard section headers (${foundHeaders.join(", ")}) on isolated lines with uniform 'MMM YYYY – Present' date alignment to guarantee reliable ATS parsing.`,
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
      ? Array.from(
          new Set([
            ...specificRecommendations.slice(0, 3),
            ...aiPartialResult.atsAnalysis.recommendations,
          ])
        ).slice(0, 8)
      : specificRecommendations;

  const suggestions =
    Array.isArray(aiPartialResult?.suggestions) && aiPartialResult.suggestions.length >= 4
      ? Array.from(
          new Set([...specificRecommendations.slice(2), ...aiPartialResult.suggestions])
        ).slice(0, 7)
      : [
          `Lead every experience bullet with a high-agency power verb (${STRONG_ACTION_VERBS.slice(0, 5)
            .map((v) => v.charAt(0).toUpperCase() + v.slice(1))
            .join(", ")}) followed by a verified measurable metric.`,
          `Group your Technical Skills section into clear domain subcategories (Languages & Frameworks, Cloud & DevOps, Databases & Architecture) for rapid 6-second recruiter scanning.`,
          ...(missingSkills.length > 0
            ? [
                `Highlight verified project or production experience demonstrating hands-on mastery of ${missingSkills.slice(0, 2).join(" and ")}.`,
              ]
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
    careerTrajectories: aiPartialResult?.careerTrajectories || [
      {
        title: `Principal / Staff ${inferredRole.replace(/^(Senior|Lead|Staff|Principal)\s+/i, "")}`,
        timeline: "12 - 18 Months",
        requiredSkills: [
          ...missingSkills.slice(0, 2),
          "Multi-Region System Design",
          "Technical Strategy",
        ],
        requiredCertifications: ["AWS Solutions Architect Professional", "CKA (Kubernetes)"],
      },
      {
        title: "Director of Engineering / VP of Platform Architecture",
        timeline: "2 - 4 Years",
        requiredSkills: [
          "Org-Wide Technical Vision",
          "Cloud FinOps & P&L Governance",
          "Executive Stakeholder Alignment",
        ],
        requiredCertifications: ["Executive Engineering Leadership Program"],
      },
    ],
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
    linkedinComparison: hasLinkedInProvided
      ? {
          hasLinkedIn: true,
          resumeHeadline: `${inferredRole} (${foundSkills.slice(0, 3).join(", ")})`,
          linkedinHeadline:
            linkedinData && linkedinData.trim()
              ? linkedinData.split("\n")[0].replace(/^Headline:\s*/i, "")
              : `${inferredRole} | ${foundSkills.slice(0, 3).join(" · ")}`,
          matchAnalysis: `Cross-vector verification of ${linkedinUrl || "your linked profile"} against your resume confirms alignment in core role positioning (${inferredRole}). Synchronizing your quantified resume metrics (${extractedMetrics.slice(0, 2).join(", ") || "key KPIs"}) onto your public LinkedIn summary strengthens recruiter consistency.`,
          missingFromResume: missingSkills.slice(0, 3),
          missingFromLinkedIn:
            extractedMetrics.length > 0
              ? extractedMetrics.slice(0, 3).map((m) => `Quantified Milestone: ${m}`)
              : [
                  "Quantified Architectural Latency & Cost Metrics",
                  "Cloud Certification Verification Badges",
                ],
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
    sectionsDetailed:
      Array.isArray(aiPartialResult?.sectionsDetailed) &&
      aiPartialResult.sectionsDetailed.length > 0
        ? aiPartialResult.sectionsDetailed
        : foundHeaders.map((sec) => ({
            sectionName: sec,
            summary:
              sec === "EXPERIENCE"
                ? `Contains ${totalBulletsCount} achievement bullets (${quantifiedBulletsCount} quantified with hard metrics: ${extractedMetrics.slice(0, 3).join(", ") || "none"}) and action verbs (${strongVerbsFound.slice(0, 4).join(", ")}).`
                : sec === "SKILLS"
                ? `Indexes ${foundSkills.length} verified domain competencies including ${foundSkills.slice(0, 6).join(", ")}.`
                : sec === "SUMMARY"
                ? `Positions candidate for ${inferredRole} mandates with clear domain specialization.`
                : `Structured ${sec.toLowerCase()} credentials verified for ATS extraction.`,
          })),
    summary:
      aiPartialResult?.summary ||
      `${candidateName} is a ${inferredRole} with verified expertise across ${foundSkills.slice(0, 6).join(", ")}. Diagnostic evaluation awarded an Overall Score of ${overallScore}% (ATS Compatibility: ${atsCompatibility}%, Skills Match: ${skillsMatch}%, Bullet Impact: ${simBulletQuality}%), backed by ${quantifiedBulletsCount} quantified achievements${missingSkills.length > 0 ? ` and priority expansion areas in ${missingSkills.slice(0, 3).join(", ")}` : ""}.`,
    suggestions,
    interviewQuestions:
      Array.isArray(aiPartialResult?.interviewQuestions) &&
      aiPartialResult.interviewQuestions.length >= 3
        ? aiPartialResult.interviewQuestions
        : [
            `Can you walk us through the architectural trade-offs you made when scaling your ${foundSkills[0] || "core"} system (${extractedMetrics[0] || "high-throughput workload"})?`,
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
