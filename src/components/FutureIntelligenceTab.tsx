import React, { useMemo, useState } from "react";
import {
  ArrowRight,
  Download,
  GitBranch,
  KeyRound,
  Layers,
  Lock,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import type {
  AnalysisResult,
  CareerMonteCarloData,
  FutureIntelligenceData,
  SkillHalfLifeNode,
} from "../types";
import { runCareerMonteCarloSimulation } from "../utils/monteCarloClient";
import {
  clampPct,
  computeClientSha256Digest,
  downloadVerificationProofJson,
  synthesizeClientFallback,
} from "../utils/futureIntelligenceHelpers";
import {
  FutureSkillTopologySection,
  type SkillTierFilter,
} from "./FutureSkillTopologySection";
import {
  FutureMonteCarloPanel,
  FutureResilienceSimulatorPanel,
  type ResilienceHorizonYear,
  type SimulationTrialsCount,
} from "./FutureSimulationPanels";

interface FutureIntelligenceTabProps {
  result: AnalysisResult;
  onOpenTraceDrawer: () => void;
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

  const [selectedHorizon, setSelectedHorizon] = useState<ResilienceHorizonYear>(5026);
  const [skillTierFilter, setSkillTierFilter] = useState<SkillTierFilter>("all");
  const [selectedSkillNode, setSelectedSkillNode] = useState<SkillHalfLifeNode | null>(
    () => futureData.skillHalfLives?.[0] || null
  );
  const [growthRatePct, setGrowthRatePct] = useState<number>(
    () => futureData.monteCarloProjection?.annualSkillGrowthPct ?? 14
  );
  const [trialsCount, setTrialsCount] = useState<SimulationTrialsCount>(1000);
  const [localDigest, setLocalDigest] = useState<string | null>(null);
  const [isVerifyingCrypto, setIsVerifyingCrypto] = useState(false);

  const activeHorizonReport = useMemo(() => {
    return (
      futureData.resilienceHorizons.find((h) => h.horizonYear === selectedHorizon) ||
      futureData.resilienceHorizons[futureData.resilienceHorizons.length - 1]
    );
  }, [futureData.resilienceHorizons, selectedHorizon]);

  const filteredHalfLives = useMemo(() => {
    return (futureData.skillHalfLives || []).filter((item) => {
      if (skillTierFilter === "at-risk") return item.tier !== "Perennial Invariant";
      if (skillTierFilter === "invariant") return item.tier === "Perennial Invariant";
      return true;
    });
  }, [futureData.skillHalfLives, skillTierFilter]);

  const topNodes = useMemo(
    () => futureData.skillHalfLives.slice(0, 7),
    [futureData.skillHalfLives]
  );

  // Live interactive Monte Carlo Career Trajectory Projection
  const monteCarlo = useMemo<CareerMonteCarloData>(() => {
    if (
      futureData.monteCarloProjection &&
      growthRatePct === futureData.monteCarloProjection.annualSkillGrowthPct &&
      trialsCount === futureData.monteCarloProjection.trialsCount
    ) {
      return futureData.monteCarloProjection;
    }
    const totalSkills = Math.max(1, futureData.skillHalfLives.length);
    const invCount = futureData.skillHalfLives.filter(
      (s) => s.tier === "Perennial Invariant"
    ).length;
    const archCount = futureData.skillHalfLives.filter(
      (s) => s.tier === "Architectural Core"
    ).length;
    return runCareerMonteCarloSimulation({
      baseScore: clampPct(result.overallScore || 75),
      invariantRatio: invCount / totalSkills,
      architecturalRatio: archCount / totalSkills,
      annualSkillGrowthPct: growthRatePct,
      targetRole: result.careerPath?.topRole || "Systems Architect",
      missingCount: result.missingSkills?.length ?? result.skillGapReport?.length ?? 2,
      trialsCount,
    });
  }, [futureData, growthRatePct, trialsCount, result]);

  const verifyWithWebCrypto = async () => {
    setIsVerifyingCrypto(true);
    try {
      const hex = await computeClientSha256Digest(result, futureData);
      setLocalDigest(hex);
    } catch {
      setLocalDigest("Web Crypto API unavailable in this browser context");
    } finally {
      setIsVerifyingCrypto(false);
    }
  };

  const handleDownloadProof = () => {
    downloadVerificationProofJson(result, futureData, monteCarlo, localDigest);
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
              3,000-Year Capability Resilience & Trajectory Lab
            </h2>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 max-w-3xl leading-relaxed">
              Projects when current technologies reach obsolescence with future-proof replacements, runs a 1,000-trial Monte Carlo career trajectory simulation, solves the lowest-cost Dijkstra DAG, and seals audit integrity via SHA-256.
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
              onClick={handleDownloadProof}
              className="px-4 py-2.5 rounded-xl bg-[#4c1d95] hover:bg-[#7e22ce] text-white text-xs font-bold flex items-center gap-2 transition-colors duration-150 cursor-pointer whitespace-nowrap shadow-sm"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Proof JSON</span>
            </button>
          </div>
        </div>
      </div>

      {/* 1. Neural Capability Graph & Skill Half-Life Forecast */}
      <FutureSkillTopologySection
        topNodes={topNodes}
        filteredHalfLives={filteredHalfLives}
        selectedSkillNode={selectedSkillNode}
        skillTierFilter={skillTierFilter}
        onSelectSkillNode={setSelectedSkillNode}
        onChangeTierFilter={setSkillTierFilter}
      />

      {/* 2. Career Trajectory Projection (Monte Carlo Simulation) */}
      <FutureMonteCarloPanel
        monteCarlo={monteCarlo}
        growthRatePct={growthRatePct}
        trialsCount={trialsCount}
        onChangeGrowthRatePct={setGrowthRatePct}
        onChangeTrialsCount={setTrialsCount}
      />

      {/* 3. AI-Era Resilience & Automation Obsolescence Simulator */}
      <FutureResilienceSimulatorPanel
        selectedHorizon={selectedHorizon}
        activeHorizonReport={activeHorizonReport}
        onSelectHorizon={setSelectedHorizon}
      />

      {/* 4. Multi-Horizon Career Pathfinding Optimizer (Dijkstra DAG) */}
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
              5026 Resilience: {clampPct(futureData.optimalCareerPath.projected5026Resilience)}%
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
                  {clampPct(step.cumulativeResilience)}%
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 5. Cryptographic Skill Verification & Audit Trail */}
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
