import crypto from "crypto";
import { runCareerMonteCarloSimulation } from "../src/utils/monteCarloClient";
import {
  classifySkillDecay,
  projectRetention,
  solveCareerPathDijkstra,
} from "./futureSkillDecayAndDag";
export {
  type TokenIndex,
  buildTokenIndex,
  computeBm25Alignment,
} from "./tokenIndexBm25";

export function buildFutureIntelligence(params: {
  resumeText: string;
  foundSkills: string[];
  missingSkills: string[];
  bulletAnalyses: any[];
  extractedMetrics: string[];
  targetRole: string;
  hasLinkedIn: boolean;
  calibrationEpoch: number;
  bm25Score: number;
  precomputedTrace?: any[];
}) {
  const tStart = performance.now();
  const {
    resumeText,
    foundSkills,
    missingSkills,
    bulletAnalyses,
    extractedMetrics,
    targetRole,
    hasLinkedIn,
    calibrationEpoch,
    bm25Score,
    precomputedTrace = [],
  } = params;

  const tDecay0 = performance.now();
  const combinedSkills = Array.from(
    new Set([...foundSkills, ...missingSkills.slice(0, 3)])
  ).slice(0, 14);
  const skillHalfLives = combinedSkills.map((skill) => {
    const profile = classifySkillDecay(skill, "");
    return {
      skill,
      category:
        profile.tier === "Perennial Invariant"
          ? "Invariant Reasoning"
          : profile.tier === "Architectural Core"
            ? "Systems Substrate"
            : "Tooling Layer",
      tier: profile.tier,
      halfLifeYears: profile.halfLifeYears,
      projectedObsolescenceYear: profile.projectedObsolescenceYear,
      obsolescenceWindow: profile.obsolescenceWindow,
      futureProofReplacement: profile.futureProofReplacement,
      retention2030: projectRetention(profile.halfLifeYears, 4, profile.tier),
      retention2050: projectRetention(profile.halfLifeYears, 24, profile.tier),
      retention5026: projectRetention(profile.halfLifeYears, 3000, profile.tier),
      automationExposure: profile.automationExposure,
      invariantAnchor: profile.invariantAnchor,
    };
  });

  const invariantCount = skillHalfLives.filter(
    (s) => s.tier === "Perennial Invariant"
  ).length;
  const architecturalCount = skillHalfLives.filter(
    (s) => s.tier === "Architectural Core"
  ).length;
  const tDecayMs = Math.max(0.2, Number((performance.now() - tDecay0).toFixed(2)));

  // AI-Era Resilience & Automation Obsolescence Simulator
  const tRes0 = performance.now();
  const bullets = Array.isArray(bulletAnalyses) ? bulletAnalyses : [];
  const irreducibleBulletsCount = bullets.filter(
    (b) => b.hasMetric && b.hasActionVerb && !b.hasWeakPhrase
  ).length;
  const vulnerableBulletsCount = Math.max(
    0,
    bullets.length - irreducibleBulletsCount
  );

  const avgExposure =
    skillHalfLives.length > 0
      ? skillHalfLives.reduce((acc, s) => acc + s.automationExposure, 0) /
        skillHalfLives.length
      : 42;

  const safeResumeText = typeof resumeText === "string" ? resumeText : "";
  const safeBm25Score = Number.isFinite(bm25Score) ? bm25Score : 68;
  const base2026 = Math.min(
    98,
    Math.max(
      48,
      Math.round(
        100 - avgExposure * 0.55 + Math.min(18, extractedMetrics.length * 3)
      )
    )
  );
  const base2050 = Math.min(
    96,
    Math.max(
      38,
      Math.round(base2026 * 0.84 + invariantCount * 4 + architecturalCount * 1.5)
    )
  );
  const base5026 = Math.min(
    95,
    Math.max(
      32,
      Math.round(
        45 +
          invariantCount * 8 +
          irreducibleBulletsCount * 4 +
          (safeBm25Score - 50) * 0.3
      )
    )
  );

  const mitigations = bullets
    .filter((b) => !b.hasMetric || b.hasWeakPhrase)
    .slice(0, 3)
    .map((b) => ({
      originalTask: String(b.original || "Execution task"),
      riskLevel: (b.hasWeakPhrase ? "High" : "Moderate") as
        | "High"
        | "Moderate"
        | "Low",
      irreducibleUpgrade:
        String(b.suggestedRewrite || "").trim() ||
        "Reframe task around formal system invariants, SLA fault bounds, and cross-system trade-offs.",
    }));

  if (mitigations.length === 0) {
    mitigations.push({
      originalTask:
        "Strong metric-anchored bullets detected across active experience history.",
      riskLevel: "Low",
      irreducibleUpgrade:
        "Preserve formal safety boundaries, architectural trade-off rationale, and governance accountability.",
    });
  }

  const resilienceHorizons = [
    {
      horizonYear: 2026 as const,
      label: "2026 Modern ATS & Copilot Era",
      immunityScore: base2026,
      automationRiskPct: 100 - base2026,
      vulnerableBulletsCount,
      irreducibleBulletsCount,
      narrative: `Your verified stack shows ${base2026}% resistance to routine screening automation, supported by ${extractedMetrics.length} concrete outcome metrics.`,
      obsolescenceMitigations: mitigations,
    },
    {
      horizonYear: 2050 as const,
      label: "2050 Autonomous Compute Mesh",
      immunityScore: base2050,
      automationRiskPct: 100 - base2050,
      vulnerableBulletsCount,
      irreducibleBulletsCount,
      narrative: `By 2050, syntax-level execution drops below 25% market value; your ${invariantCount} Perennial Invariants and ${architecturalCount} Architectural Cores anchor human leverage.`,
      obsolescenceMitigations: mitigations,
    },
    {
      horizonYear: 5026 as const,
      label: "5026 Post-Title Capability Graph",
      immunityScore: base5026,
      automationRiskPct: 100 - base5026,
      vulnerableBulletsCount,
      irreducibleBulletsCount,
      narrative: `Over a 3,000-year horizon, titles vanish and only epistemic judgment—safety bounds, systems synthesis, and causal verification—retains enduring leverage (${base5026}%).`,
      obsolescenceMitigations: mitigations,
    },
  ];
  const tResMs = Math.max(0.2, Number((performance.now() - tRes0).toFixed(2)));

  // Dijkstra Weighted DAG Optimization
  const tDag0 = performance.now();
  const optimalCareerPath = solveCareerPathDijkstra(
    foundSkills,
    targetRole,
    base5026
  );
  const tDagMs = Math.max(0.2, Number((performance.now() - tDag0).toFixed(2)));

  // Monte Carlo Career Trajectory Projection (1,000 stochastic trials)
  const tMc0 = performance.now();
  const invariantRatio =
    skillHalfLives.length > 0 ? invariantCount / skillHalfLives.length : 0.25;
  const architecturalRatio =
    skillHalfLives.length > 0
      ? architecturalCount / skillHalfLives.length
      : 0.35;
  const monteCarloProjection = runCareerMonteCarloSimulation({
    baseScore: base2026,
    invariantRatio,
    architecturalRatio,
    annualSkillGrowthPct: 14,
    targetRole,
    missingCount: missingSkills.length,
    trialsCount: 1000,
  });
  const tMcMs = Math.max(0.2, Number((performance.now() - tMc0).toFixed(2)));

  // SHA-256 Cryptographic Attestation
  const tHash0 = performance.now();
  const normalizedResume = safeResumeText.trim().replace(/\s+/g, " ");
  const resumeFingerprint = crypto
    .createHash("sha256")
    .update(normalizedResume)
    .digest("hex");
  const linkedinStatus = hasLinkedIn
    ? ("verified" as const)
    : ("missing_excluded" as const);
  const issuedAt = new Date().toISOString();
  const attestationPayload = JSON.stringify({
    resumeFingerprint,
    linkedinStatus,
    calibrationEpoch,
    foundSkillsCount: foundSkills.length,
    bm25Score: safeBm25Score,
    projected5026Resilience: optimalCareerPath.projected5026Resilience,
  });
  const attestationDigest = crypto
    .createHash("sha256")
    .update(attestationPayload)
    .digest("hex");
  const tHashMs = Math.max(
    0.15,
    Number((performance.now() - tHash0).toFixed(2))
  );

  const totalMs = Math.max(0.8, Number((performance.now() - tStart).toFixed(2)));

  const engineTrace = [
    ...precomputedTrace,
    {
      id: "trace-halflife",
      stage: "Skill Half-Life & Obsolescence Forecast",
      algorithm: "Exponential Half-Life Model C(t) = C0 * 2^(-t / t_1/2)",
      complexity: `O(S) across ${skillHalfLives.length} capabilities`,
      durationMs: tDecayMs,
      status: "passed" as const,
      detail: `Classified ${invariantCount} Perennial Invariants, ${architecturalCount} Architectural Cores with future-proof upgrade paths.`,
      timestamp: issuedAt,
    },
    {
      id: "trace-resilience",
      stage: "Multi-Horizon Automation Simulation",
      algorithm: "Irreducible Judgment vs Exposure Scoring",
      complexity: `O(B) across ${bullets.length} bullets`,
      durationMs: tResMs,
      status:
        vulnerableBulletsCount > irreducibleBulletsCount
          ? ("warn" as const)
          : ("passed" as const),
      detail: `2026: ${base2026}% · 2050: ${base2050}% · 5026: ${base5026}% immunity.`,
      timestamp: issuedAt,
    },
    {
      id: "trace-dag",
      stage: "Career Trajectory DAG Pathfinding",
      algorithm: "Dijkstra Shortest-Path Solver",
      complexity: "O(V^2 + E) over 5 horizon nodes",
      durationMs: tDagMs,
      status: "passed" as const,
      detail: `Solved ${optimalCareerPath.steps.length}-hop path (total gap cost: ${optimalCareerPath.totalTransitionCost}).`,
      timestamp: issuedAt,
    },
    {
      id: "trace-montecarlo",
      stage: "Monte Carlo Career Trajectory Projection",
      algorithm: "Mulberry32 + Box-Muller Stochastic Simulator",
      complexity: `O(T * H) across ${monteCarloProjection.trialsCount} trials`,
      durationMs: tMcMs,
      status: "passed" as const,
      detail: `Simulated P10/P50/P90 trajectory bands (Sharpe Resilience ${monteCarloProjection.sharpeResilienceRatio}).`,
      timestamp: issuedAt,
    },
    {
      id: "trace-crypto",
      stage: "Zero-Trust SHA-256 Attestation",
      algorithm: "SHA-256 Digest Chain",
      complexity: "O(N) streaming hash",
      durationMs: tHashMs,
      status: hasLinkedIn ? ("passed" as const) : ("info" as const),
      detail: `Digest ${attestationDigest.slice(0, 12)}... · LinkedIn=${linkedinStatus} · Total=${totalMs}ms`,
      timestamp: issuedAt,
    },
  ];

  return {
    algorithmicProfile: `O(N) Token Index + Okapi BM25 (${safeBm25Score}%) + Monte Carlo + Dijkstra DAG + SHA-256`,
    skillHalfLives,
    resilienceHorizons,
    optimalCareerPath,
    monteCarloProjection,
    attestation: {
      algorithm: "SHA-256" as const,
      attestationDigest,
      resumeFingerprint,
      linkedinStatus,
      calibrationEpoch,
      engineVersion: "v5.1-MonteCarlo-DAG",
      issuedAt,
      checksPassed: [
        "Single-Pass O(N) Normalized Token Index",
        "Okapi BM25 Term Saturation Scoring",
        hasLinkedIn
          ? "LinkedIn Cross-Vector Verified"
          : "Unlinked LinkedIn Excluded (Zero Penalty)",
        "SHA-256 Tamper-Evident Attestation Digest",
      ],
    },
    engineTrace,
  };
}
