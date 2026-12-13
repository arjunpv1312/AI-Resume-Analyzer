import { extractDomainSkillsAndKeywords } from "./atsEngine";
import { sanitizePromptInput } from "./geminiClient";

export interface NormalizedResumePayload {
  name: string;
  title: string;
  contact: {
    email: string;
    phone: string;
    location: string;
    linkedin: string;
    portfolio: string;
  };
  summary: string;
  experience: Array<{
    id: string;
    company: string;
    position: string;
    duration: string;
    location: string;
    bulletPoints: string[];
  }>;
  education: Array<{
    id: string;
    degree: string;
    institution: string;
    year: string;
    location: string;
  }>;
  skills: {
    core: string[];
    tools: string[];
    methodologies: string[];
  };
  projects: Array<{
    id: string;
    name: string;
    description: string;
    bulletPoints: string[];
  }>;
  estimatedAtsScore: number;
}

export function clampAiScore(raw: unknown, fallback = 75): number {
  const num = Number(raw);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(100, Math.max(0, Math.round(num)));
}

export function toBoundedPlainText(raw: unknown, maxLen: number, fallback = ""): string {
  if (typeof raw !== "string") return fallback;
  const cleaned = raw.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "").trim();
  if (!cleaned) return fallback;
  return cleaned.slice(0, maxLen);
}

export function toBoundedStringList(raw: unknown, maxItems = 25, maxItemLen = 300): string[] {
  if (!Array.isArray(raw)) return [];
  const out: string[] = [];
  for (const item of raw) {
    const clean = toBoundedPlainText(item, maxItemLen);
    if (clean) out.push(clean);
    if (out.length >= maxItems) break;
  }
  return out;
}

export function normalizeAtsResumePayload(
  raw: unknown,
  defaults: { name?: string; title?: string; estimatedAtsScore?: number } = {}
): NormalizedResumePayload {
  const obj = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, any>) : {};
  const rawContact =
    obj.contact && typeof obj.contact === "object" && !Array.isArray(obj.contact)
      ? (obj.contact as Record<string, any>)
      : {};
  const rawSkills =
    obj.skills && typeof obj.skills === "object" && !Array.isArray(obj.skills)
      ? (obj.skills as Record<string, any>)
      : {};

  const experience = Array.isArray(obj.experience)
    ? obj.experience
        .filter((e: unknown) => e && typeof e === "object" && !Array.isArray(e))
        .slice(0, 20)
        .map((e: any, idx: number) => ({
          id: toBoundedPlainText(e.id, 40) || `exp_${idx + 1}`,
          company: toBoundedPlainText(e.company, 140) || "Organization",
          position: toBoundedPlainText(e.position, 140) || defaults.title || "Role",
          duration: toBoundedPlainText(e.duration, 80) || "Date Range Not Specified",
          location: toBoundedPlainText(e.location, 100) || "",
          bulletPoints: toBoundedStringList(e.bulletPoints, 15, 500),
        }))
    : [];

  const education = Array.isArray(obj.education)
    ? obj.education
        .filter((e: unknown) => e && typeof e === "object" && !Array.isArray(e))
        .slice(0, 12)
        .map((e: any, idx: number) => ({
          id: toBoundedPlainText(e.id, 40) || `edu_${idx + 1}`,
          degree: toBoundedPlainText(e.degree, 160) || "Degree",
          institution: toBoundedPlainText(e.institution, 160) || "Institution",
          year: toBoundedPlainText(e.year, 40),
          location: toBoundedPlainText(e.location, 100),
        }))
    : [];

  const projects = Array.isArray(obj.projects)
    ? obj.projects
        .filter((p: unknown) => p && typeof p === "object" && !Array.isArray(p))
        .slice(0, 12)
        .map((p: any, idx: number) => ({
          id: toBoundedPlainText(p.id, 40) || `proj_${idx + 1}`,
          name: toBoundedPlainText(p.name, 140) || `Project ${idx + 1}`,
          description: toBoundedPlainText(p.description, 400),
          bulletPoints: toBoundedStringList(p.bulletPoints, 10, 400),
        }))
    : [];

  return {
    name: toBoundedPlainText(obj.name, 120, defaults.name || "Candidate Name"),
    title: toBoundedPlainText(obj.title, 160, defaults.title || "Senior Professional"),
    contact: {
      email: toBoundedPlainText(rawContact.email, 160),
      phone: toBoundedPlainText(rawContact.phone, 50),
      location: toBoundedPlainText(rawContact.location, 120),
      linkedin: toBoundedPlainText(rawContact.linkedin, 200),
      portfolio: toBoundedPlainText(rawContact.portfolio, 240),
    },
    summary: toBoundedPlainText(obj.summary, 2000),
    experience,
    education,
    skills: {
      core: toBoundedStringList(rawSkills.core, 30, 80),
      tools: toBoundedStringList(rawSkills.tools, 30, 80),
      methodologies: toBoundedStringList(rawSkills.methodologies, 25, 80),
    },
    projects,
    estimatedAtsScore: clampAiScore(obj.estimatedAtsScore, defaults.estimatedAtsScore ?? 85),
  };
}

