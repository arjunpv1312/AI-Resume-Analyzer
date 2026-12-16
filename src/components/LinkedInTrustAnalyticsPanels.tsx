import React from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from "recharts";
import {
  ShieldCheck,
  Award,
  Briefcase,
  GraduationCap,
  Sliders,
  TrendingUp,
  RotateCcw,
  PlusCircle,
} from "lucide-react";
import {
  NormalizedTrustWeights,
  TRUST_WEIGHT_PRESETS,
  TrustTrendStats,
  TrustWeights,
  VerificationAuditEntry,
  VerificationResult,
} from "../utils/linkedinTrustEngine";

interface TrustWeightControlsPanelProps {
  weights: TrustWeights;
  normalizedWeights: NormalizedTrustWeights;
  verificationResult: VerificationResult;
  onSetWeights: (weights: TrustWeights) => void;
  onWeightChange: (key: keyof TrustWeights, value: number) => void;
  onAutoNormalizeWeights: () => void;
  onResetWeights: () => void;
}

export const TrustWeightControlsPanel: React.FC<
  TrustWeightControlsPanelProps
> = ({
  weights,
  normalizedWeights,
  verificationResult,
  onSetWeights,
  onWeightChange,
  onAutoNormalizeWeights,
  onResetWeights,
}) => {
  const factorControls = [
    {
      key: "endorsements" as const,
      label: "Endorsements",
      subtitle: "Skill endorsements & technical competency overlap",
      icon: Award,
      score: verificationResult.endorsementsScore,
      normWeight: normalizedWeights.endorsements,
    },
    {
      key: "workHistory" as const,
      label: "Work History Consistency",
      subtitle: "Company tenure dates & role progression alignment",
      icon: Briefcase,
      score: verificationResult.workHistoryScore,
      normWeight: normalizedWeights.workHistory,
    },
    {
      key: "education" as const,
      label: "Education Verification",
      subtitle: "University degrees, academic credentials & certifications",
      icon: GraduationCap,
      score: verificationResult.educationScore,
      normWeight: normalizedWeights.education,
    },
    {
      key: "identityRole" as const,
      label: "Identity & Role Authenticity",
      subtitle: "Public vanity URL & target title seniority match",
      icon: ShieldCheck,
      score: verificationResult.identityRoleScore,
      normWeight: normalizedWeights.identityRole,
    },
  ];

  return (
    <div className="lg:col-span-6 p-5 rounded-xl bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800 flex flex-col justify-between space-y-4">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-950 dark:text-white flex items-center gap-2">
              <Sliders className="w-4 h-4 text-violet-700 dark:text-violet-400" />
              <span>Trust Factor Weighting Controls</span>
            </h3>
            <p className="text-[11px] text-zinc-600 dark:text-zinc-400 mt-0.5">
              Adjust factor weights to control your Credibility Score.
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onAutoNormalizeWeights}
              className="px-2.5 py-1 rounded-lg bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-[11px] font-semibold text-zinc-700 dark:text-zinc-300 transition-colors cursor-pointer whitespace-nowrap"
            >
              Normalize 100%
            </button>
            <button
              type="button"
              onClick={onResetWeights}
              className="px-2.5 py-1 rounded-lg bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-[11px] font-semibold text-zinc-600 dark:text-zinc-400 transition-colors flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {/* Quick Weighting Presets */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <span className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 mr-1">
            Presets:
          </span>
          {TRUST_WEIGHT_PRESETS.map((preset) => {
            const isCurrent =
              weights.endorsements === preset.w.endorsements &&
              weights.workHistory === preset.w.workHistory &&
              weights.education === preset.w.education &&
              weights.identityRole === preset.w.identityRole;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => onSetWeights(preset.w)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors border cursor-pointer ${
                  isCurrent
                    ? "bg-violet-700 text-white border-violet-700"
                    : "bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white border-zinc-200 dark:border-zinc-800"
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        <div className="space-y-3 pt-2">
          {factorControls.map((item) => {
            const IconComponent = item.icon;
            const rawValue = weights[item.key];
            const contribution = ((item.score * item.normWeight) / 100).toFixed(1);
            return (
              <div
                key={item.key}
                className="p-3 rounded-xl bg-white dark:bg-[#111116] border border-zinc-200 dark:border-zinc-800 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <IconComponent className="w-4 h-4 shrink-0 text-violet-700 dark:text-violet-400" />
                    <div className="truncate">
                      <span className="text-xs font-bold text-zinc-950 dark:text-white block truncate">
                        {item.label}
                      </span>
                      <span className="text-[11px] text-zinc-500 dark:text-zinc-400 block truncate">
                        {item.subtitle}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 font-mono tabular-nums text-right">
                    <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                      <strong className="text-zinc-950 dark:text-white">
                        {item.score}%
                      </strong>
                    </span>
                    <span className="text-zinc-400">·</span>
                    <span className="text-xs font-bold text-violet-700 dark:text-violet-300 min-w-[68px]">
                      {item.normWeight}% Wt
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    aria-label={`${item.label} weight`}
                    value={rawValue}
                    onChange={(e) =>
                      onWeightChange(item.key, Number(e.target.value))
                    }
                    className="w-full h-1.5 bg-zinc-200 dark:bg-zinc-800 rounded-lg cursor-pointer accent-violet-600"
                  />
                  <span className="text-[11px] font-mono tabular-nums text-zinc-600 dark:text-zinc-300 w-16 text-right shrink-0">
                    +{contribution} pts
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-600 dark:text-zinc-400 font-mono tabular-nums">
        <span>
          Equal-Weight:{" "}
          <strong className="text-zinc-950 dark:text-white">
            {verificationResult.equalBaselineScore}%
          </strong>
        </span>
        <span>
          Weighted Score:{" "}
          <strong className="text-violet-700 dark:text-violet-300">
            {verificationResult.compositeTrustScore}%
          </strong>
        </span>
      </div>
    </div>
  );
};

interface TrustAuditTrendChartPanelProps {
  isDark: boolean;
  showFactorLines: boolean;
  auditSavedNotice: boolean;
  fiveAuditTrendData: VerificationAuditEntry[];
  trendStats: TrustTrendStats;
  onToggleFactorLines: () => void;
  onLogAuditSnapshot: () => void;
}

export const TrustAuditTrendChartPanel: React.FC<
  TrustAuditTrendChartPanelProps
> = ({
  isDark,
  showFactorLines,
  auditSavedNotice,
  fiveAuditTrendData,
  trendStats,
  onToggleFactorLines,
  onLogAuditSnapshot,
}) => {
  const axisColor = isDark ? "#a1a1aa" : "#52525b";
  const gridStroke = isDark ? "rgba(255,255,255,0.08)" : "rgba(9,9,11,0.08)";

  return (
    <div className="lg:col-span-6 p-5 rounded-xl bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800 flex flex-col justify-between space-y-4">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-950 dark:text-white flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-violet-700 dark:text-violet-400" />
              <span>Credibility Score Trend (Last 5 Audits)</span>
            </h3>
            <p className="text-[11px] text-zinc-600 dark:text-zinc-400 mt-0.5">
              Progress across your last 5 verification audits.
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleFactorLines}
              className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                showFactorLines
                  ? "bg-violet-700 text-white border-violet-700"
                  : "bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-700"
              }`}
            >
              {showFactorLines ? "Hide Factor Lines" : "Show Factor Lines"}
            </button>
            <button
              type="button"
              onClick={onLogAuditSnapshot}
              className="px-2.5 py-1 rounded-lg bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-[11px] font-semibold text-violet-700 dark:text-violet-300 transition-colors flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <PlusCircle className="w-3 h-3" />
              <span>{auditSavedNotice ? "Logged" : "Log Audit"}</span>
            </button>
          </div>
        </div>

        {/* Summary Strip */}
        <div className="grid grid-cols-3 gap-2.5 pt-1">
          <div className="p-2.5 rounded-xl bg-white dark:bg-[#111116] border border-zinc-200 dark:border-zinc-800">
            <span className="text-[10px] font-semibold text-zinc-500 dark:text-zinc-400 block">
              Current (#5)
            </span>
            <span className="text-lg font-mono font-bold tabular-nums text-violet-700 dark:text-violet-300">
              {trendStats.currentScore}%
            </span>
          </div>
          <div className="p-2.5 rounded-xl bg-white dark:bg-[#111116] border border-zinc-200 dark:border-zinc-800">
            <span className="text-[10px] font-semibold text-zinc-500 dark:text-zinc-400 block">
              5-Audit Net Trend
            </span>
            <span
              className={`text-lg font-mono font-bold tabular-nums ${
                trendStats.netChange >= 0
                  ? "text-violet-700 dark:text-purple-300"
                  : "text-rose-700 dark:text-rose-400"
              }`}
            >
              {trendStats.netChange >= 0
                ? `+${trendStats.netChange}%`
                : `${trendStats.netChange}%`}
            </span>
          </div>
          <div className="p-2.5 rounded-xl bg-white dark:bg-[#111116] border border-zinc-200 dark:border-zinc-800">
            <span className="text-[10px] font-semibold text-zinc-500 dark:text-zinc-400 block">
              5-Audit Average
            </span>
            <span className="text-lg font-mono font-bold tabular-nums text-zinc-950 dark:text-white">
              {trendStats.avgScore}%
            </span>
          </div>
        </div>

        {/* Line Chart */}
        <div className="h-56 w-full pt-2">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={fiveAuditTrendData}
              margin={{ top: 10, right: 16, left: -18, bottom: 4 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke={gridStroke}
                vertical={false}
              />
              <XAxis
                dataKey="auditLabel"
                stroke={axisColor}
                fontSize={11}
                tickLine={false}
                axisLine={{ stroke: gridStroke }}
              />
              <YAxis
                domain={[40, 100]}
                stroke={axisColor}
                fontSize={11}
                tickLine={false}
                axisLine={false}
                tickFormatter={(val) => `${val}%`}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: isDark ? "#111116" : "#ffffff",
                  borderColor: isDark ? "#7e22ce" : "#c4b5fd",
                  borderRadius: "10px",
                  fontSize: "11px",
                  color: isDark ? "#f4f4f5" : "#09090b",
                }}
                formatter={(value: any, name: string) => [`${value}%`, name]}
                labelFormatter={(label, payload) => {
                  const item = payload?.[0]?.payload;
                  return item
                    ? `${label} · ${item.timestamp}${
                        item.note ? ` (${item.note})` : ""
                      }`
                    : label;
                }}
              />
              <ReferenceLine
                y={85}
                stroke={isDark ? "#a855f7" : "#4c1d95"}
                strokeDasharray="4 4"
                strokeOpacity={0.5}
                label={{
                  value: "85% Target",
                  position: "insideTopRight",
                  fill: isDark ? "#c084fc" : "#4c1d95",
                  fontSize: 10,
                }}
              />
              <Line
                type="monotone"
                dataKey="credibilityScore"
                name="Credibility Score"
                isAnimationActive={false}
                stroke={isDark ? "#a855f7" : "#4c1d95"}
                strokeWidth={3}
                dot={{
                  r: 4,
                  fill: isDark ? "#a855f7" : "#4c1d95",
                  strokeWidth: 2,
                  stroke: isDark ? "#09090b" : "#ffffff",
                }}
                activeDot={{
                  r: 6,
                  fill: "#7e22ce",
                  stroke: "#ffffff",
                  strokeWidth: 2,
                }}
              />
              {showFactorLines && (
                <>
                  <Line
                    type="monotone"
                    dataKey="workHistory"
                    name="Work History Consistency"
                    isAnimationActive={false}
                    stroke={isDark ? "#d8b4fe" : "#7e22ce"}
                    strokeWidth={1.5}
                    strokeDasharray="4 3"
                    dot={{ r: 2.5, fill: isDark ? "#d8b4fe" : "#7e22ce" }}
                  />
                  <Line
                    type="monotone"
                    dataKey="endorsements"
                    name="Endorsements"
                    isAnimationActive={false}
                    stroke={isDark ? "#c084fc" : "#6b21a8"}
                    strokeWidth={1.5}
                    strokeDasharray="4 3"
                    dot={{ r: 2.5, fill: isDark ? "#c084fc" : "#6b21a8" }}
                  />
                  <Line
                    type="monotone"
                    dataKey="education"
                    name="Education Verification"
                    isAnimationActive={false}
                    stroke={isDark ? "#71717a" : "#3f3f46"}
                    strokeWidth={1.5}
                    strokeDasharray="4 3"
                    dot={{ r: 2.5, fill: isDark ? "#71717a" : "#3f3f46" }}
                  />
                </>
              )}
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Chart Legend */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-zinc-600 dark:text-zinc-400">
          <div className="flex flex-wrap items-center gap-3">
            <span className="flex items-center gap-1.5 text-violet-700 dark:text-purple-300 font-bold">
              <span className="w-2.5 h-2.5 rounded-full bg-violet-700 dark:bg-purple-500 inline-block" />
              Credibility Score
            </span>
            {showFactorLines && (
              <>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-purple-500 inline-block" />
                  Work History
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-[#7e22ce] inline-block" />
                  Endorsements
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-zinc-500 inline-block" />
                  Education
                </span>
              </>
            )}
          </div>
          <span className="font-mono tabular-nums">
            Peak:{" "}
            <strong className="text-zinc-950 dark:text-white">
              {trendStats.peakScore}%
            </strong>
          </span>
        </div>
      </div>

      {/* Audit Snapshot Strip */}
      <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 grid grid-cols-5 gap-1.5">
        {fiveAuditTrendData.map((audit, idx) => {
          const isCurrent = idx === fiveAuditTrendData.length - 1;
          return (
            <div
              key={audit.id}
              className={`px-2 py-1.5 rounded-lg border text-center font-mono tabular-nums ${
                isCurrent
                  ? "bg-violet-50 dark:bg-violet-950/50 border-violet-500/50 text-zinc-950 dark:text-white"
                  : "bg-white dark:bg-[#111116] border-zinc-200 dark:border-zinc-800 text-zinc-500 dark:text-zinc-400"
              }`}
            >
              <div className="text-[9px] font-sans font-semibold truncate">
                {isCurrent ? "Current (#5)" : `Audit #${idx + 1}`}
              </div>
              <div
                className={`text-xs font-bold ${
                  isCurrent
                    ? "text-violet-700 dark:text-violet-300"
                    : "text-zinc-800 dark:text-zinc-200"
                }`}
              >
                {audit.credibilityScore}%
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
