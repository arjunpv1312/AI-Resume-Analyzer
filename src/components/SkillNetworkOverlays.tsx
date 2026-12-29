import React from "react";
import {
  Search,
  Layers,
  ShieldCheck,
  AlertTriangle,
  X,
  PlusCircle,
} from "lucide-react";
import {
  CATEGORY_CONFIG,
  SkillCategory,
  SkillNode,
} from "../utils/skillGraphBuilder";
import {
  SkillNetworkActionControls,
  SkillNetworkLegend,
  SkillNetworkTooltip,
} from "./SkillNetworkControls";

export { SkillNetworkLegend, SkillNetworkTooltip };

interface SkillNetworkHeaderAndFiltersProps {
  foundCount: number;
  missingCount: number;
  totalSkillCount: number;
  categoryCounts: Record<SkillCategory, number>;
  selectedCategory: SkillCategory | "all";
  filterType: "all" | "found" | "missing";
  searchQuery: string;
  isPhysicsActive: boolean;
  isFullscreen: boolean;
  onSelectCategory: (cat: SkillCategory | "all") => void;
  onToggleFilterType: (type: "found" | "missing") => void;
  onSearchChange: (q: string) => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetZoom: () => void;
  onTogglePhysics: () => void;
  onToggleFullscreen: () => void;
}

export const SkillNetworkHeaderAndFilters: React.FC<
  SkillNetworkHeaderAndFiltersProps
> = ({
  foundCount,
  missingCount,
  totalSkillCount,
  categoryCounts,
  selectedCategory,
  filterType,
  searchQuery,
  isPhysicsActive,
  isFullscreen,
  onSelectCategory,
  onToggleFilterType,
  onSearchChange,
  onZoomIn,
  onZoomOut,
  onResetZoom,
  onTogglePhysics,
  onToggleFullscreen,
}) => (
  <>
    {/* Graph Header & Interactive Controls */}
    <div className="p-4 sm:p-5 border-b border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3 bg-zinc-50 dark:bg-[#111116] relative z-20">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-sm font-bold text-zinc-950 dark:text-white tracking-tight">
            Skill Network Graph
          </h3>
          <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
            · Force-Directed Ecosystem Map
          </span>
        </div>
        <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-0.5">
          Interconnected technology clusters and priority ATS requirement bridges
        </p>
      </div>

      {/* Global Filter Controls & Canvas Actions */}
      <SkillNetworkActionControls
        foundCount={foundCount}
        missingCount={missingCount}
        filterType={filterType}
        isPhysicsActive={isPhysicsActive}
        isFullscreen={isFullscreen}
        onToggleFilterType={onToggleFilterType}
        onZoomIn={onZoomIn}
        onZoomOut={onZoomOut}
        onResetZoom={onResetZoom}
        onTogglePhysics={onTogglePhysics}
        onToggleFullscreen={onToggleFullscreen}
      />
    </div>

    {/* Category Filter & Search Bar */}
    <div className="px-4 py-2.5 bg-zinc-50/70 dark:bg-[#09090b] border-b border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2.5 text-xs relative z-20">
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
        <button
          type="button"
          onClick={() => onSelectCategory("all")}
          className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            selectedCategory === "all"
              ? "bg-zinc-950 dark:bg-violet-700 text-white"
              : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-200/70 dark:hover:bg-zinc-800"
          }`}
        >
          All Domains ({totalSkillCount})
        </button>

        {(Object.keys(CATEGORY_CONFIG) as SkillCategory[]).map((cat) => {
          const count = categoryCounts[cat];
          if (count === 0) return null;
          const cfg = CATEGORY_CONFIG[cat];
          const isSelected = selectedCategory === cat;

          return (
            <button
              key={cat}
              type="button"
              onClick={() => onSelectCategory(isSelected ? "all" : cat)}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer border ${
                isSelected
                  ? "bg-violet-700 text-white border-violet-700"
                  : "bg-transparent border-transparent text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-200/60 dark:hover:bg-zinc-800"
              }`}
            >
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: isSelected ? "#ffffff" : cfg.color }}
              />
              <span>{cfg.label}</span>
              <span className="text-[11px] opacity-75 font-mono tabular-nums">
                ({count})
              </span>
            </button>
          );
        })}
      </div>

      {/* Search Input */}
      <div className="relative min-w-[180px] flex-1 sm:flex-initial">
        <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          aria-label="Search technology in skill graph"
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search technology..."
          className="w-full pl-8 pr-7 py-1.5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg text-xs text-zinc-950 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:border-violet-600"
        />
        {searchQuery && (
          <button
            type="button"
            aria-label="Clear technology search"
            onClick={() => onSearchChange("")}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-950 dark:hover:text-white cursor-pointer"
          >
            <X className="w-3 h-3" />
          </button>
        )}
      </div>
    </div>
  </>
);

