import React from "react";
import {
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Maximize2,
  Minimize2,
  Play,
  Pause,
  TrendingUp,
} from "lucide-react";
import { ContactNode } from "../utils/linkedinNetworkBuilder";

interface LinkedInNetworkActionControlsProps {
  firstDegreeCount: number;
  secondDegreeCount: number;
  degreeFilter: "all" | "1st" | "2nd";
  isPhysicsActive: boolean;
  isFullscreen: boolean;
  onToggleDegreeFilter: (degree: "1st" | "2nd") => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetZoom: () => void;
  onTogglePhysics: () => void;
  onToggleFullscreen: () => void;
}

export const LinkedInNetworkActionControls: React.FC<
  LinkedInNetworkActionControlsProps
> = ({
  firstDegreeCount,
  secondDegreeCount,
  degreeFilter,
  isPhysicsActive,
  isFullscreen,
  onToggleDegreeFilter,
  onZoomIn,
  onZoomOut,
  onResetZoom,
  onTogglePhysics,
  onToggleFullscreen,
}) => (
  <div className="flex items-center gap-2 text-xs">
    <div className="flex items-center bg-zinc-100 dark:bg-zinc-900 p-1 rounded-lg border border-zinc-200 dark:border-zinc-800">
      <button
        type="button"
        aria-pressed={degreeFilter === "1st"}
        onClick={() => onToggleDegreeFilter("1st")}
        className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
          degreeFilter === "1st"
            ? "bg-violet-700 text-white"
            : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
        }`}
      >
        <span className="w-2 h-2 rounded-full bg-violet-500" />
        <span>{firstDegreeCount} 1st Degree</span>
      </button>
      <button
        type="button"
        aria-pressed={degreeFilter === "2nd"}
        onClick={() => onToggleDegreeFilter("2nd")}
        className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
          degreeFilter === "2nd"
            ? "bg-purple-700 text-white"
            : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
        }`}
      >
        <span className="w-2 h-2 rounded-full bg-purple-400" />
        <span>{secondDegreeCount} 2nd Degree</span>
      </button>
    </div>

    <div className="flex items-center gap-1 bg-zinc-100 dark:bg-zinc-900 p-1 rounded-lg border border-zinc-200 dark:border-zinc-800">
      <button
        type="button"
        onClick={onZoomIn}
        aria-label="Zoom in network graph"
        className="p-1.5 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white rounded-md hover:bg-white dark:hover:bg-zinc-800 transition-colors cursor-pointer"
        title="Zoom In"
      >
        <ZoomIn className="w-3.5 h-3.5" />
      </button>
      <button
        type="button"
        onClick={onZoomOut}
        aria-label="Zoom out network graph"
        className="p-1.5 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white rounded-md hover:bg-white dark:hover:bg-zinc-800 transition-colors cursor-pointer"
        title="Zoom Out"
      >
        <ZoomOut className="w-3.5 h-3.5" />
      </button>
      <button
        type="button"
        onClick={onResetZoom}
        aria-label="Reset network graph view"
        className="p-1.5 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white rounded-md hover:bg-white dark:hover:bg-zinc-800 transition-colors cursor-pointer"
        title="Reset View"
      >
        <RotateCcw className="w-3.5 h-3.5" />
      </button>
      <button
        type="button"
        onClick={onTogglePhysics}
        aria-pressed={isPhysicsActive}
        aria-label={
          isPhysicsActive ? "Pause network physics" : "Resume network physics"
        }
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
        aria-pressed={isFullscreen}
        aria-label={
          isFullscreen
            ? "Exit fullscreen network graph"
            : "Enter fullscreen network graph"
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

export const LinkedInNetworkLegend: React.FC = () => (
  <div className="absolute bottom-4 left-4 p-3 rounded-xl bg-white/95 dark:bg-[#111116]/95 border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-700 dark:text-zinc-300 pointer-events-none space-y-1.5 shadow-md hidden md:block">
    <div className="text-[11px] font-bold text-zinc-950 dark:text-white">
      Referral Legend
    </div>
    <div className="flex items-center gap-2">
      <span className="w-3 h-3 rounded-full bg-violet-100 dark:bg-violet-950 border-2 border-violet-700 dark:border-purple-400 inline-block" />
      <span>1st Degree Direct Contact</span>
    </div>
    <div className="flex items-center gap-2">
      <span className="w-3 h-3 rounded-full bg-purple-100 dark:bg-purple-950 border-2 border-purple-500 border-dashed inline-block" />
      <span>2nd Degree Warm Intro Path</span>
    </div>
    <div className="flex items-center gap-2">
      <span className="w-3.5 h-3.5 rounded-full bg-zinc-950 border-2 border-violet-500 inline-block" />
      <span>Industry Circle Cluster Hub</span>
    </div>
    <div className="pt-1 border-t border-zinc-200 dark:border-zinc-800 text-[11px] text-zinc-500 dark:text-zinc-400">
      Click any contact to inspect outreach note
    </div>
  </div>
);

export const LinkedInNetworkTooltip: React.FC<{
  contact: ContactNode;
  x: number;
  y: number;
}> = ({ contact, x, y }) => (
  <div
    style={{
      position: "absolute",
      left: `${x + 15}px`,
      top: `${y - 15}px`,
      pointerEvents: "none",
    }}
    className="z-40 p-3 rounded-xl bg-white dark:bg-[#111116] border border-violet-300 dark:border-violet-700/60 shadow-lg text-zinc-950 dark:text-white max-w-xs space-y-1"
  >
    <div className="flex items-center justify-between gap-2">
      <span className="font-bold text-xs">{contact.name}</span>
      <span className="text-[11px] font-semibold text-violet-700 dark:text-violet-300">
        {contact.degree} Degree
      </span>
    </div>
    <div className="text-[11px] text-zinc-600 dark:text-zinc-300 font-medium">
      {contact.role} at {contact.company}
    </div>
    <div className="text-[11px] text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5 pt-1 border-t border-zinc-200 dark:border-zinc-800">
      <TrendingUp className="w-3 h-3 text-violet-600 dark:text-purple-400" />
      <span>
        Referral Score:{" "}
        <strong className="tabular-nums text-zinc-950 dark:text-white">
          {contact.referralScore}%
        </strong>
      </span>
    </div>
  </div>
);