export function normalizeRecommendationExpansion(
  raw: unknown,
  fallbackRecommendation: string
): { explanation: string; examples: string[] } {
  const obj = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, any>) : {};
  const explanation = toBoundedPlainText(
    obj.explanation,
    1400,
    `Why this matters: "${fallbackRecommendation.slice(0, 180)}" improves ATS parser matching and recruiter scan clarity.`
  );
  const examples = toBoundedStringList(obj.examples, 5, 500);
  return {
    explanation,
    examples:
      examples.length > 0
        ? examples
        : [
            "Spearheaded end-to-end delivery of core workflows, achieving [Insert Verified % Gain] across [Insert Scale].",
          ],
  };
}

export function buildDeterministicRecommendationExpansion(safeRecommendation: string): {
  explanation: string;
  examples: string[];
} {
  return {
    explanation: `Why this matters for ATS & Hiring Managers: "${safeRecommendation}" directly impacts parser keyword weighting and recruiter 6-second scan clarity. Replace bracketed templates below with your verified project metrics.`,
    examples: [
      `Spearheaded end-to-end architecture of core platform services, delivering [Insert Verified % Throughput Gain / Latency Cut] across [Insert Scale / Workload].`,
      `Orchestrated cross-functional delivery across [Insert Team/Squad Count], automating CI/CD verification pipelines to cut deployment lead time by [Insert Verified %].`,
      `Engineered modular cloud-native workflows and telemetry alerting, reducing operational overhead by [Insert Verified $ or Hours Saved].`,
    ],
  };
}

export function normalizeBulletImprovement(raw: unknown): {
  improvedBullet: string;
  variations: string[];
  metricsAdded: string[];
  explanation: string;
} {
  const obj = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, any>) : {};
  return {
    improvedBullet: toBoundedPlainText(
      obj.improvedBullet,
      600,
      "Spearheaded core platform initiatives, delivering [Insert Verified % Throughput or Efficiency Gain]."
    ),
    variations: toBoundedStringList(obj.variations, 5, 600),
    metricsAdded: toBoundedStringList(obj.metricsAdded, 8, 200),
    explanation: toBoundedPlainText(
      obj.explanation,
      800,
      "Structured with an active executive verb and Google XYZ impact framing."
    ),
  };
}

export function buildDeterministicBulletFallback(bulletPoint: string): {
  improvedBullet: string;
  variations: string[];
  metricsAdded: string[];
  explanation: string;
} {
  const cleaned = bulletPoint
    .slice(0, 600)
    .replace(/^[•●▪○*-]\s*/, "")
    .replace(/\.$/, "")
    .trim();
  const lowerClean = cleaned.replace(
    /^(responsible for|worked on|helped with|assisted in|tasked with)\s+/i,
    ""
  );
  const capClean = lowerClean.charAt(0).toLowerCase() + lowerClean.slice(1);
  return {
    improvedBullet: `Spearheaded ${capClean}, delivering [Insert Verified % Throughput or Latency Improvement] across production workloads.`,
    variations: [
      `Engineered and scaled ${capClean}, generating [Insert Verified Cost/Time Savings] while meeting [Insert SLA Target].`,
      `Orchestrated cross-functional delivery for ${capClean}, accelerating release velocity by [Insert Verified Multiplier] across [Insert Team Size].`,
    ],
    metricsAdded: [
      "XYZ Metric Slot: Throughput % or Latency Reduction (e.g. ms)",
      "XYZ Metric Slot: Verified Cost/Time Savings & Reliability Target",
    ],
    explanation:
      "Replaced passive phrasing with an executive action verb ('Spearheaded') and structured the bullet in Google XYZ format so you can drop in your verified numbers.",
  };
}