interface SkillNodeInspectorDrawerProps {
  selectedNode: SkillNode;
  nodes: SkillNode[];
  onSelectNode: (node: SkillNode) => void;
  onClose: () => void;
  onSkillClick?: (skillName: string) => void;
}

export const SkillNodeInspectorDrawer: React.FC<
  SkillNodeInspectorDrawerProps
> = ({ selectedNode, nodes, onSelectNode, onClose, onSkillClick }) => {
  const nonHubConnections = selectedNode.connections.filter(
    (c) => !c.startsWith("hub-")
  );

  return (
    <div className="absolute top-4 right-4 bottom-4 w-80 max-w-[calc(100%-2rem)] bg-white dark:bg-[#111116] border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-2xl p-4 flex flex-col justify-between z-30 overflow-y-auto">
      <div>
        <div className="flex items-start justify-between gap-2 mb-3">
          <div>
            <span className="text-[11px] font-semibold text-violet-700 dark:text-violet-300 block mb-0.5">
              {selectedNode.categoryLabel}
            </span>
            <h4 className="text-base font-bold text-zinc-950 dark:text-white">
              {selectedNode.name}
            </h4>
          </div>
          <button
            type="button"
            aria-label="Close skill inspector"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Match Status Banner */}
        <div
          className={`p-3 rounded-xl border mb-3 text-xs ${
            selectedNode.isMissing
              ? "bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800/50 text-rose-950 dark:text-rose-200"
              : "bg-violet-50 dark:bg-violet-950/30 border-violet-200 dark:border-violet-800/50 text-zinc-900 dark:text-zinc-100"
          }`}
        >
          <div className="font-bold flex items-center gap-1.5 mb-1">
            {selectedNode.isMissing ? (
              <>
                <AlertTriangle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                <span>ATS Priority Gap</span>
              </>
            ) : selectedNode.isCategoryHub ? (
              <>
                <Layers className="w-3.5 h-3.5 text-violet-700 dark:text-violet-400" />
                <span>Ecosystem Core Hub</span>
              </>
            ) : (
              <>
                <ShieldCheck className="w-3.5 h-3.5 text-violet-700 dark:text-violet-400" />
                <span>Verified in Candidate Profile</span>
              </>
            )}
          </div>
          <p className="text-[11px] text-zinc-700 dark:text-zinc-300 leading-relaxed">
            {selectedNode.isMissing
              ? selectedNode.description ||
                "This skill is expected by ATS filters for your target role. Adding it bridges your current stack."
              : selectedNode.isCategoryHub
              ? CATEGORY_CONFIG[selectedNode.category]?.description
              : "Demonstrated competency detected in resume content and cross-referenced with target role requirements."}
          </p>
        </div>

        {/* Direct Connections */}
        <div className="space-y-1.5 mb-3">
          <div className="text-[11px] font-bold text-zinc-600 dark:text-zinc-400">
            Connected Ecosystem Technologies
          </div>
          <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto pr-1">
            {nonHubConnections.map((connId) => {
              const targetNode = nodes.find((n) => n.id === connId);
              if (!targetNode) return null;
              return (
                <button
                  key={connId}
                  type="button"
                  onClick={() => onSelectNode(targetNode)}
                  className={`px-2 py-1 rounded-lg text-[11px] font-semibold border transition-colors flex items-center gap-1.5 cursor-pointer ${
                    targetNode.isMissing
                      ? "bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800/50 text-rose-700 dark:text-rose-300"
                      : "bg-zinc-100 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 hover:border-violet-400"
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      targetNode.isMissing
                        ? "bg-rose-500"
                        : "bg-violet-600 dark:bg-purple-400"
                    }`}
                  />
                  <span>{targetNode.name}</span>
                </button>
              );
            })}
            {nonHubConnections.length === 0 && (
              <span className="text-xs text-zinc-500 dark:text-zinc-400 italic">
                No direct inter-technology links
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800">
        {selectedNode.isMissing && onSkillClick ? (
          <button
            type="button"
            onClick={() => {
              onSkillClick(selectedNode.name);
              onClose();
            }}
            className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-violet-700 to-purple-700 hover:from-violet-600 hover:to-purple-600 text-white font-bold text-xs tracking-wide transition-all flex items-center justify-center gap-1.5 shadow-sm active:scale-[0.98] cursor-pointer"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>Add to Resume Builder</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2 px-3 rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-900 dark:text-white font-semibold text-xs transition-colors cursor-pointer text-center"
          >
            Close Inspector
          </button>
        )}
      </div>
    </div>
  );
};
