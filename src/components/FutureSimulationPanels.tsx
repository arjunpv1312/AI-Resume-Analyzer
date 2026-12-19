import React from "react";
import {
  Cpu,
  ShieldAlert,
  Sliders,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { CareerMonteCarloData, ResilienceHorizonReport } from "../types";
import { clampGrowthRatePct, clampPct } from "../utils/futureIntelligenceHelpers";

export type SimulationTrialsCount = 500 | 1000 | 2500;
export type ResilienceHorizonYear = 2026 | 2050 | 5026;

interface FutureMonteCarloPanelProps {
  monteCarlo: CareerMonteCarloData;
  growthRatePct: number;
  trialsCount: SimulationTrialsCount;
  onChangeGrowthRatePct: (value: number) => void;
  onChangeTrialsCount: (count: SimulationTrialsCount) => void;
}

export const FutureMonteCarloPanel: React.FC<FutureMonteCarloPanelProps> = ({
  monteCarlo,
  growthRatePct,
  trialsCount,
  onChangeGrowthRatePct,
  onChangeTrialsCount,
}) => {
  return (
    <div className="glass-card p-6 md:p-8 border border-zinc-200 dark:border-zinc-800">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
        <div>
          <h3 className="text-sm font-black text-zinc-950 dark:text-white uppercase tracking-widest flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-[#7e22ce] dark:text-purple-400" />
            Career Trajectory Projection (Monte Carlo Simulation)
          </h3>
          <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">
            Runs {monteCarlo.trialsCount.toLocaleString()} stochastic paths modeling market volatility, syntax decay, and annual skill growth to forecast P10 / P50 / P90 role advancement.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 bg-zinc-50 dark:bg-zinc-900/85 border border-zinc-200 dark:border-zinc-800 px-4 py-2.5 rounded-2xl">
          <label className="flex items-center gap-2.5 text-xs font-bold text-zinc-700 dark:text-zinc-300">
            <Sliders className="w-3.5 h-3.5 text-[#7e22ce] dark:text-purple-400" />
            <span className="whitespace-nowrap">Skill Growth:</span>
            <input
              type="range"
              min={5}
              max={30}
              step={1}
              value={growthRatePct}
              onChange={(e) => onChangeGrowthRatePct(clampGrowthRatePct(Number(e.target.value)))}
              className="w-24 accent-[#7e22ce] cursor-pointer"
              aria-label="Annual Skill Growth Rate Percentage"
            />
            <span className="font-mono tabular-nums text-[#4c1d95] dark:text-purple-300 w-11 text-right">
              +{growthRatePct}%/yr
            </span>
          </label>

          <div className="flex items-center gap-1 border-l border-zinc-200 dark:border-zinc-800 pl-3 font-mono text-[11px]">
            {([500, 1000, 2500] as const).map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={trialsCount === t}
                onClick={() => onChangeTrialsCount(t)}
                className={`px-2 py-1 rounded-lg font-bold transition-colors duration-150 cursor-pointer tabular-nums ${
                  trialsCount === t
                    ? "bg-[#4c1d95] text-white"
                    : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Fan Chart P10 / P50 / P90 */}
        <div className="lg:col-span-7 p-5 rounded-2xl bg-zinc-50 dark:bg-zinc-900/75 border border-zinc-200 dark:border-zinc-800 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-zinc-900 dark:text-white">
              P10 Conservative · P50 Median · P90 Breakthrough
            </span>
            <div className="flex items-center gap-3 font-mono tabular-nums text-[11px] text-zinc-600 dark:text-zinc-400">
              <span>Volatility: ±{monteCarlo.volatilityPct}%</span>
              <span className="text-[#4c1d95] dark:text-purple-300 font-bold">
                Sharpe Resilience: {monteCarlo.sharpeResilienceRatio}
              </span>
            </div>
          </div>

          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={monteCarlo.timepoints}
                margin={{ top: 10, right: 14, left: -12, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="mcP90Grad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#a855f7" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#a855f7" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="mcP50Grad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#7e22ce" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#4c1d95" stopOpacity={0.05} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(113,113,122,0.18)" />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: "#71717a" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  domain={[20, 100]}
                  tick={{ fontSize: 11, fill: "#71717a" }}
                  axisLine={false}
                  tickLine={false}
                />
                <RechartsTooltip
                  contentStyle={{
                    backgroundColor: "#09090b",
                    borderColor: "#4c1d95",
                    borderRadius: "12px",
                    fontSize: "12px",
                    color: "#f4f4f5",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="p90Score"
                  name="P90 Breakthrough"
                  stroke="#a855f7"
                  strokeWidth={2}
                  fill="url(#mcP90Grad)"
                  isAnimationActive={false}
                />
                <Area
                  type="monotone"
                  dataKey="p50Score"
                  name="P50 Median Path"
                  stroke="#7e22ce"
                  strokeWidth={2.5}
                  fill="url(#mcP50Grad)"
                  isAnimationActive={false}
                />
                <Area
                  type="monotone"
                  dataKey="p10Score"
                  name="P10 Conservative"
                  stroke="#e11d48"
                  strokeWidth={1.5}
                  strokeDasharray="4 4"
                  fill="transparent"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
            {monteCarlo.upsideNote}
          </p>
        </div>

        {/* Probabilistic Role Advancement Cards */}
        <div className="lg:col-span-5 space-y-3">
          {monteCarlo.roleAdvancements.map((forecast, idx) => {
            const pct = clampPct(forecast.probabilityPct);
            return (
              <div
                key={`mc-role-${idx}`}
                className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-900/75 border border-zinc-200 dark:border-zinc-800 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
                      {forecast.targetHorizon} · Median {forecast.medianYearsToReach} yrs
                    </span>
                    <h4 className="text-sm font-black text-zinc-950 dark:text-white mt-0.5">
                      {forecast.roleTitle}
                    </h4>
                  </div>
                  <div className="px-2.5 py-1 rounded-lg bg-[#4c1d95]/15 border border-[#4c1d95]/30 font-mono tabular-nums text-sm font-black text-[#4c1d95] dark:text-purple-300 shrink-0">
                    {pct}%
                  </div>
                </div>

                <div className="h-1.5 w-full bg-zinc-200 dark:bg-zinc-800 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#4c1d95] to-[#a855f7]"
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <p className="text-[11px] text-zinc-600 dark:text-zinc-400 leading-snug">
                  Catalyst: <strong className="text-zinc-900 dark:text-zinc-200">{forecast.keyCatalyst}</strong>
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

interface FutureResilienceSimulatorPanelProps {
  selectedHorizon: ResilienceHorizonYear;
  activeHorizonReport: ResilienceHorizonReport | undefined;
  onSelectHorizon: (year: ResilienceHorizonYear) => void;
}

export const FutureResilienceSimulatorPanel: React.FC<FutureResilienceSimulatorPanelProps> = ({
  selectedHorizon,
  activeHorizonReport,
  onSelectHorizon,
}) => {
  return (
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
                aria-pressed={active}
                onClick={() => onSelectHorizon(year)}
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
                  {clampPct(activeHorizonReport.immunityScore)}%
                </div>
              </div>
              <div className="p-3 rounded-xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800">
                <div className="text-[10px] font-bold uppercase text-zinc-500 dark:text-zinc-400">
                  Automation Risk
                </div>
                <div className="text-2xl font-black font-mono tabular-nums text-rose-600 dark:text-rose-400 mt-1">
                  {clampPct(activeHorizonReport.automationRiskPct)}%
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
  );
};
