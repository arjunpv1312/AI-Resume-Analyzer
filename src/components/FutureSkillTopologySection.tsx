import React from "react";
import { Activity, Network } from "lucide-react";
import type { SkillHalfLifeNode } from "../types";
import {
  clampPct,
  getObsolescenceLabel,
  getTierBadgeStyle,
} from "../utils/futureIntelligenceHelpers";

export type SkillTierFilter = "all" | "at-risk" | "invariant";

interface FutureSkillTopologySectionProps {
  topNodes: SkillHalfLifeNode[];
  filteredHalfLives: SkillHalfLifeNode[];
  selectedSkillNode: SkillHalfLifeNode | null;
  skillTierFilter: SkillTierFilter;
  onSelectSkillNode: (node: SkillHalfLifeNode) => void;
  onChangeTierFilter: (filter: SkillTierFilter) => void;
}

const TIER_FILTER_TABS: Array<{ id: SkillTierFilter; label: string }> = [
  { id: "all", label: "All" },
  { id: "at-risk", label: "Obsolescence Risk" },
  { id: "invariant", label: "Perennial" },
];

export const FutureSkillTopologySection: React.FC<FutureSkillTopologySectionProps> = ({
  topNodes,
  filteredHalfLives,
  selectedSkillNode,
  skillTierFilter,
  onSelectSkillNode,
  onChangeTierFilter,
}) => {
  const handleNodeKeyDown = (
    e: React.KeyboardEvent,
    node: SkillHalfLifeNode
  ) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onSelectSkillNode(node);
    }
  };

  return (
    <div className="grid lg:grid-cols-12 gap-6">
      <div className="lg:col-span-5 glass-card p-6 border border-zinc-200 dark:border-zinc-800 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-2 mb-3">
            <h3 className="text-xs font-black text-zinc-950 dark:text-white uppercase tracking-widest flex items-center gap-2">
              <Network className="w-4 h-4 text-[#7e22ce] dark:text-purple-400" />
              Neural Capability Topology
            </h3>
            <span className="text-[10px] font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
              {topNodes.length} Active Nodes
            </span>
          </div>
          <p className="text-xs text-zinc-600 dark:text-zinc-400 mb-4">
            Click any node to inspect its projected obsolescence window and recommended future-proof replacement.
          </p>

          {/* Static Crisp SVG Orbital Graph */}
          <div className="rounded-2xl bg-zinc-950 border border-zinc-800 p-3 relative overflow-hidden">
            <svg
              viewBox="0 0 360 270"
              className="w-full h-auto"
              role="img"
              aria-label="Year 5026 Neural Capability Graph"
            >
              <defs>
                <radialGradient id="coreVioletGlow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#7e22ce" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="#09090b" stopOpacity="0" />
                </radialGradient>
              </defs>
              <circle cx="180" cy="135" r="115" fill="url(#coreVioletGlow)" />
              <circle
                cx="180"
                cy="135"
                r="96"
                fill="none"
                stroke="rgba(168,85,247,0.22)"
                strokeDasharray="3 4"
              />
              <circle
                cx="180"
                cy="135"
                r="56"
                fill="none"
                stroke="rgba(126,34,206,0.35)"
              />

              {topNodes.map((node, i) => {
                const angle = (i / Math.max(1, topNodes.length)) * Math.PI * 2 - Math.PI / 2;
                const radius = node.tier === "Perennial Invariant" ? 56 : 96;
                const nx = 180 + Math.cos(angle) * radius;
                const ny = 135 + Math.sin(angle) * radius;
                const isSelected = selectedSkillNode?.skill === node.skill;
                const nodeFill =
                  node.tier === "Perennial Invariant"
                    ? "#a855f7"
                    : node.tier === "Architectural Core"
                    ? "#7e22ce"
                    : "#e11d48";

                return (
                  <g
                    key={node.skill}
                    className="cursor-pointer focus:outline-none"
                    role="button"
                    tabIndex={0}
                    aria-label={`Inspect ${node.skill} (${node.tier})`}
                    aria-pressed={isSelected}
                    onClick={() => onSelectSkillNode(node)}
                    onKeyDown={(e) => handleNodeKeyDown(e, node)}
                  >
                    <line
                      x1="180"
                      y1="135"
                      x2={nx}
                      y2={ny}
                      stroke={isSelected ? "#c084fc" : "rgba(161,161,170,0.3)"}
                      strokeWidth={isSelected ? 2 : 1}
                    />
                    <circle
                      cx={nx}
                      cy={ny}
                      r={isSelected ? 12 : 9}
                      fill={nodeFill}
                      stroke={isSelected ? "#ffffff" : "#27272a"}
                      strokeWidth={isSelected ? 2 : 1.5}
                    />
                    <text
                      x={nx}
                      y={ny + (ny > 135 ? 21 : -15)}
                      textAnchor="middle"
                      fill={isSelected ? "#f4f4f5" : "#a1a1aa"}
                      fontSize="9"
                      fontWeight={isSelected ? "700" : "500"}
                    >
                      {node.skill.length > 14 ? `${node.skill.slice(0, 12)}..` : node.skill}
                    </text>
                  </g>
                );
              })}

              <circle cx="180" cy="135" r="22" fill="#4c1d95" stroke="#c084fc" strokeWidth="2" />
              <text x="180" y="133" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="800">
                5026
              </text>
              <text x="180" y="144" textAnchor="middle" fill="#e9d5ff" fontSize="7" fontWeight="600">
                CORE
              </text>
            </svg>
          </div>
        </div>

        {selectedSkillNode && (
          <div className="mt-4 p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-black text-zinc-950 dark:text-white">
                {selectedSkillNode.skill}
              </span>
              <span
                className={`px-2 py-0.5 rounded-md border text-[10px] font-bold ${getTierBadgeStyle(
                  selectedSkillNode.tier
                )}`}
              >
                {selectedSkillNode.tier}
              </span>
            </div>
            <div className="text-[11px] font-mono tabular-nums text-zinc-600 dark:text-zinc-300">
              Obsolescence:{" "}
              <strong className="text-rose-600 dark:text-rose-400">
                {getObsolescenceLabel(selectedSkillNode)}
              </strong>
            </div>
            <div className="p-2.5 rounded-lg bg-white dark:bg-zinc-950 border border-purple-500/25 text-[11px] text-zinc-800 dark:text-zinc-200">
              <span className="font-bold text-[#4c1d95] dark:text-purple-300 block mb-0.5">
                Future-Proof Replacement:
              </span>
              {selectedSkillNode.futureProofReplacement || selectedSkillNode.invariantAnchor}
            </div>
          </div>
        )}
      </div>

      <div className="lg:col-span-7 glass-card p-6 border border-zinc-200 dark:border-zinc-800">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h3 className="text-xs font-black text-zinc-950 dark:text-white uppercase tracking-widest flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#7e22ce] dark:text-purple-400" />
              Skill Half-Life Forecast & Obsolescence Replacements
            </h3>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-0.5">
              Identifies when current technologies sunset and maps each to durable paradigms.
            </p>
          </div>

          <div className="flex items-center bg-zinc-100 dark:bg-zinc-900 p-1 rounded-xl border border-zinc-200 dark:border-zinc-800 text-[11px] font-bold">
            {TIER_FILTER_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                aria-pressed={skillTierFilter === tab.id}
                onClick={() => onChangeTierFilter(tab.id)}
                className={`px-2.5 py-1 rounded-lg transition-colors duration-150 cursor-pointer whitespace-nowrap ${
                  skillTierFilter === tab.id
                    ? "bg-[#4c1d95] text-white"
                    : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3.5 max-h-[390px] overflow-y-auto pr-1">
          {filteredHalfLives.map((item) => {
            const obsolescenceLabel = getObsolescenceLabel(item);
            const replacementLabel = item.futureProofReplacement || item.invariantAnchor;
            const isSelected = selectedSkillNode?.skill === item.skill;

            return (
              <div
                key={item.skill}
                role="button"
                tabIndex={0}
                aria-pressed={isSelected}
                onClick={() => onSelectSkillNode(item)}
                onKeyDown={(e) => handleNodeKeyDown(e, item)}
                className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800 hover:border-purple-500/40 transition-colors duration-150 cursor-pointer space-y-2.5 focus:outline-none focus:ring-2 focus:ring-purple-500/40"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-zinc-950 dark:text-white">
                      {item.skill}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-md border text-[10px] font-bold ${getTierBadgeStyle(
                        item.tier
                      )}`}
                    >
                      {item.tier}
                    </span>
                  </div>
                  <span className="text-[11px] font-mono tabular-nums font-bold text-zinc-700 dark:text-zinc-300">
                    Sunset: {obsolescenceLabel}
                  </span>
                </div>

                <div className="p-2.5 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="text-zinc-500 dark:text-zinc-400 font-semibold">
                    Future-Proof Replacement:
                  </span>
                  <span className="font-bold text-[#4c1d95] dark:text-purple-300">
                    {replacementLabel}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-3 text-[11px] font-mono tabular-nums">
                  {[
                    { label: "2030", pct: clampPct(item.retention2030), color: "#7e22ce" },
                    { label: "2050", pct: clampPct(item.retention2050), color: "#4c1d95" },
                    {
                      label: "5026",
                      pct: clampPct(item.retention5026),
                      color: item.retention5026 >= 60 ? "#a855f7" : "#e11d48",
                    },
                  ].map((h) => (
                    <div key={h.label} className="space-y-1">
                      <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
                        <span>{h.label}</span>
                        <span className="font-bold text-zinc-900 dark:text-zinc-100">
                          {h.pct}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full bg-zinc-200 dark:bg-zinc-800 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${h.pct}%`, backgroundColor: h.color }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
