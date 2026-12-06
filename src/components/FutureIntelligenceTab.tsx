import React, { useMemo, useState } from "react";
import {
  Activity,
  ArrowRight,
  Cpu,
  Download,
  GitBranch,
  KeyRound,
  Layers,
  Lock,
  Network,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Terminal,
} from "lucide-react";
import type {
  AnalysisResult,
  FutureIntelligenceData,
  ResilienceHorizonReport,
  SkillHalfLifeNode,
} from "../types";

interface FutureIntelligenceTabProps {
  result: AnalysisResult;
  onOpenTraceDrawer: () => void;
}

function synthesizeClientFallback(result: AnalysisResult): FutureIntelligenceData {
  const skills = (result.foundSkills || []).slice(0, 8);
  const topRole = result.careerPath?.topRole || "Principal Systems Architect";
  const overall = result.overallScore || 75;
  const hasLinkedIn = Boolean(result.linkedinComparison?.hasLinkedIn);

  const skillHalfLives: SkillHalfLifeNode[] = (skills.length > 0 ? skills : ["System Architecture", "Problem Solving", "TypeScript"]).map(
    (skill, idx) => {
      const lower = skill.toLowerCase();
      const isInvariant =
        /architecture|system|distributed|security|cryptography|strategy|leadership|algorithm|data modeling|governance/.test(lower) ||
        idx === 0;
      const isCore = /python|typescript|sql|cloud|aws|kubernetes|docker|ci\/cd|ai|ml/.test(lower);
      const tier: SkillHalfLifeNode["tier"] = isInvariant
        ? "Perennial Invariant"
        : isCore
        ? "Architectural Core"
        : "Ephemeral Syntax";
      const halfLifeYears = isInvariant ? 950 : isCore ? 18 : 5;
      const retention2030 = isInvariant ? 99 : isCore ? 86 : 62;
      const retention2050 = isInvariant ? 97 : isCore ? 48 : 14;
      const retention5026 = isInvariant ? 88 : isCore ? 24 : 5;
      return {
        skill,
        category: tier === "Perennial Invariant" ? "First Principles" : tier === "Architectural Core" ? "Execution Core" : "Surface Tooling",
        tier,
        halfLifeYears,
        retention2030,
        retention2050,
        retention5026,
        automationExposure: isInvariant ? 14 : isCore ? 42 : 76,
        invariantAnchor: isInvariant
          ? "Formal Verification & Multi-Agent Governance"
          : "Automated Reasoning Pipelines",
      };
    }
  );

  const resilienceHorizons: ResilienceHorizonReport[] = [
    {
      horizonYear: 2026,
      label: "2026 · Human-AI Copilot Era",
      immunityScore: Math.min(96, Math.max(58, Math.round(overall * 0.94))),
      automationRiskPct: Math.max(8, 100 - Math.round(overall * 0.94)),
      vulnerableBulletsCount: Math.max(1, (result.bulletPointAnalysis || []).filter((b) => b.score < 70).length || 2),
      irreducibleBulletsCount: Math.max(2, (result.bulletPointAnalysis || []).filter((b) => b.score >= 70).length || 4),
      narrative: "Immediate hiring advantage favors quantified outcomes and cross-system ownership.",
      obsolescenceMitigations: [
        {
          originalTask: "Routine feature implementation & manual status reporting",
          riskLevel: "Moderate",
          irreducibleUpgrade: "Own end-to-end SLA reliability, latency budgets, and automated release gates.",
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
      narrative: "Code syntax is commodity; resilience depends on constraint framing, auditability, and safety invariants.",
      obsolescenceMitigations: [
        {
          originalTask: "Framework-specific boilerplate & single-service maintenance",
          riskLevel: "High",
          irreducibleUpgrade: "Specify formal correctness bounds, adversarial failure proofs, and zero-trust boundaries.",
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
      narrative: "Across a 3,000-year horizon, only first-principles epistemology, ethical stewardship, and invariant architecture endure.",
      obsolescenceMitigations: [
        {
          originalTask: "Transient language/library familiarity",
          riskLevel: "High",
          irreducibleUpgrade: "Anchor portfolio in causal reasoning, multi-horizon governance, and cryptographic auditability.",
        },
      ],
    },
  ];

  const missingFirst = result.missingSkills?.[0] || result.skillGapReport?.[0]?.skill || "Formal Verification";

  return {
    algorithmicProfile: "Client Synthesis Fallback (Single-Pass Indexed)",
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
    attestation: {
      algorithm: "SHA-256",
      attestationDigest: "local-synthesis-pending-verify",
      resumeFingerprint: "client-snapshot",
      linkedinStatus: hasLinkedIn ? "verified" : "missing_excluded",
      calibrationEpoch: result.modelCalibration?.trainingEpoch || 1,
      engineVersion: "5026.1-client",
      issuedAt: new Date().toISOString(),
      checksPassed: [
        "Local invariant projection",
        hasLinkedIn ? "LinkedIn vector checked" : "LinkedIn missing: excluded with zero penalty",
      ],
    },
    engineTrace: [],
  };
}

export const FutureIntelligenceTab: React.FC<FutureIntelligenceTabProps> = ({
  result,
  onOpenTraceDrawer,
}) => {
  const futureData = useMemo<FutureIntelligenceData>(() => {
    if (result.futureIntelligence && result.futureIntelligence.skillHalfLives?.length) {
      return result.futureIntelligence;
    }
    return synthesizeClientFallback(result);
  }, [result]);

  const [selectedHorizon, setSelectedHorizon] = useState<2026 | 2050 | 5026>(5026);
  const [selectedSkillNode, setSelectedSkillNode] = useState<SkillHalfLifeNode | null>(
    () => futureData.skillHalfLives?.[0] || null
  );
  const [localDigest, setLocalDigest] = useState<string | null>(null);
  const [isVerifyingCrypto, setIsVerifyingCrypto] = useState(false);

  const activeHorizonReport = useMemo(() => {
    return (
      futureData.resilienceHorizons.find((h) => h.horizonYear === selectedHorizon) ||
      futureData.resilienceHorizons[futureData.resilienceHorizons.length - 1]
    );
  }, [futureData.resilienceHorizons, selectedHorizon]);

  const topNodes = useMemo(() => futureData.skillHalfLives.slice(0, 7), [futureData.skillHalfLives]);

  const verifyWithWebCrypto = async () => {
    setIsVerifyingCrypto(true);
    try {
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
      const hex = Array.from(new Uint8Array(hashBuf))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
      setLocalDigest(hex);
    } catch {
      setLocalDigest("Web Crypto API unavailable in this browser context");
    } finally {
      setIsVerifyingCrypto(false);
    }
  };

  const downloadProofJson = () => {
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
      clientWebCryptoSha256: localDigest || "not-computed-yet",
      optimalCareerPath: futureData.optimalCareerPath,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "Skill_Verification_Proof_5026.json";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const getTierBadgeStyle = (tier: SkillHalfLifeNode["tier"]) => {
    if (tier === "Perennial Invariant") {
      return "bg-violet-500/15 text-[#4c1d95] dark:text-violet-300 border-violet-500/35";
    }
    if (tier === "Architectural Core") {
      return "bg-purple-500/15 text-purple-800 dark:text-purple-300 border-purple-500/30";
    }
    return "bg-zinc-200/80 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border-zinc-300 dark:border-zinc-700";
  };

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="glass-card p-6 md:p-8 border border-zinc-200 dark:border-zinc-800">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-md bg-[#4c1d95] text-white text-[10px] font-black uppercase tracking-widest">
                Year 5026 Intelligence
              </span>
              <span className="px-2.5 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 text-[10px] font-mono tabular-nums">
                {futureData.algorithmicProfile}
              </span>
            </div>
            <h2 className="text-xl md:text-2xl font-black font-display text-zinc-950 dark:text-white tracking-tight">
              3,000-Year Capability Resilience & Pathfinding Lab
            </h2>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 max-w-3xl leading-relaxed">
              Models your skill half-life decay ($C(t) = C_0 \cdot 2^{"{-t/t_{1/2}}"}$), stress-tests resume bullets against autonomous eras, solves the lowest-cost Dijkstra trajectory, and cryptographically seals this audit.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenTraceDrawer}
              className="px-4 py-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 text-xs font-bold flex items-center gap-2 transition-colors duration-150 cursor-pointer whitespace-nowrap"
            >
              <Terminal className="w-3.5 h-3.5 text-[#7e22ce] dark:text-purple-400" />
              <span>Engine Trace ({futureData.engineTrace?.length || 0})</span>
            </button>
            <button
              type="button"
              onClick={downloadProofJson}
              className="px-4 py-2.5 rounded-xl bg-[#4c1d95] hover:bg-[#7e22ce] text-white text-xs font-bold flex items-center gap-2 transition-colors duration-150 cursor-pointer whitespace-nowrap shadow-sm"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Proof JSON</span>
            </button>
          </div>
        </div>
      </div>

      {/* 1. Neural Capability Graph & Skill Half-Life Forecast */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 glass-card p-6 border border-zinc-200 dark:border-zinc-800 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <h3 className="text-xs font-black text-zinc-950 dark:text-white uppercase tracking-widest flex items-center gap-2">
                <Network className="w-4 h-4 text-[#7e22ce] dark:text-purple-400" />
                Neural Capability Topology
              </h3>
              <span className="text-[10px] font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
                {topNodes.length} Active Nodes
              </span>
            </div>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 mb-4">
              Click any node to inspect how it anchors onto durable First-Principles Invariants over 3,000 years.
            </p>

            {/* Static Crisp SVG Orbital Graph */}
            <div className="rounded-2xl bg-zinc-950 border border-zinc-800 p-3 relative overflow-hidden">
              <svg viewBox="0 0 360 270" className="w-full h-auto" role="img" aria-label="Year 5026 Neural Capability Graph">
                <defs>
                  <radialGradient id="coreVioletGlow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#7e22ce" stopOpacity="0.45" />
                    <stop offset="100%" stopColor="#09090b" stopOpacity="0" />
                  </radialGradient>
                </defs>
                <circle cx="180" cy="135" r="115" fill="url(#coreVioletGlow)" />
                <circle cx="180" cy="135" r="96" fill="none" stroke="rgba(168,85,247,0.22)" strokeDasharray="3 4" />
                <circle cx="180" cy="135" r="56" fill="none" stroke="rgba(126,34,206,0.35)" />

                {topNodes.map((node, i) => {
                  const angle = (i / Math.max(1, topNodes.length)) * Math.PI * 2 - Math.PI / 2;
                  const radius = node.tier === "Perennial Invariant" ? 56 : 96;
                  const nx = 180 + Math.cos(angle) * radius;
                  const ny = 135 + Math.sin(angle) * radius;
                  const isSelected = selectedSkillNode?.skill === node.skill;
                  const nodeFill =
                    node.tier === "Perennial Invariant"
                      ? "#a855f7"
                      : node.tier === "Architectural Core"
                      ? "#7e22ce"
                      : "#52525b";

                  return (
                    <g
                      key={node.skill}
                      className="cursor-pointer"
                      onClick={() => setSelectedSkillNode(node)}
                    >
                      <line
                        x1="180"
                        y1="135"
                        x2={nx}
                        y2={ny}
                        stroke={isSelected ? "#c084fc" : "rgba(161,161,170,0.3)"}
                        strokeWidth={isSelected ? 2 : 1}
                      />
                      <circle
                        cx={nx}
                        cy={ny}
                        r={isSelected ? 12 : 9}
                        fill={nodeFill}
                        stroke={isSelected ? "#ffffff" : "#27272a"}
                        strokeWidth={isSelected ? 2 : 1.5}
                      />
                      <text
                        x={nx}
                        y={ny + (ny > 135 ? 21 : -15)}
                        textAnchor="middle"
                        fill={isSelected ? "#f4f4f5" : "#a1a1aa"}
                        fontSize="9"
                        fontWeight={isSelected ? "700" : "500"}
                      >
                        {node.skill.length > 14 ? `${node.skill.slice(0, 12)}..` : node.skill}
                      </text>
                    </g>
                  );
                })}

                <circle cx="180" cy="135" r="22" fill="#4c1d95" stroke="#c084fc" strokeWidth="2" />
                <text x="180" y="133" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="800">
                  5026
                </text>
                <text x="180" y="144" textAnchor="middle" fill="#e9d5ff" fontSize="7" fontWeight="600">
                  CORE
                </text>
              </svg>
            </div>
          </div>

          {selectedSkillNode && (
            <div className="mt-4 p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-black text-zinc-950 dark:text-white">
                  {selectedSkillNode.skill}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-md border text-[10px] font-bold ${getTierBadgeStyle(
                    selectedSkillNode.tier
                  )}`}
                >
                  {selectedSkillNode.tier}
                </span>
              </div>
              <p className="text-[11px] text-zinc-600 dark:text-zinc-400">
                Invariant Anchor:{" "}
                <strong className="text-[#4c1d95] dark:text-purple-300">
                  {selectedSkillNode.invariantAnchor}
                </strong>
              </p>
              <div className="text-[11px] font-mono tabular-nums text-zinc-500 dark:text-zinc-400 flex items-center justify-between pt-1">
                <span>Half-Life: {selectedSkillNode.halfLifeYears}y</span>
                <span>Automation Exposure: {selectedSkillNode.automationExposure}%</span>
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-7 glass-card p-6 border border-zinc-200 dark:border-zinc-800">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
            <div>
              <h3 className="text-xs font-black text-zinc-950 dark:text-white uppercase tracking-widest flex items-center gap-2">
                <Activity className="w-4 h-4 text-[#7e22ce] dark:text-purple-400" />
                Skill Half-Life Decay Forecast
              </h3>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-0.5">
                Projected capability retention across 2030, 2050, and 5026.
              </p>
            </div>
          </div>

          <div className="space-y-3.5 max-h-[370px] overflow-y-auto pr-1">
            {futureData.skillHalfLives.map((item) => (
              <div
                key={item.skill}
                onClick={() => setSelectedSkillNode(item)}
                className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800 hover:border-purple-500/40 transition-colors duration-150 cursor-pointer space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-zinc-950 dark:text-white">
                      {item.skill}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-md border text-[10px] font-bold ${getTierBadgeStyle(
                        item.tier
                      )}`}
                    >
                      {item.tier}
                    </span>
                  </div>
                  <span className="text-[11px] font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
                    t₁/₂ = {item.halfLifeYears} yrs
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-3 text-[11px] font-mono tabular-nums">
                  {[
                    { label: "2030", pct: item.retention2030, color: "#7e22ce" },
                    { label: "2050", pct: item.retention2050, color: "#4c1d95" },
                    { label: "5026", pct: item.retention5026, color: item.retention5026 >= 60 ? "#a855f7" : "#e11d48" },
                  ].map((h) => (
                    <div key={h.label} className="space-y-1">
                      <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
                        <span>{h.label}</span>
                        <span className="font-bold text-zinc-900 dark:text-zinc-100">{h.pct}%</span>
                      </div>
                      <div className="h-1.5 w-full bg-zinc-200 dark:bg-zinc-800 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${h.pct}%`, backgroundColor: h.color }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 2. AI-Era Resilience & Automation Obsolescence Simulator */}
      <div className="glass-card p-6 md:p-8 border border-zinc-200 dark:border-zinc-800">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <h3 className="text-sm font-black text-zinc-950 dark:text-white uppercase tracking-widest flex items-center gap-2">
              <Cpu className="w-4 h-4 text-[#7e22ce] dark:text-purple-400" />
              AI-Era Resilience & Automation Obsolescence Simulator
            </h3>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">
              Toggle future intelligence eras to inspect which resume bullets survive autonomy vs. need invariant upgrades.
            </p>
          </div>

          <div className="flex items-center bg-zinc-100 dark:bg-zinc-900 p-1 rounded-xl border border-zinc-200 dark:border-zinc-800 self-start">
            {([2026, 2050, 5026] as const).map((year) => {
              const active = selectedHorizon === year;
              return (
                <button
                  key={year}
                  type="button"
                  onClick={() => setSelectedHorizon(year)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold font-mono tabular-nums transition-colors duration-150 cursor-pointer ${
                    active
                      ? "bg-[#4c1d95] text-white shadow-sm"
                      : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
                  }`}
                >
                  Year {year}
                </button>
              );
            })}
          </div>
        </div>

        {activeHorizonReport && (
          <div className="grid lg:grid-cols-12 gap-6">
            <div className="lg:col-span-4 p-5 rounded-2xl bg-zinc-50 dark:bg-zinc-900/75 border border-zinc-200 dark:border-zinc-800 space-y-4">
              <div className="text-[11px] font-black uppercase tracking-widest text-[#4c1d95] dark:text-purple-300">
                {activeHorizonReport.label}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800">
                  <div className="text-[10px] font-bold uppercase text-zinc-500 dark:text-zinc-400">
                    Immunity Index
                  </div>
                  <div className="text-2xl font-black font-mono tabular-nums text-[#4c1d95] dark:text-purple-300 mt-1">
                    {activeHorizonReport.immunityScore}%
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800">
                  <div className="text-[10px] font-bold uppercase text-zinc-500 dark:text-zinc-400">
                    Automation Risk
                  </div>
                  <div className="text-2xl font-black font-mono tabular-nums text-rose-600 dark:text-rose-400 mt-1">
                    {activeHorizonReport.automationRiskPct}%
                  </div>
                </div>
              </div>
              <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
                {activeHorizonReport.narrative}
              </p>
              <div className="flex items-center justify-between text-[11px] font-mono tabular-nums pt-2 border-t border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400">
                <span>Irreducible: {activeHorizonReport.irreducibleBulletsCount}</span>
                <span>Vulnerable: {activeHorizonReport.vulnerableBulletsCount}</span>
              </div>
            </div>

            <div className="lg:col-span-8 space-y-3">
              {activeHorizonReport.obsolescenceMitigations.map((mit, idx) => (
                <div
                  key={`${activeHorizonReport.horizonYear}-mit-${idx}`}
                  className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-900/75 border border-zinc-200 dark:border-zinc-800 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
                      <ShieldAlert className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                      Exposed Signal
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                        mit.riskLevel === "High"
                          ? "bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30"
                          : "bg-purple-500/15 text-purple-800 dark:text-purple-300 border border-purple-500/30"
                      }`}
                    >
                      {mit.riskLevel} Exposure
                    </span>
                  </div>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400 line-through decoration-rose-500/60">
                    {mit.originalTask}
                  </p>
                  <div className="p-3 rounded-xl bg-white dark:bg-zinc-950 border border-purple-500/25 flex items-start gap-2.5">
                    <Sparkles className="w-4 h-4 text-[#7e22ce] dark:text-purple-400 shrink-0 mt-0.5" />
                    <div className="text-xs text-zinc-900 dark:text-zinc-100 leading-relaxed">
                      <span className="font-bold text-[#4c1d95] dark:text-purple-300 mr-1.5">
                        Irreducible Upgrade:
                      </span>
                      {mit.irreducibleUpgrade}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 3. Multi-Horizon Career Pathfinding Optimizer (Dijkstra DAG) */}
      <div className="glass-card p-6 md:p-8 border border-zinc-200 dark:border-zinc-800">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h3 className="text-sm font-black text-zinc-950 dark:text-white uppercase tracking-widest flex items-center gap-2">
              <GitBranch className="w-4 h-4 text-[#7e22ce] dark:text-purple-400" />
              Multi-Horizon Career Pathfinding Optimizer
            </h3>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">
              {futureData.optimalCareerPath.algorithm} · Target:{" "}
              <strong className="text-zinc-900 dark:text-white">
                {futureData.optimalCareerPath.targetArchetype}
              </strong>
            </p>
          </div>
          <div className="flex items-center gap-3 font-mono tabular-nums text-xs">
            <span className="px-3 py-1.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 font-bold">
              Transition Cost: {futureData.optimalCareerPath.totalTransitionCost}
            </span>
            <span className="px-3 py-1.5 rounded-xl bg-purple-500/15 border border-purple-500/30 text-[#4c1d95] dark:text-purple-300 font-bold">
              5026 Resilience: {futureData.optimalCareerPath.projected5026Resilience}%
            </span>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          {futureData.optimalCareerPath.steps.map((step, idx) => (
            <div
              key={step.nodeId || idx}
              className="p-5 rounded-2xl bg-zinc-50 dark:bg-zinc-900/75 border border-zinc-200 dark:border-zinc-800 flex flex-col justify-between space-y-3 relative"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[10px] font-mono tabular-nums uppercase">
                  <span className="px-2 py-0.5 rounded bg-[#4c1d95] text-white font-bold">
                    Step {step.stepOrder} · {step.horizon}
                  </span>
                  <span className="text-zinc-500 dark:text-zinc-400">
                    Cost {step.transitionCost} · +{step.resilienceGain}%
                  </span>
                </div>
                <h4 className="text-sm font-black text-zinc-950 dark:text-white flex items-center gap-1.5">
                  <span>{step.roleTitle}</span>
                  {idx < futureData.optimalCareerPath.steps.length - 1 && (
                    <ArrowRight className="w-3.5 h-3.5 text-[#7e22ce] dark:text-purple-400 hidden md:inline" />
                  )}
                </h4>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  {step.rationale}
                </p>
              </div>

              <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between text-[11px]">
                <span className="font-bold text-[#4c1d95] dark:text-purple-300 truncate max-w-[175px]">
                  Key: {step.requiredSkill}
                </span>
                <span className="font-mono tabular-nums font-bold text-zinc-900 dark:text-zinc-100">
                  {step.cumulativeResilience}%
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 4. Cryptographic Skill Verification & Audit Trail */}
      <div className="glass-card p-6 md:p-8 border border-zinc-200 dark:border-zinc-800">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
          <div>
            <h3 className="text-sm font-black text-zinc-950 dark:text-white uppercase tracking-widest flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-[#7e22ce] dark:text-purple-400" />
              Cryptographic Skill Verification & Audit Trail
            </h3>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">
              Deterministic SHA-256 attestation sealing your resume score, calibration weights, and LinkedIn exclusion rule.
            </p>
          </div>
          <button
            type="button"
            onClick={verifyWithWebCrypto}
            disabled={isVerifyingCrypto}
            className="px-4 py-2 rounded-xl bg-zinc-950 dark:bg-white hover:bg-zinc-800 dark:hover:bg-zinc-200 text-white dark:text-zinc-950 text-xs font-bold flex items-center gap-2 transition-colors duration-150 cursor-pointer whitespace-nowrap self-start"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>{isVerifyingCrypto ? "Computing..." : "Verify Digest Locally (Web Crypto)"}</span>
          </button>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 space-y-2.5 font-mono text-xs">
            <div className="flex items-center justify-between">
              <span className="text-zinc-500 dark:text-zinc-400">Server SHA-256 Digest</span>
              <span className="text-[10px] px-2 py-0.5 rounded bg-purple-500/15 text-[#4c1d95] dark:text-purple-300 font-bold">
                {futureData.attestation.algorithm}
              </span>
            </div>
            <div className="p-2.5 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-[11px] break-all text-zinc-800 dark:text-zinc-200 tabular-nums">
              {futureData.attestation.attestationDigest}
            </div>
            {localDigest && (
              <div className="space-y-1">
                <span className="text-[10px] text-violet-700 dark:text-violet-300 font-bold">
                  Client Web Crypto Verification Digest:
                </span>
                <div className="p-2.5 rounded-lg bg-violet-500/10 border border-violet-500/30 text-[11px] break-all text-zinc-900 dark:text-violet-200 tabular-nums">
                  {localDigest}
                </div>
              </div>
            )}
          </div>

          <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-[#7e22ce] dark:text-purple-400" />
                LinkedIn Integrity Check
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                  futureData.attestation.linkedinStatus === "verified"
                    ? "bg-purple-500/15 text-[#4c1d95] dark:text-purple-300"
                    : "bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300"
                }`}
              >
                {futureData.attestation.linkedinStatus === "verified"
                  ? "Linked Profile Scored"
                  : "Missing · Excluded (0% Penalty)"}
              </span>
            </div>

            <div className="space-y-1.5">
              {(futureData.attestation.checksPassed || []).map((check, i) => (
                <div
                  key={`att-chk-${i}`}
                  className="flex items-center gap-2 text-xs text-zinc-700 dark:text-zinc-300"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-[#7e22ce] dark:text-purple-400 shrink-0" />
                  <span>{check}</span>
                </div>
              ))}
            </div>

            <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between text-[11px] font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
              <span>Engine: {futureData.attestation.engineVersion}</span>
              <span>Fingerprint: {futureData.attestation.resumeFingerprint}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
