import React, { useEffect, useId, useRef, useState } from "react";
import { TrendingUp, Target, X } from "lucide-react";
import {
  renderCareerTrajectoryGraph,
  type AlternativeRole,
  type CareerGraphNode,
  type CareerTimelineItem,
  type CareerTrajectoryItem,
} from "../utils/careerGraphD3Renderer";

interface D3CareerGraphProps {
  currentRole?: string;
  topRole: string;
  confidence: number;
  alternatives?: AlternativeRole[];
  careerTimeline?: CareerTimelineItem[];
  careerTrajectories?: CareerTrajectoryItem[];
}

export const D3CareerGraph: React.FC<D3CareerGraphProps> = ({
  currentRole,
  topRole,
  confidence,
  alternatives = [],
  careerTimeline = [],
  careerTrajectories = [],
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const rawId = useId();
  const gradientId = `careerLinkGrad-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const [selectedNode, setSelectedNode] = useState<CareerGraphNode | null>(null);
  const [isDark, setIsDark] = useState(() => {
    if (typeof document === "undefined") return false;
    const t = document.documentElement.getAttribute("data-theme");
    return (
      t === "figma-dark" ||
      t === "quantum-5026" ||
      document.documentElement.classList.contains("dark")
    );
  });

  useEffect(() => {
    const syncTheme = () => {
      const t = document.documentElement.getAttribute("data-theme");
      setIsDark(
        t === "figma-dark" ||
          t === "quantum-5026" ||
          document.documentElement.classList.contains("dark")
      );
    };
    syncTheme();
    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme", "class"],
    });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!selectedNode) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSelectedNode(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedNode]);

  useEffect(() => {
    if (!svgRef.current || !containerRef.current) return;
    return renderCareerTrajectoryGraph({
      svgEl: svgRef.current,
      containerEl: containerRef.current,
      data: {
        currentRole,
        topRole,
        confidence,
        alternatives,
        careerTimeline,
        careerTrajectories,
      },
      isDark,
      gradientId,
      onSelectNode: setSelectedNode,
    });
  }, [
    currentRole,
    confidence,
    topRole,
    alternatives,
    careerTimeline,
    careerTrajectories,
    isDark,
    gradientId,
  ]);

  return (
    <div className="w-full bg-white dark:bg-[#111116] border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 space-y-4 shadow-sm relative overflow-hidden">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 dark:border-zinc-800 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-violet-50 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300 border border-violet-200 dark:border-violet-800/60">
            <TrendingUp className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-zinc-950 dark:text-white tracking-tight">
              Interactive Trajectory Graph
            </h3>
            <p className="text-xs text-zinc-600 dark:text-zinc-400">
              Connected mapping from past experience to primary and pivot career horizons
            </p>
          </div>
        </div>

        <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
          Drag to pan · Scroll to zoom · Click node to inspect
        </span>
      </div>

      {/* SVG Canvas Container */}
      <div
        ref={containerRef}
        className="w-full h-[460px] relative bg-zinc-50 dark:bg-[#09090b] rounded-xl border border-zinc-200 dark:border-zinc-800 overflow-hidden"
      >
        <svg
          ref={svgRef}
          role="img"
          aria-label="Interactive career trajectory graph"
          className="w-full h-full cursor-grab active:cursor-grabbing"
        />

        {/* Selected Node Details Drawer */}
        {selectedNode && (
          <div
            role="region"
            aria-label="Selected role details"
            className="absolute bottom-4 left-4 right-4 bg-white dark:bg-[#111116] border border-violet-300 dark:border-violet-700/60 p-4 rounded-xl shadow-xl flex flex-wrap items-center justify-between gap-4"
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-lg bg-violet-100 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300 border border-violet-200 dark:border-violet-800/50">
                <Target className="w-4 h-4" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="text-sm font-bold text-zinc-950 dark:text-white">
                    {selectedNode.name}
                  </h4>
                  {selectedNode.match !== undefined && (
                    <span className="text-xs font-bold tabular-nums text-violet-700 dark:text-violet-300">
                      · {selectedNode.match}% Match
                    </span>
                  )}
                </div>
                <p className="text-xs text-zinc-600 dark:text-zinc-400">
                  {selectedNode.subtitle}
                </p>
              </div>
            </div>

            {selectedNode.skills && selectedNode.skills.length > 0 && (
              <div className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-300">
                <span className="font-semibold text-zinc-500 dark:text-zinc-400">
                  Highlights:
                </span>
                <span>{selectedNode.skills.join(" · ")}</span>
              </div>
            )}

            <button
              type="button"
              onClick={() => setSelectedNode(null)}
              className="p-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white transition-colors cursor-pointer"
              aria-label="Close node details"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center justify-center gap-6 pt-2 text-xs font-medium text-zinc-600 dark:text-zinc-400 border-t border-zinc-200 dark:border-zinc-800">
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-zinc-950 border border-zinc-400 dark:border-zinc-200" />
          <span>Current Profile</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-violet-700 border border-violet-500" />
          <span>Recommended Primary Role</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-purple-200 dark:bg-purple-900 border border-purple-500" />
          <span>Career Pivot Option</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-purple-100 dark:bg-violet-950 border border-purple-400" />
          <span>Future Horizon</span>
        </div>
      </div>
    </div>
  );
};
