import React from "react";
import {
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Maximize2,
  Minimize2,
  Play,
  Pause,
} from "lucide-react";
import type { SkillNode } from "../utils/skillGraphBuilder";

interface SkillNetworkActionControlsProps {
  foundCount: number;
  missingCount: number;
  filterType: "all" | "found" | "missing";
  isPhysicsActive: boolean;
  isFullscreen: boolean;
  onToggleFilterType: (type: "found" | "missing") => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetZoom: () => void;
  onTogglePhysics: () => void;
  onToggleFullscreen: () => void;
}

export const SkillNetworkActionControls: React.FC<
  SkillNetworkActionControlsProps
> = ({
  foundCount,
  missingCount,
  filterType,
  isPhysicsActive,
  isFullscreen,
  onToggleFilterType,
  onZoomIn,
  onZoomOut,
  onResetZoom,
  onTogglePhysics,
  onToggleFullscreen,
}) => (
  <div className="flex items-center gap-2 text-xs">
    <button
      type="button"
      aria-pressed={filterType === "found"}
      onClick={() => onToggleFilterType("found")}
      className={`px-3 py-1.5 rounded-lg border transition-colors flex items-center gap-1.5 cursor-pointer text-xs font-semibold whitespace-nowrap shrink-0 ${
        filterType === "found"
          ? "bg-violet-700 text-white border-violet-700"
          : "bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:border-violet-400"
      }`}
    >
      <span className="w-2 h-2 rounded-full bg-violet-500" />
      <span>{foundCount} Matched</span>
    </button>

    <button
      type="button"
      aria-pressed={filterType === "missing"}
      onClick={() => onToggleFilterType("missing")}
      className={`px-3 py-1.5 rounded-lg border transition-colors flex items-center gap-1.5 cursor-pointer text-xs font-semibold whitespace-nowrap shrink-0 ${
        filterType === "missing"
          ? "bg-rose-700 text-white border-rose-700"
          : "bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:border-rose-400"
      }`}
    >
      <span className="w-2 h-2 rounded-full bg-rose-500" />
      <span>{missingCount} Gaps</span>
    </button>

    <div className="h-4 w-px bg-zinc-200 dark:bg-zinc-800 mx-1 hidden sm:block" />

    <div className="flex items-center gap-1 bg-zinc-100 dark:bg-zinc-900 p-1 rounded-lg border border-zinc-200 dark:border-zinc-800">
      <button
        type="button"
        onClick={onZoomIn}
        aria-label="Zoom in skill graph"
        className="p-1.5 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white rounded-md hover:bg-white dark:hover:bg-zinc-800 transition-colors cursor-pointer"
        title="Zoom In"
      >
        <ZoomIn className="w-3.5 h-3.5" />
      </button>
      <button
        type="button"
        onClick={onZoomOut}
        aria-label="Zoom out skill graph"
        className="p-1.5 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white rounded-md hover:bg-white dark:hover:bg-zinc-800 transition-colors cursor-pointer"
        title="Zoom Out"
      >
        <ZoomOut className="w-3.5 h-3.5" />
      </button>
      <button
        type="button"
        onClick={onResetZoom}
        aria-label="Reset skill graph view"
        className="p-1.5 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white rounded-md hover:bg-white dark:hover:bg-zinc-800 transition-colors cursor-pointer"
        title="Reset View"
      >
        <RotateCcw className="w-3.5 h-3.5" />
      </button>
      <button
        type="button"
        onClick={onTogglePhysics}
        aria-label={isPhysicsActive ? "Pause graph physics" : "Resume graph physics"}
        className={`p-1.5 rounded-md transition-colors cursor-pointer ${
          isPhysicsActive
            ? "text-violet-700 dark:text-violet-400 hover:bg-violet-100 dark:hover:bg-violet-950/60"
            : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-800"
        }`}
        title={isPhysicsActive ? "Pause Physics" : "Resume Physics"}
      >
        {isPhysicsActive ? (
          <Pause className="w-3.5 h-3.5" />
        ) : (
          <Play className="w-3.5 h-3.5" />
        )}
      </button>
      <button
        type="button"
        onClick={onToggleFullscreen}
        aria-label={
          isFullscreen ? "Exit fullscreen skill graph" : "Enter fullscreen skill graph"
        }
        className="p-1.5 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white rounded-md hover:bg-white dark:hover:bg-zinc-800 transition-colors cursor-pointer"
        title={isFullscreen ? "Exit Fullscreen" : "Fullscreen Explorer"}
      >
        {isFullscreen ? (
          <Minimize2 className="w-3.5 h-3.5" />
        ) : (
          <Maximize2 className="w-3.5 h-3.5" />
        )}
      </button>
    </div>
  </div>
);

