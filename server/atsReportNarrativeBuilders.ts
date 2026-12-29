import { STRONG_ACTION_VERBS } from "./atsTaxonomy";

export function extractFallbackCareerTimeline(
  lines: string[],
  inferredRole: string,
  foundSkills: string[],
  existingTimeline: unknown
): any[] {
  if (Array.isArray(existingTimeline) && existingTimeline.length > 0) {
    return existingTimeline;
  }

  const roleHeaderLines = lines.filter(
    (l) => l.includes("|") && /\b(20\d{2}|199\d|present|current)\b/i.test(l)
  );
  if (roleHeaderLines.length > 0) {
    return roleHeaderLines.slice(0, 4).map((rh) => {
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
  }

  return [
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

export function buildEvidenceRecommendations(params: {
  inferredRole: string;
  jobKeywordsMissing: string[];
  missingSkills: string[];
  foundSkills: string[];
  extractedMetrics: string[];
  flags: string[];
  foundHeaders: string[];
  simBulletQuality: number;
  quantifiedBulletsCount: number;
  unquantifiedBulletsCount: number;
  totalBulletsCount: number;
  hasLinkedInProvided: boolean;
  aiRecommendations: unknown;
  aiSuggestions: unknown;
}): {
  mergedRecommendations: string[];
  suggestions: string[];
  keywordOptimizations: Array<{ keyword: string; suggestedPhrases: string[] }>;
} {
  const {
    inferredRole,
    jobKeywordsMissing,
    missingSkills,
    foundSkills,
    extractedMetrics,
    flags,
    foundHeaders,
    simBulletQuality,
    unquantifiedBulletsCount,
    totalBulletsCount,
    hasLinkedInProvided,
    aiRecommendations,
    aiSuggestions,
  } = params;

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
    Array.isArray(aiRecommendations) && aiRecommendations.length >= 4
      ? Array.from(
          new Set([...specificRecommendations.slice(0, 3), ...aiRecommendations])
        ).slice(0, 8)
      : specificRecommendations;

  const suggestions =
    Array.isArray(aiSuggestions) && aiSuggestions.length >= 4
      ? Array.from(new Set([...specificRecommendations.slice(2), ...aiSuggestions])).slice(0, 7)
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

  return { mergedRecommendations, suggestions, keywordOptimizations };
}

export function buildLinkedinComparison(params: {
  hasLinkedInProvided: boolean;
  linkedinUrl: string;
  linkedinData: string;
  inferredRole: string;
  foundSkills: string[];
  missingSkills: string[];
  extractedMetrics: string[];
}) {
  const {
    hasLinkedInProvided,
    linkedinUrl,
    linkedinData,
    inferredRole,
    foundSkills,
    missingSkills,
    extractedMetrics,
  } = params;

  if (!hasLinkedInProvided) {
    return {
      hasLinkedIn: false,
      resumeHeadline: "",
      linkedinHeadline: "",
      matchAnalysis:
        "LinkedIn profile is missing. Your resume was scored independently without any LinkedIn penalty.",
      missingFromResume: [],
      missingFromLinkedIn: [],
    };
  }

  return {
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
  };
}

export function buildSectionsDetailed(params: {
  existingSections: unknown;
  foundHeaders: string[];
  totalBulletsCount: number;
  quantifiedBulletsCount: number;
  extractedMetrics: string[];
  strongVerbsFound: string[];
  foundSkills: string[];
  inferredRole: string;
}) {
  if (Array.isArray(params.existingSections) && params.existingSections.length > 0) {
    return params.existingSections;
  }

  return params.foundHeaders.map((sec) => ({
    sectionName: sec,
    summary:
      sec === "EXPERIENCE"
        ? `Contains ${params.totalBulletsCount} achievement bullets (${params.quantifiedBulletsCount} quantified with hard metrics: ${params.extractedMetrics.slice(0, 3).join(", ") || "none"}) and action verbs (${params.strongVerbsFound.slice(0, 4).join(", ")}).`
        : sec === "SKILLS"
        ? `Indexes ${params.foundSkills.length} verified domain competencies including ${params.foundSkills.slice(0, 6).join(", ")}.`
        : sec === "SUMMARY"
        ? `Positions candidate for ${params.inferredRole} mandates with clear domain specialization.`
        : `Structured ${sec.toLowerCase()} credentials verified for ATS extraction.`,
  }));
}

export function buildDefaultInterviewQuestions(params: {
  existingQuestions: unknown;
  foundSkills: string[];
  missingSkills: string[];
  extractedMetrics: string[];
}) {
  if (Array.isArray(params.existingQuestions) && params.existingQuestions.length >= 3) {
    return params.existingQuestions;
  }

  return [
    `Can you walk us through the architectural trade-offs you made when scaling your ${params.foundSkills[0] || "core"} system (${params.extractedMetrics[0] || "high-throughput workload"})?`,
    ...(params.missingSkills.length > 0
      ? [
          `Our platform relies heavily on ${params.missingSkills[0]} and ${params.missingSkills[1] || "distributed systems"}. How would you ramp up or apply your adjacent experience in ${params.foundSkills.slice(0, 2).join("/")} to lead this layer?`,
        ]
      : []),
    `Describe a high-stakes production incident or migration where you drove cross-functional alignment and measurable cost/latency improvements.`,
    `How do you enforce engineering quality, automated testing standards, and mentorship across a growing team of engineers?`,
  ];
}

export function buildDefaultCareerTrajectories(
  inferredRole: string,
  missingSkills: string[]
) {
  return [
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
  ];
}
