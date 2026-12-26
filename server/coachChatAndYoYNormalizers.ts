import { extractDomainSkillsAndKeywords } from "./atsEngine";
import { sanitizePromptInput } from "./geminiClient";
import {
  clampAiScore,
  toBoundedPlainText,
  toBoundedStringList,
  type NormalizedResumePayload,
} from "./coachNormalizers";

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
    reply: toBoundedPlainText(
      parsed?.reply,
      2400,
      "Here are the exact gaps holding back your ATS score and one-click fixes."
    ),
    shortMissingPoints: Array.isArray(parsed?.shortMissingPoints)
      ? parsed.shortMissingPoints.slice(0, 4).map((p: any, i: number) => ({
          id: toBoundedPlainText(p?.id, 40) || `gap_${Date.now()}_${i}`,
          title: toBoundedPlainText(p?.title, 120) || "Missing Alignment Signal",
          whyItMatters: toBoundedPlainText(p?.whyItMatters, 300) || "Reduces keyword match score.",
          severity:
            p?.severity === "critical" || p?.severity === "polish"
              ? p.severity
              : "recommended",
        }))
      : [],
    patches: Array.isArray(parsed?.patches)
      ? parsed.patches
          .slice(0, 4)
          .map((patch: any, i: number) => {
            const targetSection = ["title", "summary", "experience", "skills"].includes(
              patch?.targetSection
            )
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
              estimatedPointsGain: Math.min(
                25,
                Math.max(1, clampAiScore(patch?.estimatedPointsGain, 4))
              ),
              confidence: "high" as const,
              category,
            };
          })
          .filter(
            (p: any) =>
              Boolean(p.afterText) ||
              (Array.isArray(p.skillsToAdd) && p.skillsToAdd.length > 0)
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
  const safeMissing = Array.isArray(missingKeywords) ? missingKeywords : [];
  const safeScore = clampAiScore(overallScore, 75);
  const safeRole = toBoundedPlainText(targetRole, 120, "Target Role");
  const topMissing =
    safeMissing.length > 0
      ? safeMissing.slice(0, 4)
      : ["System Architecture", "CI/CD Automation", "Cross-Functional Leadership"];
  const existingSummary =
    boundedCurrentResume?.summary ||
    `Experienced ${safeRole} delivering scalable, high-reliability solutions across production environments.`;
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
      whyItMatters:
        "Adding verified %, $, or latency numbers increases recruiter callback rate significantly.",
      severity: "recommended" as const,
    },
    {
      id: "gap_summary",
      title: "Summary Can Target Mandate Stronger",
      whyItMatters: `Explicitly anchoring ${safeRole} + core competencies lifts semantic match.`,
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
      afterText: `${existingSummary.replace(/\.$/, "")}. Specialized in ${topMissing
        .slice(0, 2)
        .join(" & ")} for ${safeRole} delivery.`,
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
      afterText: `Spearheaded ${firstBullet
        .replace(/^[•*-]\s*/, "")
        .replace(/\.$/, "")
        .toLowerCase()} integrating ${topMissing[0]}, delivering [Insert Verified % Efficiency / Latency Improvement].`,
      estimatedPointsGain: 5,
      confidence: "high",
      category: "bullet",
    });
  }

  return {
    reply: `Your resume is currently at ${safeScore}% for ${safeRole}. Adding ${topMissing
      .slice(0, 3)
      .join(", ")} and quantifying your top experience bullet will give you the fastest ATS jump.`,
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
  const safeJd = typeof jobDescription === "string" ? jobDescription : "";
  const safeSkills = Array.isArray(inputSkills) ? inputSkills : [];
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

  if (safeJd.trim().length > 15) {
    skillSource = "job_description";
    const extracted = extractDomainSkillsAndKeywords(safeJd);
    const jdPriority =
      extracted.canonicalSkills.length >= 3
        ? extracted.canonicalSkills
        : [...extracted.canonicalSkills, ...extracted.topKeywords];
    for (const s of jdPriority) pushUniqueSkill(s);
    for (const s of safeSkills) pushUniqueSkill(s);
  } else {
    for (const s of safeSkills) pushUniqueSkill(s);
  }

  return { skillSource, coreSkills: combinedSkills.slice(0, 8) };
}

export function normalizeYoYGrowthItems(
  coreSkills: string[],
  rawItems: any[],
  matchedSet: Set<string>
) {
  if (!Array.isArray(coreSkills) || !Array.isArray(rawItems)) return [];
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
          : `2025–2026 hiring market benchmark indicates ${
              yoyGrowthPct >= 0 ? "+" : ""
            }${yoyGrowthPct}% YoY demand change.`;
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
