export interface SkillDecayProfile {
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
      futureProofReplacement:
        "Formal Safety Invariants & Multi-Agent Governance Contracts",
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
      futureProofReplacement:
        "Causal Knowledge Graphs & Provable Verification Pipelines",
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
      futureProofReplacement:
        "Autonomous Intent-Driven Mesh & Immutable Compute Fabrics",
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
      futureProofReplacement:
        "Declarative Constraint Graphs & Epistemic UI State Synthesis",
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
      futureProofReplacement:
        "Zero-Trust Capability Protocols & Autonomous Service Meshes",
      automationExposure: 61,
      invariantAnchor: "Distributed Protocol Boundaries & Concurrency Safety",
    },
  },
];

export function classifySkillDecay(
  skill: string,
  category: string
): SkillDecayProfile {
  const safeSkill = String(skill ?? "");
  const safeCategory = String(category ?? "");
  for (const entry of SKILL_DECAY_PROFILES) {
    if (entry.test.test(safeSkill) || entry.test.test(safeCategory)) {
      return entry.profile;
    }
  }
  return {
    tier: "Ephemeral Syntax",
    halfLifeYears: 5,
    projectedObsolescenceYear: 2031,
    obsolescenceWindow: "~2031 (5 yrs)",
    futureProofReplacement:
      "First-Principles Domain Modeling & Autonomous Orchestration",
    automationExposure: 64,
    invariantAnchor:
      "Translate framework syntax into system-level design abstractions",
  };
}

export function projectRetention(
  halfLifeYears: number,
  yearsForward: number,
  tier: SkillDecayProfile["tier"]
): number {
  const safeHalfLife =
    Number.isFinite(halfLifeYears) && halfLifeYears > 0 ? halfLifeYears : 5;
  const safeYears =
    Number.isFinite(yearsForward) && yearsForward >= 0 ? yearsForward : 0;

  if (tier === "Perennial Invariant") {
    const gentleDecay = 100 * Math.pow(0.5, safeYears / 14000);
    return Math.round(Math.max(84, Math.min(99, gentleDecay)));
  }
  if (tier === "Architectural Core") {
    const structuralFloor = 46;
    const raw =
      structuralFloor +
      (100 - structuralFloor) * Math.pow(0.5, safeYears / (safeHalfLife * 6));
    return Math.round(Math.max(42, Math.min(96, raw)));
  }
  const raw = 100 * Math.pow(0.5, safeYears / safeHalfLife);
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
export function solveCareerPathDijkstra(
  foundSkills: string[],
  targetRole: string,
  baseResilience: number
) {
  const safeFoundSkills = Array.isArray(foundSkills) ? foundSkills : [];
  const lowerFound = new Set(
    safeFoundSkills.map((s) => String(s ?? "").toLowerCase())
  );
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
      rationale:
        "Moves portfolio from framework implementation toward fault-tolerant systems design.",
    },
    finops_governance: {
      id: "finops_governance",
      roleTitle: "Zero-Trust Security & FinOps Architect",
      horizon: "2032",
      requiredSkills: ["Security", "FinOps"],
      baseCost: 16,
      resilienceGain: 11,
      rationale:
        "Anchors career in irreducible governance, compliance, and unit-economics accountability.",
    },
    autonomous_mesh: {
      id: "autonomous_mesh",
      roleTitle: "Autonomous Agentic Mesh Orchestrator",
      horizon: "2045",
      requiredSkills: ["Machine Learning", "Apache Kafka"],
      baseCost: 18,
      resilienceGain: 14,
      rationale:
        "Transitions from single-service coding to supervising multi-agent compute topologies.",
    },
    epistemic_fellow: {
      id: "epistemic_fellow",
      roleTitle: "Year-5026 Post-Title Epistemic Architect",
      horizon: "5026",
      requiredSkills: ["Engineering Leadership", "Product Strategy"],
      baseCost: 15,
      resilienceGain: 16,
      rationale:
        "Apex human-leverage role defining formal invariants, safety bounds, and strategic intent.",
    },
  };

  const dynamicCost = (node: DagNode) => {
    const unmet = node.requiredSkills.filter((req) => !hasMatch(req)).length;
    return Math.max(
      4,
      node.baseCost - (node.requiredSkills.length - unmet) * 5 + unmet * 3
    );
  };

  const graph: Record<string, DagEdge[]> = {
    start: [
      { to: "invariant_core", weight: dynamicCost(nodes.invariant_core) },
      { to: "finops_governance", weight: dynamicCost(nodes.finops_governance) },
    ],
    invariant_core: [
      {
        to: "finops_governance",
        weight: Math.max(5, dynamicCost(nodes.finops_governance) - 3),
      },
      { to: "autonomous_mesh", weight: dynamicCost(nodes.autonomous_mesh) },
    ],
    finops_governance: [
      {
        to: "autonomous_mesh",
        weight: Math.max(6, dynamicCost(nodes.autonomous_mesh) - 2),
      },
      {
        to: "epistemic_fellow",
        weight: dynamicCost(nodes.epistemic_fellow) + 4,
      },
    ],
    autonomous_mesh: [
      { to: "epistemic_fellow", weight: dynamicCost(nodes.epistemic_fellow) },
    ],
    epistemic_fellow: [],
  };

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

  const chain: string[] = [];
  let cursor: string | null = "epistemic_fellow";
  while (cursor && cursor !== "start") {
    chain.unshift(cursor);
    cursor = prev[cursor];
  }

  let runningResilience = Number.isFinite(baseResilience) ? baseResilience : 50;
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
    totalTransitionCost: Number.isFinite(dist.epistemic_fellow)
      ? Math.round(dist.epistemic_fellow)
      : 42,
    targetArchetype: "Post-Title Epistemic & Autonomous Mesh Architect",
    projected5026Resilience: runningResilience,
    steps,
  };
}
