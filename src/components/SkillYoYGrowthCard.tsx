import React, { useEffect, useMemo, useRef, useState } from "react";
import { RefreshCw, Globe, AlertCircle } from "lucide-react";
import { GlassCard } from "./ScorecardPrimitives";
import { SkillYoYGrowthData } from "../types";
import { SkillYoYGrowthTable, formatSignedPct } from "./SkillYoYGrowthTable";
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
        <div
          role="alert"
          className="py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs"
        >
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
        <SkillYoYGrowthTable data={data} onSkillClick={onSkillClick} />
      ) : null}
    </GlassCard>
  );
};
