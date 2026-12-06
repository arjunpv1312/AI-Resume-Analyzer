import React from "react";
import { Info } from "lucide-react";

export const GlassCard = ({
  children,
  className = "",
  id,
  style,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  id?: string;
  style?: React.CSSProperties;
}) => (
  <div
    id={id}
    style={style}
    className={`glass-card p-6 sm:p-8 relative overflow-hidden ${className}`}
  >
    {children}
  </div>
);

export const getScoreLevel = (score: number) => {
  if (score >= 90)
    return {
      label: "Exceptional (Top 5%)",
      color: "text-violet-700 dark:text-violet-300",
      bg: "bg-violet-500/10",
      border: "border-violet-500/30",
    };
  if (score >= 80)
    return {
      label: "Strong Match",
      color: "text-purple-700 dark:text-purple-300",
      bg: "bg-purple-500/10",
      border: "border-purple-500/30",
    };
  if (score >= 60)
    return {
      label: "Moderate Fit",
      color: "text-zinc-700 dark:text-zinc-300",
      bg: "bg-zinc-500/10",
      border: "border-zinc-400/30 dark:border-zinc-700",
    };
  return {
    label: "Needs Opt",
    color: "text-rose-700 dark:text-rose-400",
    bg: "bg-rose-500/10",
    border: "border-rose-500/30",
  };
};

export const ScoringCircle = ({
  score,
  label,
  color,
  delay = 0,
  subtitle,
  tooltip,
}: {
  score: number;
  label: string;
  color: string;
  delay?: number;
  subtitle?: string;
  tooltip?: React.ReactNode;
}) => {
  const clampedScore = Math.max(0, Math.min(100, Math.round(score)));
  const arcLength = Math.PI * 54;
  const dashOffset = arcLength * (1 - clampedScore / 100);
  const level = getScoreLevel(clampedScore);
  const isNeedsOptimization = clampedScore < 70;
  const strokeColor = isNeedsOptimization ? "#e11d48" : color;

  return (
    <div
      className="flex flex-col items-center justify-center relative w-full pt-2 pb-1 animate-scorecard-enter"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="w-full max-w-[210px] relative flex flex-col items-center">
        <svg
          viewBox="0 0 140 82"
          className="w-full h-auto overflow-visible"
          role="img"
          aria-label={`${label || "Score"}: ${clampedScore} out of 100`}
        >
          <path
            d="M 16 72 A 54 54 0 0 1 124 72"
            fill="none"
            stroke="rgba(113,113,122,0.18)"
            strokeWidth="11"
            strokeLinecap="round"
          />
          <path
            d="M 16 72 A 54 54 0 0 1 124 72"
            fill="none"
            stroke={strokeColor}
            strokeWidth="11"
            strokeLinecap="round"
            strokeDasharray={arcLength}
            strokeDashoffset={dashOffset}
          />
        </svg>

        <div className="absolute inset-x-0 bottom-2 flex flex-col items-center justify-center">
          <span className="text-4xl font-black font-display leading-none text-zinc-950 dark:text-white tracking-tight tabular-nums font-mono">
            {clampedScore}
          </span>
          <span className="text-[10px] text-zinc-500 dark:text-zinc-400 font-semibold tracking-wider uppercase mt-1">
            out of 100
          </span>
        </div>
      </div>

      <div className="mt-3 flex flex-col items-center justify-center gap-1.5 text-center">
        <div
          className={`px-3.5 py-1 rounded-lg border ${level.bg} ${level.border}`}
        >
          <span
            className={`text-[11px] font-bold uppercase tracking-wider ${level.color}`}
          >
            {level.label}
          </span>
        </div>

        {isNeedsOptimization && (
          <div className="text-[11px] font-semibold text-rose-700 dark:text-rose-400">
            Below 70% threshold · Needs improvement
          </div>
        )}

        {subtitle && (
          <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-snug max-w-[230px] mt-1">
            {subtitle}
          </p>
        )}

        {label && (
          <div className="flex items-center gap-1.5 mt-1">
            <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
              {label}
            </p>
            {tooltip && (
              <div className="group/tooltip relative cursor-help">
                <Info className="h-3.5 w-3.5 text-zinc-400 dark:text-zinc-500 hover:text-violet-700 dark:hover:text-violet-400 transition-colors duration-150" />
                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-3 w-64 bg-zinc-950 text-zinc-100 text-[11px] font-medium p-3.5 rounded-xl opacity-0 group-hover/tooltip:opacity-100 transition-opacity duration-150 pointer-events-none z-50 border border-zinc-800 shadow-2xl leading-relaxed text-center">
                  <strong className="text-violet-400 block mb-1 uppercase tracking-widest text-[9px] font-black">
                    What this means
                  </strong>
                  {tooltip}
                  <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-3 h-3 bg-zinc-950 rotate-45 border-r border-b border-zinc-800"></div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