export const SkillNetworkLegend: React.FC = () => (
  <div className="absolute bottom-4 left-4 p-3 rounded-xl bg-white/95 dark:bg-[#111116]/95 border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-700 dark:text-zinc-300 pointer-events-none space-y-1.5 shadow-md hidden md:block">
    <div className="text-[11px] font-bold text-zinc-950 dark:text-white">
      Network Legend
    </div>
    <div className="flex items-center gap-2">
      <span className="w-3 h-3 rounded-full bg-violet-100 dark:bg-violet-950 border-2 border-violet-600 dark:border-purple-400 inline-block" />
      <span>Matched Technology</span>
    </div>
    <div className="flex items-center gap-2">
      <span className="w-3 h-3 rounded-full bg-rose-100 dark:bg-rose-950 border-2 border-rose-600 dark:border-rose-400 border-dashed inline-block" />
      <span>Missing ATS Requirement</span>
    </div>
    <div className="flex items-center gap-2">
      <span className="w-3.5 h-3.5 rounded-full bg-zinc-950 border-2 border-violet-500 inline-block" />
      <span>Domain Cluster Hub</span>
    </div>
    <div className="pt-1 border-t border-zinc-200 dark:border-zinc-800 text-[11px] text-zinc-500 dark:text-zinc-400">
      Drag nodes to explore · Scroll to zoom
    </div>
  </div>
);

export const SkillNetworkTooltip: React.FC<{
  node: SkillNode;
  x: number;
  y: number;
}> = ({ node, x, y }) => (
  <div
    style={{
      position: "absolute",
      left: `${x + 15}px`,
      top: `${y - 15}px`,
      pointerEvents: "none",
    }}
    className="z-40 p-3 rounded-xl bg-white dark:bg-[#111116] border border-zinc-200 dark:border-zinc-700 shadow-lg text-zinc-950 dark:text-white max-w-xs"
  >
    <div className="flex items-center gap-2 mb-1">
      <span
        className={`w-2 h-2 rounded-full ${
          node.isMissing
            ? "bg-rose-600"
            : node.isCategoryHub
            ? "bg-zinc-950 dark:bg-white"
            : "bg-violet-600"
        }`}
      />
      <span className="font-bold text-xs">{node.name}</span>
    </div>
    <div className="text-[11px] text-zinc-600 dark:text-zinc-400">
      {node.isCategoryHub ? (
        <span>Domain Hub · {node.connections.length} Technologies</span>
      ) : (
        <>
          <span className="text-violet-700 dark:text-violet-300 font-semibold">
            {node.categoryLabel}
          </span>{" "}
          ·{" "}
          <span
            className={
              node.isMissing
                ? "text-rose-700 dark:text-rose-400 font-bold"
                : "text-violet-700 dark:text-purple-300 font-bold"
            }
          >
            {node.isMissing ? "Missing ATS Requirement" : "Verified Match"}
          </span>
        </>
      )}
    </div>
    {node.connections.length > 0 && !node.isCategoryHub && (
      <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1 pt-1 border-t border-zinc-200 dark:border-zinc-800">
        Connected to{" "}
        {node.connections.filter((c) => !c.startsWith("hub-")).length}{" "}
        technologies
      </div>
    )}
  </div>
);
