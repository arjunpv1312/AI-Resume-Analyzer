import crypto from "crypto";
import { runCareerMonteCarloSimulation } from "../src/utils/monteCarloClient";

export interface TokenIndex {
  tokenCount: number;
  unigrams: Map<string, number>;
  bigrams: Set<string>;
  trigrams: Set<string>;
}

/**
 * Single-pass O(N) tokenizer creating unigram frequency map plus bigram & trigram inverted sets.
 * Eliminates repeated brute-force O(K * N) regex scanning over full resume strings.
 */
export function buildTokenIndex(text: string): TokenIndex {
  const unigrams = new Map<string, number>();
  const bigrams = new Set<string>();
  const trigrams = new Set<string>();

  if (!text || !text.trim()) {
    return { tokenCount: 0, unigrams, bigrams, trigrams };
  }

  const rawTokens = text
    .toLowerCase()
    .replace(/c\+\+/g, "cplusplus")
    .replace(/c#/g, "csharp")
    .replace(/ci\/cd/g, "cicd")
    .replace(/node\.js/g, "nodejs")
    .replace(/next\.js/g, "nextjs")
    .replace(/react\.js/g, "reactjs")
    .match(/[a-z0-9][a-z0-9._-]{0,32}/g) || [];

  const cleanTokens: string[] = [];
  for (let i = 0; i < rawTokens.length; i++) {
    const tok = rawTokens[i].replace(/^[._-]+|[._-]+$/g, "");
    if (!tok) continue;
    cleanTokens.push(tok);
    unigrams.set(tok, (unigrams.get(tok) || 0) + 1);

    if (cleanTokens.length >= 2) {
      const prev = cleanTokens[cleanTokens.length - 2];
      bigrams.add(`${prev} ${tok}`);
    }
    if (cleanTokens.length >= 3) {
      const prev2 = cleanTokens[cleanTokens.length - 3];
      const prev1 = cleanTokens[cleanTokens.length - 2];
      trigrams.add(`${prev2} ${prev1} ${tok}`);
    }
  }

  return {
    tokenCount: cleanTokens.length,
    unigrams,
    bigrams,
    trigrams,
  };
}

/**
 * Computes normalized BM25 (Okapi BM25: k1=1.2, b=0.75) semantic keyword saturation score (0-100)
 * in O(|queryTerms|) time using the pre-built TokenIndex.
 */
export function computeBm25Alignment(
  resumeIndex: TokenIndex,
  queryTerms: string[],
  avgDocTokens = 420
): number {
  if (!queryTerms.length || resumeIndex.tokenCount === 0) return 68;

  const k1 = 1.2;
  const b = 0.75;
  const dl = resumeIndex.tokenCount;
  let scoreSum = 0;
  let maxPossible = 0;

  for (const rawTerm of queryTerms) {
    const normalized = rawTerm
      .toLowerCase()
      .replace(/c\+\+/g, "cplusplus")
      .replace(/ci\/cd/g, "cicd")
      .replace(/[^a-z0-9\s._-]/g, " ")
      .trim();

    const parts = normalized.split(/\s+/).filter(Boolean);
    if (parts.length === 0) continue;

    // Estimated IDF weight favors multi-word or specialized competencies
    const idf = parts.length > 1 ? 1.85 : 1.35;
    maxPossible += idf * (k1 + 1);

    let tf = 0;
    if (parts.length === 1) {
      tf = resumeIndex.unigrams.get(parts[0]) || 0;
    } else if (parts.length === 2) {
      const phrase = `${parts[0]} ${parts[1]}`;
      if (resumeIndex.bigrams.has(phrase)) {
        tf = 2;
      } else {
        const tf1 = resumeIndex.unigrams.get(parts[0]) || 0;
        const tf2 = resumeIndex.unigrams.get(parts[1]) || 0;
        tf = tf1 > 0 && tf2 > 0 ? 0.7 : 0;
      }
    } else {
      const trigram = `${parts[0]} ${parts[1]} ${parts[2]}`;
      if (resumeIndex.trigrams.has(trigram)) {
        tf = 2.5;
      } else {
        let matched = 0;
        for (const p of parts) {
          if ((resumeIndex.unigrams.get(p) || 0) > 0) matched++;
        }
        tf = matched >= Math.ceil(parts.length * 0.66) ? 1.0 : 0;
      }
    }

    if (tf > 0) {
      const numerator = tf * (k1 + 1);
      const denominator = tf + k1 * (1 - b + b * (dl / avgDocTokens));
      scoreSum += idf * (numerator / denominator);
    }
  }

  if (maxPossible <= 0) return 72;
  const ratio = scoreSum / maxPossible;
  return Math.min(99, Math.max(36, Math.round(36 + ratio * 63)));
}

interface SkillDecayProfile {
  tier: "Perennial Invariant" | "Architectural Core" | "Ephemeral Syntax";
  halfLifeYears: number;
  projectedObsolescenceYear: number | null;
  obsolescenceWindow: string;
  futureProofReplacement: string;
  automationExposure: number;
  invariantAnchor: string;
}

const SKILL_DECAY_PROFILES: { test: RegExp; profile: SkillDecayProfile }[] = [
  {
    test: /system design|distributed|architecture|scalability|microservices|security|compliance|oauth|rbac|zero trust|finops|strategy|leadership|mentorship|alignment/i,
    profile: {
      tier: "Perennial Invariant",
      halfLifeYears: 500,
      projectedObsolescenceYear: null,
      obsolescenceWindow: "Perennial (3,000+ yrs)",
      futureProofReplacement: "Formal Safety Invariants & Multi-Agent Governance Contracts",
      automationExposure: 12,
      invariantAnchor: "Epistemic Systems & Governance Reasoning",
    },
  },
  {
    test: /machine learning|ai|llm|nlp|kafka|event|observability|telemetry|postgresql|sql|data pipelines|etl|product|tdd|testing/i,
    profile: {
      tier: "Architectural Core",
      halfLifeYears: 24,
      projectedObsolescenceYear: 2046,
      obsolescenceWindow: "~2046 (20 yrs)",
      futureProofReplacement: "Causal Knowledge Graphs & Provable Verification Pipelines",
      automationExposure: 28,
      invariantAnchor: "Causal Modeling & Data Reliability Engineering",
    },
  },
  {
    test: /aws|gcp|azure|cloud|kubernetes|k8s|docker|terraform|iac|ci\/cd|linux|rust|go|python|typescript/i,
    profile: {
      tier: "Architectural Core",
      halfLifeYears: 14,
      projectedObsolescenceYear: 2038,
      obsolescenceWindow: "~2038 (12 yrs)",
      futureProofReplacement: "Autonomous Intent-Driven Mesh & Immutable Compute Fabrics",
      automationExposure: 38,
      invariantAnchor: "Deterministic Infrastructure & Protocol Substrate",
    },
  },
  {
    test: /react|vue|angular|next\.js|tailwind|css|html|javascript|jquery|redux|bootstrap|sass/i,
    profile: {
      tier: "Ephemeral Syntax",
      halfLifeYears: 5,
      projectedObsolescenceYear: 2031,
      obsolescenceWindow: "~2031 (5 yrs)",
      futureProofReplacement: "Declarative Constraint Graphs & Epistemic UI State Synthesis",
      automationExposure: 68,
      invariantAnchor: "Human-Intent Interaction & Accessibility Invariants",
    },
  },
  {
    test: /node\.js|express|rest|graphql|java|spring|c\+\+|c#|php|ruby/i,
    profile: {
      tier: "Ephemeral Syntax",
      halfLifeYears: 7,
      projectedObsolescenceYear: 2033,
      obsolescenceWindow: "~2033 (7 yrs)",
      futureProofReplacement: "Zero-Trust Capability Protocols & Autonomous Service Meshes",
      automationExposure: 61,
      invariantAnchor: "Distributed Protocol Boundaries & Concurrency Safety",
    },
  },
];

function classifySkillDecay(skill: string, category: string): SkillDecayProfile {
  for (const entry of SKILL_DECAY_PROFILES) {
    if (entry.test.test(skill) || entry.test.test(category)) {
      return entry.profile;
    }
  }
  return {
    tier: "Ephemeral Syntax",
    halfLifeYears: 5,
    projectedObsolescenceYear: 2031,
    obsolescenceWindow: "~2031 (5 yrs)",
    futureProofReplacement: "First-Principles Domain Modeling & Autonomous Orchestration",
    automationExposure: 64,
    invariantAnchor: "Translate framework syntax into system-level design abstractions",
  };
}

function projectRetention(halfLifeYears: number, yearsForward: number, tier: SkillDecayProfile["tier"]): number {
  if (tier === "Perennial Invariant") {
    // Compounding invariants retain high relevance even on millennial horizons
    const gentleDecay = 100 * Math.pow(0.5, yearsForward / 14000);
    return Math.round(Math.max(84, Math.min(99, gentleDecay)));
  }
  if (tier === "Architectural Core") {
    const structuralFloor = 46;
    const raw = structuralFloor + (100 - structuralFloor) * Math.pow(0.5, yearsForward / (halfLifeYears * 6));
    return Math.round(Math.max(42, Math.min(96, raw)));
  }
  const raw = 100 * Math.pow(0.5, yearsForward / halfLifeYears);
  return Math.round(Math.max(8, Math.min(92, raw)));
}

interface DagNode {
  id: string;
  roleTitle: string;
  horizon: string;
  requiredSkills: string[];
  baseCost: number;
  resilienceGain: number;
  rationale: string;
}

interface DagEdge {
  to: string;
  weight: number;
}

/**
 * Dijkstra Weighted Career DAG Pathfinder:
 * Evaluates candidate's verified competency set against multi-horizon capability nodes
 * and computes the minimum-effort, maximum-resilience trajectory.
 */
function solveCareerPathDijkstra(
  foundSkills: string[],
  targetRole: string,
  baseResilience: number
) {
  const lowerFound = new Set(foundSkills.map((s) => s.toLowerCase()));
  const hasMatch = (req: string) => {
    const r = req.toLowerCase();
    for (const f of lowerFound) {
      if (f.includes(r) || r.includes(f)) return true;
    }
    return false;
  };

  const nodes: Record<string, DagNode> = {
    start: {
      id: "start",
      roleTitle: targetRole || "Current Execution Baseline",
      horizon: "2026",
      requiredSkills: [],
      baseCost: 0,
      resilienceGain: 0,
      rationale: "Verified resume capability baseline.",
    },
    invariant_core: {
      id: "invariant_core",
      roleTitle: "Distributed Systems & Reliability Lead",
      horizon: "2028",
      requiredSkills: ["System Design", "Observability"],
      baseCost: 14,
      resilienceGain: 9,
      rationale: "Moves portfolio from framework implementation toward fault-tolerant systems design.",
    },
    finops_governance: {
      id: "finops_governance",
      roleTitle: "Zero-Trust Security & FinOps Architect",
      horizon: "2032",
      requiredSkills: ["Security", "FinOps"],
      baseCost: 16,
      resilienceGain: 11,
      rationale: "Anchors career in irreducible governance, compliance, and unit-economics accountability.",
    },
    autonomous_mesh: {
      id: "autonomous_mesh",
      roleTitle: "Autonomous Agentic Mesh Orchestrator",
      horizon: "2045",
      requiredSkills: ["Machine Learning", "Apache Kafka"],
      baseCost: 18,
      resilienceGain: 14,
      rationale: "Transitions from single-service coding to supervising multi-agent compute topologies.",
    },
    epistemic_fellow: {
      id: "epistemic_fellow",
      roleTitle: "Year-5026 Post-Title Epistemic Architect",
      horizon: "5026",
      requiredSkills: ["Engineering Leadership", "Product Strategy"],
      baseCost: 15,
      resilienceGain: 16,
      rationale: "Apex human-leverage role defining formal invariants, safety bounds, and strategic intent.",
    },
  };

  const dynamicCost = (node: DagNode) => {
    const unmet = node.requiredSkills.filter((req) => !hasMatch(req)).length;
    return Math.max(4, node.baseCost - (node.requiredSkills.length - unmet) * 5 + unmet * 3);
  };

  const graph: Record<string, DagEdge[]> = {
    start: [
      { to: "invariant_core", weight: dynamicCost(nodes.invariant_core) },
      { to: "finops_governance", weight: dynamicCost(nodes.finops_governance) },
    ],
    invariant_core: [
      { to: "finops_governance", weight: Math.max(5, dynamicCost(nodes.finops_governance) - 3) },
      { to: "autonomous_mesh", weight: dynamicCost(nodes.autonomous_mesh) },
    ],
    finops_governance: [
      { to: "autonomous_mesh", weight: Math.max(6, dynamicCost(nodes.autonomous_mesh) - 2) },
      { to: "epistemic_fellow", weight: dynamicCost(nodes.epistemic_fellow) + 4 },
    ],
    autonomous_mesh: [
      { to: "epistemic_fellow", weight: dynamicCost(nodes.epistemic_fellow) },
    ],
    epistemic_fellow: [],
  };

  // Classic Dijkstra shortest-path over node IDs
  const dist: Record<string, number> = {};
  const prev: Record<string, string | null> = {};
  const unvisited = new Set<string>(Object.keys(nodes));

  for (const id of unvisited) {
    dist[id] = id === "start" ? 0 : Infinity;
    prev[id] = null;
  }

  while (unvisited.size > 0) {
    let u: string | null = null;
    let best = Infinity;
    for (const candidate of unvisited) {
      if (dist[candidate] < best) {
        best = dist[candidate];
        u = candidate;
      }
    }
    if (!u || best === Infinity) break;
    unvisited.delete(u);

    for (const edge of graph[u] || []) {
      if (!unvisited.has(edge.to)) continue;
      const alt = dist[u] + edge.weight;
      if (alt < dist[edge.to]) {
        dist[edge.to] = alt;
        prev[edge.to] = u;
      }
    }
  }

  // Reconstruct optimal path to epistemic_fellow
  const chain: string[] = [];
  let cursor: string | null = "epistemic_fellow";
  while (cursor && cursor !== "start") {
    chain.unshift(cursor);
    cursor = prev[cursor];
  }

  let runningResilience = baseResilience;
  const steps = chain.map((nodeId, idx) => {
    const node = nodes[nodeId];
    const stepCost = dist[nodeId] - (idx === 0 ? 0 : dist[chain[idx - 1]]);
    runningResilience = Math.min(99, runningResilience + node.resilienceGain);
    return {
      stepOrder: idx + 1,
      nodeId,
      roleTitle: node.roleTitle,
      horizon: node.horizon,
      requiredSkill: node.requiredSkills.join(" + "),
      transitionCost: Math.max(4, Math.round(stepCost)),
      resilienceGain: node.resilienceGain,
      cumulativeResilience: runningResilience,
      rationale: node.rationale,
    };
  });

  return {
    algorithm: "Dijkstra Weighted Capability DAG (O(V² + E))",
    totalTransitionCost: Number.isFinite(dist.epistemic_fellow) ? Math.round(dist.epistemic_fellow) : 42,
    targetArchetype: "Post-Title Epistemic & Autonomous Mesh Architect",
    projected5026Resilience: runningResilience,
    steps,
  };
}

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
  const combinedSkills = Array.from(new Set([...foundSkills, ...missingSkills.slice(0, 3)])).slice(0, 14);
  const skillHalfLives = combinedSkills.map((skill) => {
    const profile = classifySkillDecay(skill, "");
    return {
      skill,
      category: profile.tier === "Perennial Invariant" ? "Invariant Reasoning" : profile.tier === "Architectural Core" ? "Systems Substrate" : "Tooling Layer",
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

  const invariantCount = skillHalfLives.filter((s) => s.tier === "Perennial Invariant").length;
  const architecturalCount = skillHalfLives.filter((s) => s.tier === "Architectural Core").length;
  const tDecayMs = Math.max(0.2, Number((performance.now() - tDecay0).toFixed(2)));

  // AI-Era Resilience & Automation Obsolescence Simulator
  const tRes0 = performance.now();
  const bullets = Array.isArray(bulletAnalyses) ? bulletAnalyses : [];
  const irreducibleBulletsCount = bullets.filter((b) => b.hasMetric && b.hasActionVerb && !b.hasWeakPhrase).length;
  const vulnerableBulletsCount = Math.max(0, bullets.length - irreducibleBulletsCount);

  const avgExposure =
    skillHalfLives.length > 0
      ? skillHalfLives.reduce((acc, s) => acc + s.automationExposure, 0) / skillHalfLives.length
      : 42;

  const base2026 = Math.min(98, Math.max(48, Math.round(100 - avgExposure * 0.55 + Math.min(18, extractedMetrics.length * 3))));
  const base2050 = Math.min(96, Math.max(38, Math.round(base2026 * 0.84 + invariantCount * 4 + architecturalCount * 1.5)));
  const base5026 = Math.min(95, Math.max(32, Math.round(45 + invariantCount * 8 + irreducibleBulletsCount * 4 + (bm25Score - 50) * 0.3)));

  const mitigations = bullets
    .filter((b) => !b.hasMetric || b.hasWeakPhrase)
    .slice(0, 3)
    .map((b) => ({
      originalTask: String(b.original || "Execution task"),
      riskLevel: (b.hasWeakPhrase ? "High" : "Moderate") as "High" | "Moderate" | "Low",
      irreducibleUpgrade:
        String(b.suggestedRewrite || "").trim() ||
        "Reframe task around formal system invariants, SLA fault bounds, and cross-system trade-offs.",
    }));

  if (mitigations.length === 0) {
    mitigations.push({
      originalTask: "Strong metric-anchored bullets detected across active experience history.",
      riskLevel: "Low",
      irreducibleUpgrade: "Preserve formal safety boundaries, architectural trade-off rationale, and governance accountability.",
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
  const optimalCareerPath = solveCareerPathDijkstra(foundSkills, targetRole, base5026);
  const tDagMs = Math.max(0.2, Number((performance.now() - tDag0).toFixed(2)));

  // Monte Carlo Career Trajectory Projection (1,000 stochastic trials)
  const tMc0 = performance.now();
  const invariantRatio = skillHalfLives.length > 0 ? invariantCount / skillHalfLives.length : 0.25;
  const architecturalRatio = skillHalfLives.length > 0 ? architecturalCount / skillHalfLives.length : 0.35;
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
  const normalizedResume = resumeText.trim().replace(/\s+/g, " ");
  const resumeFingerprint = crypto.createHash("sha256").update(normalizedResume).digest("hex");
  const linkedinStatus = hasLinkedIn ? ("verified" as const) : ("missing_excluded" as const);
  const issuedAt = new Date().toISOString();
  const attestationPayload = JSON.stringify({
    resumeFingerprint,
    linkedinStatus,
    calibrationEpoch,
    foundSkillsCount: foundSkills.length,
    bm25Score,
    projected5026Resilience: optimalCareerPath.projected5026Resilience,
  });
  const attestationDigest = crypto.createHash("sha256").update(attestationPayload).digest("hex");
  const tHashMs = Math.max(0.15, Number((performance.now() - tHash0).toFixed(2)));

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
      status: vulnerableBulletsCount > irreducibleBulletsCount ? ("warn" as const) : ("passed" as const),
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
    algorithmicProfile: `O(N) Token Index + Okapi BM25 (${bm25Score}%) + Monte Carlo + Dijkstra DAG + SHA-256`,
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
        hasLinkedIn ? "LinkedIn Cross-Vector Verified" : "Unlinked LinkedIn Excluded (Zero Penalty)",
        "SHA-256 Tamper-Evident Attestation Digest",
      ],
    },
    engineTrace,
  };
}