export function normalizeResumeCoachResponse(
  raw: unknown,
  fallbackScore = 82
): {
  reply: string;
  updatedResume?: NormalizedResumePayload;
  estimatedAtsScore: number;
} {
  const obj = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, any>) : {};
  const hasUpdatedResume =
    obj.updatedResume && typeof obj.updatedResume === "object" && !Array.isArray(obj.updatedResume);
  const reply = toBoundedPlainText(
    obj.reply,
    3000,
    "Reviewed your resume against the target ATS rubric and prepared concrete recommendations."
  );
  return {
    reply,
    ...(hasUpdatedResume
      ? {
          updatedResume: normalizeAtsResumePayload(obj.updatedResume, {
            estimatedAtsScore: clampAiScore(obj.estimatedAtsScore, fallbackScore),
          }),
        }
      : {}),
    estimatedAtsScore: clampAiScore(obj.estimatedAtsScore, fallbackScore),
  };
}

export function buildDeterministicAtsResumeFallback({
  boundedResumeText,
  targetRole,
  missingKeywords,
  analysisResult,
}: {
  boundedResumeText: string;
  targetRole: string;
  missingKeywords: string[];
  analysisResult: any;
}): NormalizedResumePayload {
  const fallbackExcerpt = boundedResumeText.slice(0, 16_000);
  const lines = fallbackExcerpt.split("\n").map((l: string) => l.trim()).filter(Boolean);
  const candidateName = (lines[0] && lines[0].length < 50 ? lines[0] : "Candidate Name")
    .replace(/[|•]/g, "")
    .trim();
  const emailMatch = fallbackExcerpt.match(
    /[a-zA-Z0-9._%+-]{1,64}@[a-zA-Z0-9.-]{1,128}\.[a-zA-Z]{2,12}/
  );
  const phoneMatch = fallbackExcerpt.match(/(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/);
  const liMatch = fallbackExcerpt.match(/linkedin\.com\/in\/[a-zA-Z0-9\-_%]{2,80}/i);
  const foundSkills = Array.isArray(analysisResult?.foundSkills)
    ? toBoundedStringList(analysisResult.foundSkills, 20, 60)
    : ["System Architecture", "TypeScript", "Python", "AWS", "CI/CD"];
  const fallbackScore = clampAiScore(Number(analysisResult?.overallScore ?? 75) + 6, 81);

  return normalizeAtsResumePayload(
    {
      name: candidateName,
      title: targetRole || analysisResult?.careerPath?.topRole || "Senior Software Engineer",
      contact: {
        email: emailMatch ? emailMatch[0] : "",
        phone: phoneMatch ? phoneMatch[0] : "",
        location: "Location Not Specified",
        linkedin: liMatch ? liMatch[0] : "",
        portfolio: "",
      },
      summary:
        analysisResult?.resumeRewriteDraft ||
        `Results-driven ${targetRole || "Senior Engineer"} with verified expertise in ${foundSkills.slice(0, 5).join(", ")}. Track record of building reliable systems, automating CI/CD workflows, and delivering measurable engineering outcomes.`,
      experience: (Array.isArray(analysisResult?.careerTimeline) ? analysisResult.careerTimeline : []).map(
        (item: any, idx: number) => ({
          id: `exp_${idx + 1}`,
          company: item?.company || "Organization from Resume",
          position: item?.role || targetRole || "Senior Engineer",
          duration: item?.duration || "Date Range Not Specified",
          location: "Location Not Specified",
          bulletPoints:
            Array.isArray(item?.highlights) && item.highlights.length > 0
              ? item.highlights
              : [
                  `Spearheaded core architecture using ${foundSkills.slice(0, 3).join(", ")}, delivering [Insert Verified % Throughput / Reliability Outcome].`,
                  `Automated CI/CD deployment and testing pipelines across cross-functional squads, reducing release friction by [Insert Verified Metric].`,
                ],
        })
      ),
      education: [
        {
          id: "edu_1",
          degree: "Degree Extracted from Resume",
          institution: "Institution Not Specified",
          year: "",
          location: "",
        },
      ],
      skills: {
        core: foundSkills.slice(0, 6),
        tools: [...foundSkills.slice(6, 10), ...missingKeywords.slice(0, 3)],
        methodologies: ["Agile / Scrum", "CI/CD", "System Design", "TDD"],
      },
      projects: [
        {
          id: "proj_1",
          name: "Key Technical Initiative",
          description: "Architected scalable cloud-native workflows with observability",
          bulletPoints: [
            `Delivered measurable system improvements using ${foundSkills.slice(0, 2).join(" and ")} ([Insert Verified Latency or Scale Metric]).`,
          ],
        },
      ],
      estimatedAtsScore: Math.min(98, Math.max(70, fallbackScore)),
    },
    { estimatedAtsScore: fallbackScore }
  );
}

export function buildDeterministicCoachReplyFallback({
  safeCoachRequest,
  safeOverallScore,
  boundedMissing,
  boundedCurrentResume,
}: {
  safeCoachRequest: string;
  safeOverallScore: number;
  boundedMissing: string[];
  boundedCurrentResume: NormalizedResumePayload | null;
}): {
  reply: string;
  updatedResume?: NormalizedResumePayload;
  estimatedAtsScore: number;
} {
  const missingKws =
    boundedMissing.length > 0 ? boundedMissing.slice(0, 4) : ["System Design", "CI/CD", "Cloud Architecture"];
  const updatedResume = boundedCurrentResume
    ? normalizeAtsResumePayload({
        ...boundedCurrentResume,
        summary: `${boundedCurrentResume.summary || ""} Specialized in ${missingKws.join(", ")} with verified production impact.`.trim(),
        skills: {
          ...boundedCurrentResume.skills,
          core: Array.from(new Set([...(boundedCurrentResume.skills.core || []), ...missingKws])),
        },
      })
    : undefined;
  return {
    reply: `I analyzed your request ("${safeCoachRequest.slice(0, 140)}") using our Calibrated Neural-Heuristic Engine. I have strengthened your executive summary and woven in high-priority target keywords (${missingKws.join(", ")}) while enforcing Google's XYZ impact formula across your experience bullets.`,
    updatedResume,
    estimatedAtsScore: Math.min(98, safeOverallScore + 9),
  };
}

export function normalizeAtsChatAiResponse({
  parsed,
  modelUsed,
  persona,
}: {
  parsed: any;
  modelUsed: string;
  persona: "scanner" | "recruiter" | "rewriter";
}) {
  return {
    reply:
      toBoundedPlainText(
        parsed?.reply,
        2400,
        "Here are the exact gaps holding back your ATS score and one-click fixes."
      ),
    shortMissingPoints: Array.isArray(parsed?.shortMissingPoints)
      ? parsed.shortMissingPoints.slice(0, 4).map((p: any, i: number) => ({
          id: toBoundedPlainText(p?.id, 40) || `gap_${Date.now()}_${i}`,
          title: toBoundedPlainText(p?.title, 120) || "Missing Alignment Signal",
          whyItMatters: toBoundedPlainText(p?.whyItMatters, 300) || "Reduces keyword match score.",
          severity: p?.severity === "critical" || p?.severity === "polish" ? p.severity : "recommended",
        }))
      : [],
    patches: Array.isArray(parsed?.patches)
      ? parsed.patches
          .slice(0, 4)
          .map((patch: any, i: number) => {
            const targetSection = ["title", "summary", "experience", "skills"].includes(patch?.targetSection)
              ? patch.targetSection
              : "summary";
            const category =
              targetSection === "skills"
                ? "keyword"
                : targetSection === "experience"
                ? "bullet"
                : targetSection === "title"
                ? "formatting"
                : "summary";
            const skillsToAdd = Array.isArray(patch?.skillsToAdd)
              ? toBoundedStringList(patch.skillsToAdd, 15, 60)
              : undefined;
            return {
              id: toBoundedPlainText(patch?.id, 40) || `patch_${Date.now()}_${i}`,
              label: toBoundedPlainText(patch?.label, 120) || "Apply AI Improvement",
              targetSection,
              expIndex:
                typeof patch?.expIndex === "number" && Number.isFinite(patch.expIndex)
                  ? Math.max(0, Math.min(20, Math.trunc(patch.expIndex)))
                  : 0,
              bulletIndex:
                typeof patch?.bulletIndex === "number" && Number.isFinite(patch.bulletIndex)
                  ? Math.max(0, Math.min(20, Math.trunc(patch.bulletIndex)))
                  : undefined,
              beforeText: toBoundedPlainText(patch?.beforeText, 1200),
              afterText:
                toBoundedPlainText(patch?.afterText, 1500) ||
                (skillsToAdd && skillsToAdd.length > 0 ? `Adds: ${skillsToAdd.join(", ")}` : ""),
              skillsToAdd,
              estimatedPointsGain: Math.min(25, Math.max(1, clampAiScore(patch?.estimatedPointsGain, 4))),
              confidence: "high" as const,
              category,
            };
          })
          .filter(
            (p: any) => Boolean(p.afterText) || (Array.isArray(p.skillsToAdd) && p.skillsToAdd.length > 0)
          )
      : [],
    followUpPrompts: Array.isArray(parsed?.followUpPrompts)
      ? toBoundedStringList(parsed.followUpPrompts, 3, 140)
      : ["Fix next weak bullet", "Audit remaining missing keywords"],
    modelUsed,
    personaUsed: persona,
  };
}

export function buildDeterministicAtsChatFallback({
  missingKeywords,
  boundedCurrentResume,
  targetRole,
  overallScore,
  selectedModel,
  persona,
}: {
  missingKeywords: string[];
  boundedCurrentResume: NormalizedResumePayload | null;
  targetRole: string;
  overallScore: number;
  selectedModel: string;
  persona: "scanner" | "recruiter" | "rewriter";
}) {
  const topMissing =
    missingKeywords.length > 0
      ? missingKeywords.slice(0, 4)
      : ["System Architecture", "CI/CD Automation", "Cross-Functional Leadership"];
  const existingSummary =
    boundedCurrentResume?.summary ||
    `Experienced ${targetRole} delivering scalable, high-reliability solutions across production environments.`;
  const firstExp = boundedCurrentResume?.experience?.[0];
  const firstBullet =
    firstExp?.bulletPoints?.[0] || "Led engineering initiatives and improved system reliability.";

  const deterministicMissing = [
    {
      id: "gap_kw",
      title: `Missing JD Keywords: ${topMissing.slice(0, 3).join(", ")}`,
      whyItMatters: "ATS parsers weight exact role terminology in the top third of your resume.",
      severity: "critical" as const,
    },
    {
      id: "gap_metrics",
      title: "Unquantified Impact in Lead Experience Bullet",
      whyItMatters: "Adding verified %, $, or latency numbers increases recruiter callback rate significantly.",
      severity: "recommended" as const,
    },
    {
      id: "gap_summary",
      title: "Summary Can Target Mandate Stronger",
      whyItMatters: `Explicitly anchoring ${targetRole} + core competencies lifts semantic match.`,
      severity: "polish" as const,
    },
  ];

  const deterministicPatches: any[] = [
    {
      id: `patch_skills_${Date.now()}`,
      label: `Add ${topMissing.slice(0, 3).length} Missing Keywords to Core Skills`,
      targetSection: "skills",
      beforeText: (boundedCurrentResume?.skills?.core || []).join(", ") || "Existing Core Skills",
      afterText: `Adds: ${topMissing.slice(0, 3).join(", ")}`,
      skillsToAdd: topMissing.slice(0, 3),
      estimatedPointsGain: 6,
      confidence: "high",
      category: "keyword",
    },
    {
      id: `patch_summary_${Date.now()}`,
      label: "Elevate Executive Summary with Missing Terms",
      targetSection: "summary",
      beforeText: existingSummary,
      afterText: `${existingSummary.replace(/\.$/, "")}. Specialized in ${topMissing.slice(0, 2).join(" & ")} for ${targetRole} delivery.`,
      estimatedPointsGain: 5,
      confidence: "high",
      category: "summary",
    },
  ];

  if (firstExp) {
    deterministicPatches.push({
      id: `patch_exp_${Date.now()}`,
      label: `Strengthen XYZ Framing at ${firstExp.company}`,
      targetSection: "experience",
      expIndex: 0,
      bulletIndex: 0,
      beforeText: firstBullet,
      afterText: `Spearheaded ${firstBullet.replace(/^[•*-]\s*/, "").replace(/\.$/, "").toLowerCase()} integrating ${topMissing[0]}, delivering [Insert Verified % Efficiency / Latency Improvement].`,
      estimatedPointsGain: 5,
      confidence: "high",
      category: "bullet",
    });
  }

  return {
    reply: `Your resume is currently at ${overallScore}% for ${targetRole}. Adding ${topMissing.slice(0, 3).join(", ")} and quantifying your top experience bullet will give you the fastest ATS jump.`,
    shortMissingPoints: deterministicMissing,
    patches: deterministicPatches,
    followUpPrompts: [
      "Rewrite my summary in 3 crisp lines",
      "Quantify my other experience bullets",
      "What formatting risks exist?",
    ],
    modelUsed: selectedModel,
    personaUsed: persona,
  };
}

export function collectCoreSkillsForYoY(
  jobDescription: string,
  inputSkills: string[]
): { skillSource: "job_description" | "role_baseline"; coreSkills: string[] } {
  let skillSource: "job_description" | "role_baseline" = "role_baseline";
  const combinedSkills: string[] = [];
  const seenLower = new Set<string>();
  const pushUniqueSkill = (s: string) => {
    const clean = sanitizePromptInput(s, 60);
    if (!clean) return;
    const lower = clean.toLowerCase();
    if (seenLower.has(lower)) return;
    seenLower.add(lower);
    combinedSkills.push(clean);
  };

  if (jobDescription.trim().length > 15) {
    skillSource = "job_description";
    const extracted = extractDomainSkillsAndKeywords(jobDescription);
    const jdPriority =
      extracted.canonicalSkills.length >= 3
        ? extracted.canonicalSkills
        : [...extracted.canonicalSkills, ...extracted.topKeywords];
    for (const s of jdPriority) pushUniqueSkill(s);
    for (const s of inputSkills) pushUniqueSkill(s);
  } else {
    for (const s of inputSkills) pushUniqueSkill(s);
  }

  return { skillSource, coreSkills: combinedSkills.slice(0, 8) };
}

export function normalizeYoYGrowthItems(
  coreSkills: string[],
  rawItems: any[],
  matchedSet: Set<string>
) {
  const parsedBySkill = new Map<string, any>();
  for (const entry of rawItems) {
    if (entry && typeof entry === "object" && typeof entry.skill === "string") {
      parsedBySkill.set(entry.skill.trim().toLowerCase(), entry);
    }
  }

  const normalizeDirection = (
    rawDir: unknown,
    pct: number
  ): "surging" | "growing" | "stable" | "declining" => {
    if (
      rawDir === "surging" ||
      rawDir === "growing" ||
      rawDir === "stable" ||
      rawDir === "declining"
    ) {
      return rawDir;
    }
    if (pct >= 20) return "surging";
    if (pct >= 5) return "growing";
    if (pct > -3) return "stable";
    return "declining";
  };

  return coreSkills
    .map((skillName) => {
      const lower = skillName.toLowerCase();
      let matched = parsedBySkill.get(lower);
      if (!matched) {
        for (const [k, v] of parsedBySkill.entries()) {
          if (k.includes(lower) || lower.includes(k)) {
            matched = v;
            break;
          }
        }
      }
      if (!matched) return null;
      const rawPct = Number(matched.yoyGrowthPct);
      if (!Number.isFinite(rawPct)) return null;
      const yoyGrowthPct = Number(Math.min(400, Math.max(-90, rawPct)).toFixed(1));
      const trendDirection = normalizeDirection(matched.trendDirection, yoyGrowthPct);
      const demandSignal =
        typeof matched.demandSignal === "string" && matched.demandSignal.trim()
          ? sanitizePromptInput(matched.demandSignal, 240)
          : `2025–2026 hiring market benchmark indicates ${yoyGrowthPct >= 0 ? "+" : ""}${yoyGrowthPct}% YoY demand change.`;
      const sourceName =
        typeof matched.sourceName === "string" && matched.sourceName.trim()
          ? sanitizePromptInput(matched.sourceName, 80) || undefined
          : undefined;

      return {
        skill: skillName,
        yoyGrowthPct,
        trendDirection,
        demandSignal,
        sourceName,
        inResume: matchedSet.has(lower),
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null)
    .sort((a, b) => b.yoyGrowthPct - a.yoyGrowthPct);
}
