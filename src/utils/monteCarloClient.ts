import type {
  CareerMonteCarloData,
  MonteCarloRoleForecast,
  MonteCarloTimepoint,
} from "../types";

/**
 * Fast seeded PRNG (Mulberry32) + Box-Muller Gaussian variates for reproducible
 * stochastic Monte Carlo trajectory simulation without UI thread lag.
 */
function createSeededRng(seedStr: string) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return function nextFloat(): number {
    h += 0x6d2b79f5;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function sampleStandardNormal(rng: () => number): number {
  const u1 = Math.max(1e-7, rng());
  const u2 = rng();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.min(
    sorted.length - 1,
    Math.max(0, Math.floor((sorted.length - 1) * p))
  );
  return Math.round(sorted[idx]);
}

export function runCareerMonteCarloSimulation(params: {
  baseScore: number;
  invariantRatio: number;
  architecturalRatio: number;
  annualSkillGrowthPct: number;
  targetRole: string;
  missingCount: number;
  trialsCount?: number;
}): CareerMonteCarloData {
  const {
    baseScore,
    invariantRatio,
    architecturalRatio,
    annualSkillGrowthPct,
    targetRole,
    missingCount,
    trialsCount = 1000,
  } = params;

  const safeFinite = (val: number, fallback: number): number =>
    typeof val === "number" && Number.isFinite(val) ? val : fallback;

  const safeTrials = safeFinite(trialsCount, 1000);
  const safeBase = safeFinite(baseScore, 70);
  const safeInvariantRatio = Math.min(1, Math.max(0, safeFinite(invariantRatio, 0.3)));
  const safeArchitecturalRatio = Math.min(1, Math.max(0, safeFinite(architecturalRatio, 0.25)));
  const safeAnnualGrowthPct = Math.min(100, Math.max(0, safeFinite(annualSkillGrowthPct, 10)));
  const safeMissingCount = Math.min(50, Math.max(0, Math.round(safeFinite(missingCount, 0))));

  const clampedTrials = Math.min(2500, Math.max(200, Math.round(safeTrials)));
  const clampedBase = Math.min(96, Math.max(40, Math.round(safeBase)));
  const rng = createSeededRng(
    `${String(targetRole || "Systems Engineer").slice(0, 80)}|${clampedBase}|${safeAnnualGrowthPct}|${clampedTrials}`
  );

  // Horizon steps: 0y (2026), +2y (2028), +5y (2031), +10y (2036), +25y (2051), +100y (2126), +3000y (5026 proxy regime)
  const checkpoints = [
    { label: "2026", horizonYear: 2026, yearsOut: 0, effectiveSpan: 0 },
    { label: "2028", horizonYear: 2028, yearsOut: 2, effectiveSpan: 2 },
    { label: "2031", horizonYear: 2031, yearsOut: 5, effectiveSpan: 5 },
    { label: "2036", horizonYear: 2036, yearsOut: 10, effectiveSpan: 10 },
    { label: "2051", horizonYear: 2051, yearsOut: 25, effectiveSpan: 18 },
    { label: "5026", horizonYear: 5026, yearsOut: 3000, effectiveSpan: 28 },
  ];

  // Drift & volatility calibrated from Perennial Invariant ratio and upskilling pace
  const growthDrift =
    (safeAnnualGrowthPct - 10) * 0.095 +
    safeInvariantRatio * 1.4 +
    safeArchitecturalRatio * 0.45;
  const obsolescenceDrag = Math.max(0.2, (1 - safeInvariantRatio) * 1.15 + safeMissingCount * 0.14);
  const annualVolatility = Math.max(2.2, 6.4 - safeInvariantRatio * 2.8);

  const buckets: number[][] = checkpoints.map(() => []);
  let reachStaffCount = 0;
  let reachDirectorCount = 0;
  let reachEpistemicCount = 0;

  let staffYearsSum = 0;
  let directorYearsSum = 0;
  let epistemicYearsSum = 0;

  for (let trial = 0; trial < clampedTrials; trial++) {
    let score = clampedBase;
    let staffYear = -1;
    let directorYear = -1;
    let epistemicYear = -1;

    buckets[0].push(score);

    for (let c = 1; c < checkpoints.length; c++) {
      const dt = checkpoints[c].effectiveSpan - checkpoints[c - 1].effectiveSpan;
      const shock = sampleStandardNormal(rng);
      // Rare breakthrough or obsolescence disruption
      const jump = rng() < 0.08 ? (safeInvariantRatio > 0.3 ? 3.2 : -2.6) : 0;

      // Mean-reverting logistic-bounded drift towards capability ceiling
      const headroom = (99 - score) / 45;
      const delta =
        (growthDrift * headroom - obsolescenceDrag * 0.42) * dt +
        annualVolatility * Math.sqrt(dt) * shock * 0.55 +
        jump;

      score = Math.min(99, Math.max(28, score + delta));
      buckets[c].push(score);

      const yr = checkpoints[c].yearsOut === 3000 ? 35 : checkpoints[c].yearsOut;
      if (staffYear === -1 && score >= 82) {
        staffYear = yr;
      }
      if (directorYear === -1 && score >= 89) {
        directorYear = yr;
      }
      if (epistemicYear === -1 && score >= 94) {
        epistemicYear = yr;
      }
    }

    if (staffYear !== -1) {
      reachStaffCount++;
      staffYearsSum += staffYear;
    }
    if (directorYear !== -1) {
      reachDirectorCount++;
      directorYearsSum += directorYear;
    }
    if (epistemicYear !== -1) {
      reachEpistemicCount++;
      epistemicYearsSum += epistemicYear;
    }
  }

  const timepoints: MonteCarloTimepoint[] = checkpoints.map((cp, idx) => {
    const sorted = buckets[idx].sort((a, b) => a - b);
    return {
      label: cp.label,
      horizonYear: cp.horizonYear,
      yearsOut: cp.yearsOut,
      p10Score: percentile(sorted, 0.1),
      p50Score: percentile(sorted, 0.5),
      p90Score: percentile(sorted, 0.9),
    };
  });

  const cleanRole = targetRole || "Systems Engineer";
  const roleAdvancements: MonteCarloRoleForecast[] = [
    {
      roleTitle: `Staff / Lead ${cleanRole}`,
      targetHorizon: "2027–2030",
      probabilityPct: Math.round((reachStaffCount / clampedTrials) * 100),
      medianYearsToReach:
        reachStaffCount > 0 ? Number((staffYearsSum / reachStaffCount).toFixed(1)) : 6.5,
      keyCatalyst: "Quantified XYZ impact bullets + architecture ownership",
    },
    {
      roleTitle: "Principal Autonomous Systems Director",
      targetHorizon: "2031–2040",
      probabilityPct: Math.round((reachDirectorCount / clampedTrials) * 100),
      medianYearsToReach:
        reachDirectorCount > 0 ? Number((directorYearsSum / reachDirectorCount).toFixed(1)) : 12.0,
      keyCatalyst: "Transitioning syntax skills into Zero-Trust & Distributed Systems invariants",
    },
    {
      roleTitle: "Post-Title Epistemic & Governance Fellow",
      targetHorizon: "2050–5026 Horizon",
      probabilityPct: Math.round((reachEpistemicCount / clampedTrials) * 100),
      medianYearsToReach:
        reachEpistemicCount > 0 ? Number((epistemicYearsSum / reachEpistemicCount).toFixed(1)) : 24.0,
      keyCatalyst: "Sustained annual skill compounding into formal verification & causal strategy",
    },
  ];

  const finalMedian = timepoints[timepoints.length - 1]?.p50Score ?? clampedBase;
  const sharpeResilienceRatio = Number(
    ((finalMedian - clampedBase * 0.65) / Math.max(1, annualVolatility * 3)).toFixed(2)
  );

  return {
    trialsCount: clampedTrials,
    annualSkillGrowthPct: safeAnnualGrowthPct,
    volatilityPct: Number(annualVolatility.toFixed(1)),
    sharpeResilienceRatio,
    timepoints,
    roleAdvancements,
    upsideNote:
      safeAnnualGrowthPct >= 15
        ? `At +${safeAnnualGrowthPct}% annual skill compounding, P50 resilience climbs to ${finalMedian}% with strong Principal/Fellow breakout probability.`
        : `At +${safeAnnualGrowthPct}% annual growth, syntax erosion partially offsets experience gains—raising invariant upskilling toward 15%+ improves P50 upside.`,
  };
}
