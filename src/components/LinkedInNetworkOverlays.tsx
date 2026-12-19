import React from "react";
import {
  Users,
  Search,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Maximize2,
  Minimize2,
  ExternalLink,
  Copy,
  Check,
  Building2,
  X,
  Play,
  Pause,
  Send,
  UserCheck,
  TrendingUp,
} from "lucide-react";
import { toSafeExternalHref } from "../utils/safeUrl";
import {
  CIRCLE_CONFIG,
  CircleCategory,
  ContactNode,
  EXECUTIVE_NETWORK_CONTACTS,
} from "../utils/linkedinNetworkBuilder";

interface LinkedInNetworkHeaderAndFiltersProps {
  firstDegreeCount: number;
  secondDegreeCount: number;
  circleCounts: Record<CircleCategory, number>;
  selectedCircle: CircleCategory | "all";
  degreeFilter: "all" | "1st" | "2nd";
  searchQuery: string;
  isPhysicsActive: boolean;
  isFullscreen: boolean;
  onToggleDegreeFilter: (degree: "1st" | "2nd") => void;
  onSelectCircle: (circle: CircleCategory | "all") => void;
  onSearchChange: (value: string) => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetZoom: () => void;
  onTogglePhysics: () => void;
  onToggleFullscreen: () => void;
}

export const LinkedInNetworkHeaderAndFilters: React.FC<
  LinkedInNetworkHeaderAndFiltersProps
