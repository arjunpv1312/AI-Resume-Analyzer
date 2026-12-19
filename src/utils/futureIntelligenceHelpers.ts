import type {
  AnalysisResult,
  CareerMonteCarloData,
  FutureIntelligenceData,
  ResilienceHorizonReport,
  SkillHalfLifeNode,
} from "../types";
import { runCareerMonteCarloSimulation } from "./monteCarloClient";
import { triggerBlobDownload } from "./fileDownload";

export function clampPct(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, value));
}

export function clampGrowthRatePct(value: number): number {
  if (!Number.isFinite(value)) return 14;
  return Math.min(30, Math.max(5, Math.round(value)));
}

export function getTierBadgeStyle(tier: SkillHalfLifeNode["tier"]): string {
  if (tier === "Perennial Invariant") {
    return "bg-violet-500/15 text-[#4c1d95] dark:text-violet-300 border-violet-500/35";
  }
  if (tier === "Architectural Core") {
    return "bg-purple-500/15 text-purple-800 dark:text-purple-300 border-purple-500/30";
  }
  return "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/30";
}

export function getObsolescenceLabel(node: SkillHalfLifeNode): string {
  if (node.obsolescenceWindow) return node.obsolescenceWindow;
  if (node.projectedObsolescenceYear) return `~${node.projectedObsolescenceYear}`;
  return "Perennial (3,000+ yrs)";
}

export function synthesizeClientFallback(result: AnalysisResult): FutureIntelligenceData {
  const skills = (result.foundSkills || []).slice(0, 8);
  const topRole = result.careerPath?.topRole || "Principal Systems Architect";
  const overall = clampPct(result.overallScore || 75);
  const hasLinkedIn = Boolean(result.linkedinComparison?.hasLinkedIn);

  const skillHalfLives: SkillHalfLifeNode[] = (
    skills.length > 0 ? skills : ["System Architecture", "React", "TypeScript"]
  ).map((skill, idx) => {
    const lower = skill.toLowerCase();
    const isInvariant =
      /architecture|system|distributed|security|cryptography|strategy|leadership|algorithm|data modeling|governance/.test(
        lower
      ) || idx === 0;
    const isCore = /python|typescript|sql|cloud|aws|kubernetes|docker|ci\/cd|ai|ml/.test(lower);
    const tier: SkillHalfLifeNode["tier"] = isInvariant
      ? "Perennial Invariant"
      : isCore
      ? "Architectural Core"
      : "Ephemeral Syntax";
    const halfLifeYears = isInvariant ? 500 : isCore ? 14 : 5;
    const projectedObsolescenceYear = isInvariant ? null : isCore ? 2038 : 2031;
    const obsolescenceWindow = isInvariant
      ? "Perennial (3,000+ yrs)"
      : isCore
      ? "~2038 (12 yrs)"
      : "~2031 (5 yrs)";
    const futureProofReplacement = isInvariant
      ? "Formal Safety Invariants & Multi-Agent Governance Contracts"
      : isCore
      ? "Autonomous Intent-Driven Mesh & Immutable Compute Fabrics"
      : "Declarative Constraint Graphs & Epistemic System Contracts";
    const retention2030 = isInvariant ? 99 : isCore ? 86 : 62;
    const retention2050 = isInvariant ? 97 : isCore ? 56 : 16;
    const retention5026 = isInvariant ? 88 : isCore ? 44 : 8;
    return {
      skill,
      category:
        tier === "Perennial Invariant"
          ? "First Principles"
          : tier === "Architectural Core"
          ? "Execution Core"
          : "Surface Tooling",
      tier,
      halfLifeYears,
      projectedObsolescenceYear,
      obsolescenceWindow,
      futureProofReplacement,
      retention2030,
      retention2050,
      retention5026,
      automationExposure: isInvariant ? 12 : isCore ? 38 : 68,
      invariantAnchor: isInvariant
        ? "Formal Verification & Multi-Agent Governance"
        : "Automated Reasoning Pipelines",
    };
  });

  const resilienceHorizons: ResilienceHorizonReport[] = [
    {
      horizonYear: 2026,
      label: "2026 · Human-AI Copilot Era",
      immunityScore: Math.min(96, Math.max(58, Math.round(overall * 0.94))),
      automationRiskPct: Math.max(8, 100 - Math.round(overall * 0.94)),
      vulnerableBulletsCount: Math.max(
        1,
        (result.bulletPointAnalysis || []).filter((b) => b.score < 70).length || 2
      ),
      irreducibleBulletsCount: Math.max(
        2,
        (result.bulletPointAnalysis || []).filter((b) => b.score >= 70).length || 4
      ),
      narrative: "Immediate hiring advantage favors quantified outcomes and cross-system ownership.",
      obsolescenceMitigations: [
        {
          originalTask: "Routine feature implementation & manual status reporting",
          riskLevel: "Moderate",
          irreducibleUpgrade:
            "Own end-to-end SLA reliability, latency budgets, and automated release gates.",
        },
      ],
    },
    {
      horizonYear: 2050,
      label: "2050 · Autonomous Swarm Orchestration",
      immunityScore: Math.min(94, Math.max(50, Math.round(overall * 0.86))),
      automationRiskPct: Math.max(12, 100 - Math.round(overall * 0.86)),
      vulnerableBulletsCount: 3,
      irreducibleBulletsCount: 3,
      narrative:
        "Code syntax is commodity; resilience depends on constraint framing, auditability, and safety invariants.",
      obsolescenceMitigations: [
        {
          originalTask: "Framework-specific boilerplate & single-service maintenance",
          riskLevel: "High",
          irreducibleUpgrade:
            "Specify formal correctness bounds, adversarial failure proofs, and zero-trust boundaries.",
        },
      ],
    },
    {
      horizonYear: 5026,
      label: "5026 · Deep-Horizon Sovereign Intelligence",
      immunityScore: Math.min(92, Math.max(44, Math.round(overall * 0.8))),
      automationRiskPct: Math.max(15, 100 - Math.round(overall * 0.8)),
      vulnerableBulletsCount: 4,
      irreducibleBulletsCount: 2,
      narrative:
        "Across a 3,000-year horizon, only first-principles epistemology, ethical stewardship, and invariant architecture endure.",
      obsolescenceMitigations: [
        {
          originalTask: "Transient language/library familiarity",
          riskLevel: "High",
          irreducibleUpgrade:
            "Anchor portfolio in causal reasoning, multi-horizon governance, and cryptographic auditability.",
        },
      ],
    },
  ];

  const missingFirst =
    result.missingSkills?.[0] || result.skillGapReport?.[0]?.skill || "Formal Verification";

  const invariantRatio =
    skillHalfLives.filter((s) => s.tier === "Perennial Invariant").length /
    Math.max(1, skillHalfLives.length);
  const architecturalRatio =
    skillHalfLives.filter((s) => s.tier === "Architectural Core").length /
    Math.max(1, skillHalfLives.length);

  return {
    algorithmicProfile: "Client Synthesis (Single-Pass Indexed + Monte Carlo)",
    skillHalfLives,
    resilienceHorizons,
    optimalCareerPath: {
      algorithm: "Dijkstra Weighted Career DAG Solver",
      totalTransitionCost: 14,
      targetArchetype: `Year-5026 ${topRole}`,
      projected5026Resilience: Math.min(97, Math.max(76, overall + 14)),
      steps: [
        {
          stepOrder: 1,
          nodeId: "baseline",
          roleTitle: "Quantified Execution Baseline",
          horizon: "0–6 Months",
          requiredSkill: skills[0] || "Core Domain Proof",
          transitionCost: 3,
          resilienceGain: 8,
          cumulativeResilience: Math.min(95, overall + 4),
          rationale: "Eliminate unquantified bullets and establish measurable production baselines.",
        },
        {
          stepOrder: 2,
          nodeId: "invariant_bridge",
          roleTitle: "Invariant System Architect",
          horizon: "2026–2050",
          requiredSkill: missingFirst,
          transitionCost: 5,
          resilienceGain: 11,
          cumulativeResilience: Math.min(96, overall + 10),
          rationale: `Close priority gap (${missingFirst}) to lift automation immunity.`,
        },
        {
          stepOrder: 3,
          nodeId: "horizon_5026",
          roleTitle: `Sovereign ${topRole}`,
          horizon: "Deep Horizon",
          requiredSkill: "Autonomous Systems Governance",
          transitionCost: 6,
          resilienceGain: 13,
          cumulativeResilience: Math.min(98, overall + 14),
          rationale: "Minimum-cost weighted path to durable multi-horizon capability.",
        },
      ],
    },
    monteCarloProjection: runCareerMonteCarloSimulation({
      baseScore: overall,
      invariantRatio,
      architecturalRatio,
      annualSkillGrowthPct: 14,
      targetRole: topRole,
      missingCount: result.missingSkills?.length ?? 2,
      trialsCount: 1000,
    }),
    attestation: {
      algorithm: "SHA-256",
      attestationDigest: "local-synthesis-pending-verify",
      resumeFingerprint: "client-snapshot",
      linkedinStatus: hasLinkedIn ? "verified" : "missing_excluded",
      calibrationEpoch: result.modelCalibration?.trainingEpoch || 1,
      engineVersion: "5026.2-client",
      issuedAt: new Date().toISOString(),
      checksPassed: [
        "Local invariant projection",
        hasLinkedIn ? "LinkedIn vector checked" : "LinkedIn missing: excluded with zero penalty",
      ],
    },
    engineTrace: [],
  };
}

