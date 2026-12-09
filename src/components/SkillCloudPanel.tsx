import { useMemo, useState } from "react";
import { AlertCircle, Zap } from "lucide-react";

const ACTION_VERBS_LIST = [
  "SPEARHEADED", "ARCHITECTED", "ENGINEERED", "ORCHESTRATED", "OPTIMIZED",
  "ACCELERATED", "SCALED", "EXECUTED", "PIONEERED", "CHAMPIONED",
  "OVERHAULED", "TRANSFORMED", "STREAMLINED", "MAXIMIZED", "MOBILIZED",
  "DEPLOYED", "CULTIVATED", "EXPANDED", "LAUNCHED", "DIRECTED",
  "ESTABLISHED", "SOLVED", "AUTOMATED", "DELIVERED",
];

const PASSIVE_PHRASES_LIST = [
  "RESPONSIBLE FOR", "WORKED ON", "HELPED WITH", "ASSISTED IN",
  "HANDLED TASKS", "MAINTAINED", "SUPPORTED", "INVOLVED IN",
  "PARTICIPATED", "DUTIES INCLUDED", "DEALT WITH", "MANAGED DAILY",
];

export interface SkillCloudProps {
  found: string[];
  missing: string[];
  onSkillClick?: (skill: string) => void;
}

export function SkillCloud({ found, missing, onSkillClick }: SkillCloudProps) {
  const [filterMode, setFilterMode] = useState<"all" | "action" | "passive">("all");

  const combined = useMemo(() => {
    const defaultActionVerbs = [
      "Spearheaded",
      "Architected",
      "Engineered",
      "Orchestrated",
      "Optimized",
      "Scaled",
      "Streamlined",
      "Pioneered",
    ];
    const defaultPassivePhrases = [
      "Responsible for",
      "Worked on",
      "Helped with",
      "Assisted in",
      "Handled tasks",
      "Duties included",
    ];

    const items = [
      ...found.map((s, i) => ({
        text: s,
        type: "found" as const,
        weight: 1 - (i / Math.max(1, found.length)) * 0.4,
        isAction: ACTION_VERBS_LIST.some((v) => s.toUpperCase().includes(v)),
        isPassive: PASSIVE_PHRASES_LIST.some((v) => s.toUpperCase().includes(v)),
      })),
      ...missing.map((s, i) => ({
        text: s,
        type: "missing" as const,
        weight: 1 - (i / Math.max(1, missing.length)) * 0.4,
        isAction: ACTION_VERBS_LIST.some((v) => s.toUpperCase().includes(v)),
        isPassive: PASSIVE_PHRASES_LIST.some((v) => s.toUpperCase().includes(v)),
      })),
      ...defaultActionVerbs.map((v) => ({
        text: v,
        type: "found" as const,
        weight: 0.85,
        isAction: true,
        isPassive: false,
      })),
      ...defaultPassivePhrases.map((v) => ({
        text: v,
        type: "missing" as const,
        weight: 0.75,
        isAction: false,
        isPassive: true,
      })),
    ];

    const uniqueMap = new Map<string, (typeof items)[0]>();
    items.forEach((item) => {
      if (!uniqueMap.has(item.text.toLowerCase())) {
        uniqueMap.set(item.text.toLowerCase(), item);
      }
    });

    return Array.from(uniqueMap.values());
  }, [found, missing]);

  const filteredItems = combined.filter((item) => {
    if (filterMode === "action") return item.isAction;
    if (filterMode === "passive") return item.isPassive;
    return true;
  });

  return (
    <div className="flex flex-col space-y-4">
      <div className="flex flex-wrap items-center justify-center gap-2 px-2">
        <button
          type="button"
          onClick={() => setFilterMode("all")}
          className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap ${
            filterMode === "all"
              ? "bg-zinc-900 dark:bg-violet-600 text-white shadow-sm border border-zinc-800 dark:border-violet-500"
              : "bg-zinc-100 dark:bg-white/5 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white border border-zinc-200 dark:border-zinc-800"
          }`}
        >
          All Skill Vectors ({combined.length})
        </button>
        <button
          type="button"
          onClick={() => setFilterMode("action")}
          className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
            filterMode === "action"
              ? "bg-violet-600 text-white border border-violet-600 shadow-sm"
              : "bg-violet-500/10 text-violet-700 dark:text-violet-300 hover:bg-violet-500/20 border border-violet-500/25"
          }`}
        >
          <Zap className="w-3 h-3" /> Strong Action Verbs ({combined.filter((i) => i.isAction).length})
        </button>
        <button
          type="button"
          onClick={() => setFilterMode("passive")}
          className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
            filterMode === "passive"
              ? "bg-rose-600 text-white border border-rose-600 shadow-sm"
              : "bg-rose-500/10 text-rose-700 dark:text-rose-300 hover:bg-rose-500/20 border border-rose-500/25"
          }`}
        >
          <AlertCircle className="w-3 h-3" /> Passive / Weak Phrasing ({combined.filter((i) => i.isPassive).length})
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3 py-6 px-4 relative overflow-hidden min-h-[160px]">
        {filteredItems.map((skill, i) => {
          const size = Math.max(10, Math.floor(skill.weight * 20));
          const isMissing = skill.type === "missing";

          let styleClasses = "";
          if (filterMode === "action" || skill.isAction) {
            styleClasses = "bg-violet-500/12 text-violet-800 dark:text-violet-200 border border-violet-500/35";
          } else if (filterMode === "passive" || skill.isPassive) {
            styleClasses = "bg-rose-500/12 text-rose-700 dark:text-rose-300 border border-rose-500/35";
          } else if (isMissing) {
            styleClasses = "bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/30 hover:bg-rose-500/20";
          } else {
            styleClasses = "bg-purple-500/10 text-purple-800 dark:text-purple-200 border border-purple-500/25";
          }

          return (
            <span
              key={`${skill.text}-${i}`}
              onClick={() => {
                if ((isMissing || skill.isPassive) && onSkillClick) {
                  onSkillClick(skill.text);
                }
              }}
              title={
                skill.isAction
                  ? "Power Action Verb: Excellent impact multiplier"
                  : skill.isPassive
                  ? "Weak Phrasing: Click to rewrite in Resume Builder"
                  : isMissing
                  ? "Click to frame this skill in Resume Builder"
                  : "Matched Skill"
              }
              className={`inline-flex items-center rounded-xl px-3 py-1.5 ${styleClasses} ${
                isMissing || skill.isPassive ? "cursor-pointer" : "cursor-default"
              } font-bold uppercase tracking-wider transition-colors duration-150 relative`}
              style={{ fontSize: `${size}px` }}
            >
              {skill.text}
              {skill.isAction && (
                <span className="ml-1.5 text-[7px] bg-violet-600/20 text-violet-800 dark:text-violet-200 px-1.5 py-0.5 rounded font-extrabold uppercase tracking-tighter">
                  Power
                </span>
              )}
              {skill.isPassive && (
                <span className="ml-1.5 text-[7px] bg-rose-600/20 text-rose-800 dark:text-rose-200 px-1.5 py-0.5 rounded font-extrabold uppercase tracking-tighter">
                  Rewrite
                </span>
              )}
              {isMissing && !skill.isAction && !skill.isPassive && (
                <span className="ml-1.5 text-[8px] bg-rose-500/25 text-rose-800 dark:text-rose-200 px-1.5 py-0.5 rounded font-extrabold uppercase">
                  Frame
                </span>
              )}
            </span>
          );
        })}
      </div>
    </div>
  );
}