> = ({
  firstDegreeCount,
  secondDegreeCount,
  circleCounts,
  selectedCircle,
  degreeFilter,
  searchQuery,
  isPhysicsActive,
  isFullscreen,
  onToggleDegreeFilter,
  onSelectCircle,
  onSearchChange,
  onZoomIn,
  onZoomOut,
  onResetZoom,
  onTogglePhysics,
  onToggleFullscreen,
}) => (
  <>
    {/* Network Header */}
    <div className="p-4 sm:p-5 border-b border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3 bg-zinc-50 dark:bg-[#111116] relative z-20">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-violet-100 dark:bg-violet-950/60 border border-violet-200 dark:border-violet-800/60 flex items-center justify-center text-violet-700 dark:text-violet-300">
          <Users className="w-4 h-4" />
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-bold text-zinc-950 dark:text-white tracking-tight">
              LinkedIn Connection Network
            </h3>
            <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              · Referral Map
            </span>
          </div>
          <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-0.5">
            Cluster graph mapping warm intro routes and hiring decision-makers
          </p>
        </div>
      </div>

      {/* Top Controls */}
      <div className="flex items-center gap-2 text-xs">
        <div className="flex items-center bg-zinc-100 dark:bg-zinc-900 p-1 rounded-lg border border-zinc-200 dark:border-zinc-800">
          <button
            type="button"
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
    </div>

    {/* Circle Filter Controls & Search */}
    <div className="px-4 py-2.5 bg-zinc-50/70 dark:bg-[#09090b] border-b border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2.5 text-xs relative z-20">
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
        <button
          type="button"
          onClick={() => onSelectCircle("all")}
          className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            selectedCircle === "all"
              ? "bg-zinc-950 dark:bg-violet-700 text-white"
              : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-200/70 dark:hover:bg-zinc-800"
          }`}
        >
          All Circles ({EXECUTIVE_NETWORK_CONTACTS.length})
        </button>
        {(Object.keys(CIRCLE_CONFIG) as CircleCategory[]).map((cat) => {
          const count = circleCounts[cat];
          const cfg = CIRCLE_CONFIG[cat];
          const isSelected = selectedCircle === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => onSelectCircle(isSelected ? "all" : cat)}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer border ${
                isSelected
                  ? "bg-violet-700 text-white border-violet-700"
                  : "border-transparent text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-200/70 dark:hover:bg-zinc-800"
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

      <div className="relative min-w-[200px] flex-1 sm:flex-initial">
        <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          aria-label="Search contact, company, or role in network graph"
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search contact, company, role..."
          className="w-full pl-8 pr-7 py-1.5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg text-xs text-zinc-950 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:border-violet-600"
        />
        {searchQuery && (
          <button
            type="button"
            aria-label="Clear network search"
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

interface LinkedInContactInspectorDrawerProps {
  selectedContact: ContactNode;
  linkedinUrl: string;
  copiedNote: boolean;
  onCopyNote: (note: string) => void;
  onClose: () => void;
}

export const LinkedInContactInspectorDrawer: React.FC<
  LinkedInContactInspectorDrawerProps
> = ({ selectedContact, linkedinUrl, copiedNote, onCopyNote, onClose }) => {
  const safeHref = toSafeExternalHref(linkedinUrl);

  return (
    <div className="absolute top-4 right-4 bottom-4 w-80 sm:w-88 max-w-[calc(100%-2rem)] bg-white dark:bg-[#111116] border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-2xl p-5 flex flex-col justify-between z-30 overflow-y-auto">
      <div>
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="flex items-center gap-3">
            <div
              className="w-11 h-11 rounded-xl flex items-center justify-center font-bold text-white text-sm shadow-sm shrink-0"
              style={{ backgroundColor: selectedContact.avatarColor }}
            >
              {selectedContact.name
                .split(" ")
                .map((p) => p[0])
                .join("")}
            </div>
            <div>
              <h4 className="text-sm font-bold text-zinc-950 dark:text-white">
                {selectedContact.name}
              </h4>
              <p className="text-xs text-violet-700 dark:text-violet-300 font-medium">
                {selectedContact.role}
              </p>
              <span className="text-[11px] text-zinc-500 dark:text-zinc-400 flex items-center gap-1">
                <Building2 className="w-3 h-3" />
                {selectedContact.company}
              </span>
            </div>
          </div>

          <button
            type="button"
            aria-label="Close contact inspector"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Referral Potential Banner */}
        <div className="p-3 rounded-xl bg-violet-50 dark:bg-violet-950/30 border border-violet-200 dark:border-violet-800/50 mb-3 space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-violet-800 dark:text-violet-300 flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5" />
              Referral Opportunity
            </span>
            <span className="font-mono font-bold tabular-nums text-violet-950 dark:text-white">
              {selectedContact.referralScore}% Match
            </span>
          </div>
          <p className="text-[11px] text-zinc-700 dark:text-zinc-300 leading-relaxed">
            {selectedContact.hiringStatus}
          </p>
        </div>

        {/* Warm Intro Route */}
        <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800 mb-3 space-y-1">
          <span className="text-[11px] font-bold text-zinc-600 dark:text-zinc-400 block">
            Warm Intro Path
          </span>
          <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
            <UserCheck className="w-3.5 h-3.5 text-violet-700 dark:text-violet-400 shrink-0" />
            <span>{selectedContact.warmIntroVia}</span>
          </div>
          {selectedContact.mutualContacts.length > 0 && (
            <div className="text-[11px] text-zinc-500 dark:text-zinc-400 pt-1 border-t border-zinc-200 dark:border-zinc-800">
              Shared Contacts: {selectedContact.mutualContacts.join(", ")}
            </div>
          )}
        </div>

        {/* Tailored Outreach Note */}
        <div className="space-y-1.5 mb-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-zinc-600 dark:text-zinc-400">
              Tailored Referral Note
            </span>
            <button
              type="button"
              onClick={() => onCopyNote(selectedContact.suggestedNote)}
              className="text-[11px] font-semibold text-violet-700 dark:text-violet-300 hover:underline flex items-center gap-1 cursor-pointer"
            >
              {copiedNote ? (
                <>
                  <Check className="w-3 h-3" /> Copied
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" /> Copy Note
                </>
              )}
            </button>
          </div>
          <div className="p-3 bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed select-all">
            {selectedContact.suggestedNote}
          </div>
        </div>
      </div>

      <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 space-y-2">
        <button
          type="button"
          onClick={() => onCopyNote(selectedContact.suggestedNote)}
          className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-violet-700 to-purple-700 hover:from-violet-600 hover:to-purple-600 text-white font-bold text-xs tracking-wide transition-all flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] cursor-pointer"
        >
          <Send className="w-3.5 h-3.5" />
          <span>
            {copiedNote ? "Note Copied to Clipboard" : "Copy Referral Pitch Note"}
          </span>
        </button>

        {safeHref ? (
          <a
            href={safeHref}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-2 px-3 rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 font-semibold text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <span>Open in LinkedIn</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        ) : null}
      </div>
    </div>
  );
};
