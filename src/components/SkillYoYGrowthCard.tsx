import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  TrendingUp,
  TrendingDown,
  Minus,
  RefreshCw,
  Globe,
  ExternalLink,
  AlertCircle,
  Wand2,
} from "lucide-react";
import { GlassCard } from "./ScorecardPrimitives";
import { SkillYoYGrowthData } from "../types";
import { toSafeExternalHref } from "../utils/safeUrl";
import {
  apiFetchWithTimeout,
  ApiRequestError,
  extractApiErrorMessage,
  isAbortError,
  parseApiErrorResponse,
} from "../utils/apiError";

interface SkillYoYGrowthCardProps {
  jobDescription: string;
  targetRole: string;
  coreSkills: string[];
  matchedSkills: string[];
  initialData?: SkillYoYGrowthData;
  onDataLoaded?: (data: SkillYoYGrowthData) => void;
  onSkillClick?: (skillName: string) => void;
}

export const SkillYoYGrowthCard: React.FC<SkillYoYGrowthCardProps> = ({
  jobDescription,
  targetRole,
  coreSkills,
  matchedSkills,
  initialData,
  onDataLoaded,
  onSkillClick,
}) => {
  const [data, setData] = useState<SkillYoYGrowthData | null>(initialData ?? null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const isMountedRef = useRef(true);
  const lastFetchedSigRef = useRef<string | null>(null);

  const skillsSignature = useMemo(() => {
    const jdKey = jobDescription.trim().slice(0, 240);
    const listKey = coreSkills.slice(0, 8).join("|").toLowerCase();
    return `${targetRole.toLowerCase()}::${jdKey}::${listKey}`;
  }, [jobDescription, targetRole, coreSkills]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      abortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (initialData) {
      setData(initialData);
      setError(null);
      lastFetchedSigRef.current = skillsSignature;
    } else if (lastFetchedSigRef.current && lastFetchedSigRef.current !== skillsSignature) {
      setData(null);
      setError(null);
      lastFetchedSigRef.current = null;
    }
  }, [initialData, skillsSignature]);

  const fetchYoYGrowth = async (forceRefresh = false) => {
    if (coreSkills.length === 0 && jobDescription.trim().length <= 15) {
      return;
    }
    if (!forceRefresh && data && lastFetchedSigRef.current === skillsSignature) {
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError(null);

    try {
      const res = await apiFetchWithTimeout("/api/skills/yoy-growth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        timeoutMs: 30_000,
        body: JSON.stringify({
          jobDescription,
          targetRole,
          skills: coreSkills.slice(0, 8),
          matchedSkills,
        }),
      });

      if (!res.ok) {
        const parsedError = await parseApiErrorResponse(
          res,
          "Could not retrieve Year-over-Year growth from Google Search grounding."
        );
        throw new ApiRequestError(parsedError);
      }

      const payload = await res.json().catch(() => ({}));

      if (!isMountedRef.current || controller.signal.aborted) return;

      const normalized: SkillYoYGrowthData = {
        targetRole: String(payload.targetRole || targetRole || "Target Role"),
        skillSource:
          payload.skillSource === "job_description" ? "job_description" : "role_baseline",
        summary: String(payload.summary || ""),
        averageYoYGrowthPct: Number.isFinite(Number(payload.averageYoYGrowthPct))
          ? Number(payload.averageYoYGrowthPct)
          : 0,
        topGrowingSkill: String(payload.topGrowingSkill || coreSkills[0] || ""),
        items: Array.isArray(payload.items) ? payload.items : [],
        groundingSources: Array.isArray(payload.groundingSources)
          ? payload.groundingSources
          : [],
        searchQueries: Array.isArray(payload.searchQueries) ? payload.searchQueries : [],
        groundedAt: String(payload.groundedAt || new Date().toISOString()),
      };

      lastFetchedSigRef.current = skillsSignature;
      setData(normalized);
      onDataLoaded?.(normalized);
    } catch (err: any) {
      if (isAbortError(err) || !isMountedRef.current) return;
      setError(
        extractApiErrorMessage(
          err,
          "Unable to calculate Year-over-Year skill growth right now."
        )
      );
    } finally {
      if (isMountedRef.current && abortRef.current === controller) {
        setLoading(false);
        abortRef.current = null;
      }
    }
  };

  useEffect(() => {
    if (coreSkills.length === 0 && jobDescription.trim().length <= 15) return;
    if (initialData && lastFetchedSigRef.current === skillsSignature) return;
    if (data && lastFetchedSigRef.current === skillsSignature) return;
    fetchYoYGrowth(false);
  }, [skillsSignature]);

  const maxAbsGrowth = useMemo(() => {
    if (!data?.items?.length) return 40;
    const maxVal = Math.max(...data.items.map((item) => Math.abs(item.yoyGrowthPct)), 15);
    return Math.min(400, maxVal);
  }, [data]);

  const formatSignedPct = (val: number) => {
    const fixed = Number.isFinite(val) ? val.toFixed(1) : "0.0";
    return val > 0 ? `+${fixed}%` : `${fixed}%`;
  };

  const renderTrendMeta = (
    dir: "surging" | "growing" | "stable" | "declining"
  ) => {
    if (dir === "surging") {
      return {
        label: "Surging",
        color: "text-[#4c1d95] dark:text-purple-300",
        bar: "bg-[#7e22ce]",
        Icon: TrendingUp,
      };
    }
    if (dir === "growing") {
      return {
        label: "Growing",
        color: "text-emerald-700 dark:text-emerald-400",
        bar: "bg-emerald-600 dark:bg-emerald-500",
        Icon: TrendingUp,
      };
    }
    if (dir === "declining") {
      return {
        label: "Declining",
        color: "text-rose-700 dark:text-rose-400",
        bar: "bg-rose-600 dark:bg-rose-500",
        Icon: TrendingDown,
      };
    }
    return {
      label: "Stable",
      color: "text-zinc-600 dark:text-zinc-400",
      bar: "bg-zinc-500",
      Icon: Minus,
    };
  };

  const hasInputs = coreSkills.length > 0 || jobDescription.trim().length > 15;

  return (
    <GlassCard className="border border-zinc-200 dark:border-zinc-800">
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-zinc-200 dark:border-zinc-800">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2">
            <Globe className="w-4 h-4 text-[#7e22ce] dark:text-purple-400 shrink-0" />
            <h3 className="text-xs font-black text-zinc-900 dark:text-white uppercase tracking-widest">
              Core Skill Year-over-Year Growth
            </h3>
          </div>
          <p className="text-xs text-zinc-600 dark:text-zinc-400">
            2025–2026 hiring market demand velocity calculated via Google Search grounding
            {data ? (
              <>
                {" "}
                <span aria-hidden="true">·</span>{" "}
                <span>
                  {data.skillSource === "job_description"
                    ? "Extracted from Job Description"
                    : "Derived from Target Role Profile"}
                </span>
              </>
            ) : null}
          </p>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          {data && !loading && (
            <div className="flex items-center gap-4 text-right">
              <div>
                <div className="text-[10px] font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                  Avg YoY Growth
                </div>
                <div
                  className={`text-lg font-black font-mono tabular-nums ${
                    data.averageYoYGrowthPct >= 0
                      ? "text-[#4c1d95] dark:text-purple-300"
                      : "text-rose-600 dark:text-rose-400"
                  }`}
                >
                  {formatSignedPct(data.averageYoYGrowthPct)}
                </div>
              </div>
              {data.topGrowingSkill && (
                <div className="hidden sm:block pl-4 border-l border-zinc-200 dark:border-zinc-800 max-w-[180px]">
                  <div className="text-[10px] font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                    Fastest Rising
                  </div>
                  <div className="text-xs font-bold text-zinc-950 dark:text-white truncate">
                    {data.topGrowingSkill}
                  </div>
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => fetchYoYGrowth(true)}
            disabled={loading || !hasInputs}
            className="px-4 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 text-xs font-bold transition-colors duration-150 flex items-center gap-1.5 disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>{loading ? "Searching..." : "Refresh"}</span>
          </button>
        </div>
      </div>

      {/* Body States: Empty, Loading, Error, Populated */}
      {!hasInputs ? (
        <div className="py-10 text-center space-y-2">
          <p className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">
            No core job description skills available yet
          </p>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-md mx-auto">
            Paste a target job description or run a resume analysis to calculate live Year-over-Year market growth for each required skill.
          </p>
        </div>
      ) : loading ? (
        <div className="divide-y divide-zinc-200 dark:divide-zinc-800 pt-2" aria-busy="true">
          {Array.from({ length: Math.min(6, Math.max(4, coreSkills.length || 5)) }).map(
            (_, idx) => (
              <div key={`yoy-skel-${idx}`} className="py-3.5 flex items-center justify-between gap-4">
                <div className="space-y-2 flex-1 min-w-0">
                  <div className="h-3.5 w-40 rounded bg-zinc-200 dark:bg-zinc-800 animate-pulse" />
                  <div className="h-2.5 w-3/4 rounded bg-zinc-100 dark:bg-zinc-900 animate-pulse" />
                </div>
                <div className="h-5 w-20 rounded bg-zinc-200 dark:bg-zinc-800 animate-pulse shrink-0" />
              </div>
            )
          )}
        </div>
      ) : error ? (
        <div className="py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
          <div className="flex items-start gap-2.5 text-rose-700 dark:text-rose-400">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Google Search Grounding Unavailable</p>
              <p className="text-zinc-600 dark:text-zinc-400 mt-0.5">{error}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => fetchYoYGrowth(true)}
            className="px-4 py-2 rounded-xl bg-[#4c1d95] hover:bg-[#7e22ce] text-white text-xs font-bold transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-center"
          >
            Retry Search
          </button>
        </div>
      ) : data && data.items.length > 0 ? (
        <div className="space-y-5 pt-4">
          {data.summary && (
            <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
              {data.summary}
            </p>
          )}

          {/* Hairline-divided Dense Metric Table */}
          <div className="divide-y divide-zinc-200 dark:divide-zinc-800 border-t border-b border-zinc-200 dark:border-zinc-800">
            {data.items.map((item, idx) => {
              const meta = renderTrendMeta(item.trendDirection);
              const TrendIcon = meta.Icon;
              const barPct = Math.max(
                6,
                Math.min(100, Math.round((Math.abs(item.yoyGrowthPct) / maxAbsGrowth) * 100))
              );

              return (
                <div
                  key={`yoy-row-${item.skill}-${idx}`}
                  className="py-3.5 grid grid-cols-1 md:grid-cols-12 gap-3 items-center hover:bg-zinc-50/70 dark:hover:bg-zinc-900/40 px-2 -mx-2 rounded-lg transition-colors duration-150"
                >
                  {/* Skill & Signal */}
                  <div className="md:col-span-6 min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-bold text-zinc-950 dark:text-white">
                        {item.skill}
                      </span>
                      <span className="text-zinc-300 dark:text-zinc-700" aria-hidden="true">
                        ·
                      </span>
                      <span
                        className={
                          item.inResume
                            ? "text-[11px] font-semibold text-emerald-700 dark:text-emerald-400"
                            : "text-[11px] font-semibold text-rose-700 dark:text-rose-400"
                        }
                      >
                        {item.inResume ? "In Resume" : "Missing in Resume"}
                      </span>
                      {item.sourceName && (
                        <>
                          <span className="text-zinc-300 dark:text-zinc-700" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate max-w-[180px]">
                            {item.sourceName}
                          </span>
                        </>
                      )}
                    </div>
                    <p className="text-[11px] text-zinc-600 dark:text-zinc-400 leading-snug">
                      {item.demandSignal}
                    </p>
                  </div>

                  {/* Proportional Velocity Bar */}
                  <div className="md:col-span-3 flex items-center gap-2">
                    <div className="h-1.5 flex-1 bg-zinc-200 dark:bg-zinc-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${meta.bar}`}
                        style={{ width: `${barPct}%` }}
                      />
                    </div>
                  </div>

                  {/* Tabular YoY % & Explicit Trend State + Optional Quick Fix */}
                  <div className="md:col-span-3 flex items-center justify-between md:justify-end gap-3">
                    <div className={`flex items-center gap-1.5 text-xs font-bold ${meta.color}`}>
                      <TrendIcon className="w-3.5 h-3.5 shrink-0" />
                      <span>{meta.label}</span>
                      <span className="font-mono tabular-nums text-sm font-black ml-1">
                        {formatSignedPct(item.yoyGrowthPct)}
                      </span>
                    </div>

                    {!item.inResume && onSkillClick && (
                      <button
                        type="button"
                        onClick={() => onSkillClick(item.skill)}
                        title={`Add ${item.skill} in Resume Studio`}
                        className="p-1.5 rounded-lg text-[#4c1d95] dark:text-purple-300 hover:bg-purple-500/10 transition-colors cursor-pointer shrink-0"
                        aria-label={`Add ${item.skill} to resume`}
                      >
                        <Wand2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Grounded Citations & Search Queries Footer */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[11px] text-zinc-500 dark:text-zinc-400">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <span className="font-semibold text-zinc-700 dark:text-zinc-300">
                Search Grounding Sources:
              </span>
              {data.groundingSources.length > 0 ? (
                data.groundingSources.slice(0, 4).map((src, sIdx) => {
                  const safeHref = toSafeExternalHref(src.url);
                  return safeHref ? (
                    <a
                      key={`yoy-src-${sIdx}`}
                      href={safeHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#4c1d95] dark:text-purple-300 hover:underline font-medium"
                    >
                      <span className="truncate max-w-[180px]">{src.title}</span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                  ) : (
                    <span key={`yoy-src-${sIdx}`}>{src.title}</span>
                  );
                })
              ) : (
                <span>Live Google Search Index (2025–2026)</span>
              )}
            </div>

            {data.searchQueries.length > 0 && (
              <span className="text-[10px] text-zinc-500 dark:text-zinc-400 truncate max-w-xs">
                Queries: {data.searchQueries.slice(0, 2).join(" · ")}
              </span>
            )}
          </div>
        </div>
      ) : null}
    </GlassCard>
  );
};