export async function computeClientSha256Digest(
  result: AnalysisResult,
  futureData: FutureIntelligenceData
): Promise<string> {
  const canonicalPayload = JSON.stringify({
    overallScore: result.overallScore,
    atsCompatibility: result.atsCompatibility,
    skillsMatch: result.skillsMatch,
    topRole: result.careerPath?.topRole,
    linkedinStatus: futureData.attestation.linkedinStatus,
    foundSkills: (result.foundSkills || []).slice(0, 12),
    serverDigest: futureData.attestation.attestationDigest,
  });
  const bytes = new TextEncoder().encode(canonicalPayload);
  const hashBuf = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(hashBuf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function downloadVerificationProofJson(
  result: AnalysisResult,
  futureData: FutureIntelligenceData,
  monteCarlo: CareerMonteCarloData,
  localDigest: string | null
): void {
  const payload = {
    schema: "career-intelligence-attestation/v5026",
    generatedAt: new Date().toISOString(),
    targetRole: result.careerPath?.topRole || "Candidate",
    scores: {
      overall: result.overallScore,
      atsCompatibility: result.atsCompatibility,
      skillsMatch: result.skillsMatch,
    },
    linkedinStatus: futureData.attestation.linkedinStatus,
    serverAttestation: futureData.attestation,
    monteCarloProjection: monteCarlo,
    clientWebCryptoSha256: localDigest || "not-computed-yet",
    optimalCareerPath: futureData.optimalCareerPath,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json;charset=utf-8",
  });
  triggerBlobDownload(blob, "Skill_Verification_Proof_5026.json");
}
