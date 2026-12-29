import React from "react";
import { ShieldCheck, Copy, Check, Download, Link2 } from "lucide-react";
import {
  BadgeStyleVariant,
  EmbedTabType,
  HeaderDimensionPreset,
  ImageExportFormat,
  TrustBadgeShareSnippets,
} from "../utils/trustBadgeRenderer";
import { TrustBadgeGraphicPanel } from "./TrustBadgeGraphicPanel";

interface TrustBadgeShareStudioProps {
  activeEmbedTab: EmbedTabType;
  badgeStyle: BadgeStyleVariant;
  dimensionPreset: HeaderDimensionPreset;
  exportFormat: ImageExportFormat;
  copiedKey: string | null;
  effectiveScore: number;
  credentialId: string;
  resolvedTier: string;
  targetRole: string;
  cleanHandle: string;
  badgeSvgUrl: string;
  profileDestinationUrl: string;
  shareSnippets: TrustBadgeShareSnippets;
  previewCanvasRef: React.RefObject<HTMLCanvasElement | null>;
  onSelectTab: (tab: EmbedTabType) => void;
  onSelectBadgeStyle: (style: BadgeStyleVariant) => void;
  onSelectDimensionPreset: (preset: HeaderDimensionPreset) => void;
  onSelectExportFormat: (format: ImageExportFormat) => void;
  onExportGraphic: (format: ImageExportFormat) => void;
  onCopyGraphicToClipboard: () => void;
  onDownloadSvg: () => void;
  onCopyText: (key: string, text: string) => void;
}

export const TrustBadgeShareStudio: React.FC<TrustBadgeShareStudioProps> = ({
  activeEmbedTab,
  badgeStyle,
  dimensionPreset,
  exportFormat,
  copiedKey,
  effectiveScore,
  credentialId,
  resolvedTier,
  targetRole,
  cleanHandle,
  badgeSvgUrl,
  profileDestinationUrl,
  shareSnippets,
  previewCanvasRef,
  onSelectTab,
  onSelectBadgeStyle,
  onSelectDimensionPreset,
  onSelectExportFormat,
  onExportGraphic,
  onCopyGraphicToClipboard,
  onDownloadSvg,
  onCopyText,
}) => {
  return (
    <div className="p-6 bg-zinc-50 dark:bg-[#09090b] border-t border-zinc-200 dark:border-zinc-800 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Trust badge share options"
          className="flex flex-wrap items-center gap-1 bg-white dark:bg-[#111116] p-1 rounded-xl border border-zinc-200 dark:border-zinc-800"
        >
          {(
            [
              { id: "graphic", label: "Header Graphic (PNG / JPEG)" },
              { id: "linkedin", label: "LinkedIn Post" },
              { id: "html", label: "HTML Embed" },
              { id: "markdown", label: "Markdown" },
              { id: "credential", label: "Credential Fields" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeEmbedTab === tab.id}
              onClick={() => onSelectTab(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                activeEmbedTab === tab.id
                  ? "bg-violet-700 text-white"
                  : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
            Card Style:
          </span>
          <div className="flex items-center gap-1 bg-white dark:bg-[#111116] p-1 rounded-xl border border-zinc-200 dark:border-zinc-800">
            {(
              [
                { id: "executive", label: "Obsidian Dark" },
                { id: "compact", label: "Compact Shield" },
                { id: "light", label: "White Studio" },
              ] as const
            ).map((st) => (
              <button
                key={st.id}
                type="button"
                aria-pressed={badgeStyle === st.id}
                onClick={() => onSelectBadgeStyle(st.id)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  badgeStyle === st.id
                    ? "bg-zinc-950 dark:bg-violet-700 text-white"
                    : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {activeEmbedTab === "graphic" ? (
        <TrustBadgeGraphicPanel
          dimensionPreset={dimensionPreset}
          exportFormat={exportFormat}
          copiedKey={copiedKey}
          effectiveScore={effectiveScore}
          credentialId={credentialId}
          profileDestinationUrl={profileDestinationUrl}
          previewCanvasRef={previewCanvasRef}
          onSelectDimensionPreset={onSelectDimensionPreset}
          onSelectExportFormat={onSelectExportFormat}
          onExportGraphic={onExportGraphic}
          onCopyGraphicToClipboard={onCopyGraphicToClipboard}
          onDownloadSvg={onDownloadSvg}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-4">
            <div className="p-5 rounded-xl bg-white dark:bg-[#111116] border border-zinc-200 dark:border-zinc-800 flex flex-col items-center justify-center min-h-[148px]">
              {badgeStyle === "compact" ? (
                <div className="inline-flex items-center rounded-lg overflow-hidden border border-violet-600/50 bg-[#09090b] shadow-sm">
                  <div className="px-3.5 py-2 bg-zinc-900 flex items-center gap-2 text-xs font-bold tracking-wider text-white">
                    <ShieldCheck className="w-4 h-4 text-violet-400" />
                    <span>VERIFIED TRUST</span>
                  </div>
                  <div className="px-3.5 py-2 bg-[#09090b] font-mono text-xs font-bold text-purple-300 tabular-nums">
                    {effectiveScore}% CREDIBILITY
                  </div>
                </div>
              ) : (
                <div
                  className={`w-full max-w-md rounded-xl p-4 border transition-colors flex items-center gap-4 shadow-sm ${
                    badgeStyle === "light"
                      ? "bg-white border-zinc-300 text-zinc-950"
                      : "bg-[#09090b] border-violet-600/40 text-white"
                  }`}
                >
                  <div className="w-20 h-20 rounded-xl bg-violet-600/10 border border-violet-600/30 flex flex-col items-center justify-center shrink-0">
                    <span className="text-2xl font-extrabold font-mono tabular-nums text-violet-600 dark:text-violet-400">
                      {effectiveScore}%
                    </span>
                    <span className="text-[8px] font-bold uppercase tracking-widest opacity-75">
                      CREDIBILITY
                    </span>
                    <span className="text-[8px] font-mono opacity-60 mt-0.5">
                      {credentialId}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-2 text-[10px]">
                      <span className="font-bold text-violet-700 dark:text-violet-300">
                        Verified Trust
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold opacity-70 truncate">
                        {resolvedTier}
                      </span>
                    </div>
                    <div className="text-sm font-bold truncate">{targetRole}</div>
                    <div className="text-[11px] font-mono opacity-75 truncate">
                      {cleanHandle}
                    </div>
                    <div className="text-[10px] opacity-60 pt-1 border-t border-current/10 truncate">
                      Endorsements · Work History · Education · Identity Verified
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onDownloadSvg}
                className="flex-1 px-3.5 py-2 rounded-xl bg-white dark:bg-[#111116] hover:bg-zinc-100 dark:hover:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs font-semibold text-zinc-900 dark:text-white transition-colors flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 text-violet-700 dark:text-violet-400" />
                <span>Download Badge (.SVG)</span>
              </button>
              <button
                type="button"
                onClick={() => onCopyText("badge-url", badgeSvgUrl)}
                className="px-3.5 py-2 rounded-xl bg-white dark:bg-[#111116] hover:bg-zinc-100 dark:hover:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs font-semibold text-zinc-900 dark:text-white transition-colors flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                {copiedKey === "badge-url" ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-violet-700 dark:text-violet-400" />
                    <span>Badge URL Copied</span>
                  </>
                ) : (
                  <>
                    <Link2 className="w-3.5 h-3.5" />
                    <span>Copy SVG URL</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 relative rounded-xl bg-white dark:bg-[#111116] border border-zinc-200 dark:border-zinc-800 p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-zinc-900 dark:text-zinc-200">
                {activeEmbedTab === "linkedin" &&
                  "LinkedIn Credibility Announcement Copy"}
                {activeEmbedTab === "html" &&
                  "Embeddable HTML Snippet for Portfolio"}
                {activeEmbedTab === "markdown" &&
                  "Markdown Badge for GitHub README"}
                {activeEmbedTab === "credential" &&
                  "LinkedIn Licenses & Certifications Fields"}
              </span>
              <button
                type="button"
                onClick={() => {
                  const map: Record<string, string> = {
                    linkedin: shareSnippets.linkedinPost,
                    html: shareSnippets.htmlEmbed,
                    markdown: shareSnippets.markdownEmbed,
                    credential: shareSnippets.credentialDetails,
                  };
                  onCopyText(activeEmbedTab, map[activeEmbedTab]);
                }}
                className="px-3 py-1 rounded-lg bg-violet-700 hover:bg-violet-600 text-white text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                {copiedKey === activeEmbedTab ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Snippet</span>
                  </>
                )}
              </button>
            </div>

            <pre className="p-3.5 rounded-lg bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800 text-[11px] font-mono text-zinc-800 dark:text-zinc-300 overflow-x-auto whitespace-pre-wrap leading-relaxed max-h-44">
              {activeEmbedTab === "linkedin" && shareSnippets.linkedinPost}
              {activeEmbedTab === "html" && shareSnippets.htmlEmbed}
              {activeEmbedTab === "markdown" && shareSnippets.markdownEmbed}
              {activeEmbedTab === "credential" && shareSnippets.credentialDetails}
            </pre>

            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              {activeEmbedTab === "linkedin" &&
                "Copy this post and attach your exported PNG or JPEG LinkedIn header graphic."}
              {activeEmbedTab === "html" &&
                "Paste this HTML block into your portfolio header or footer."}
              {activeEmbedTab === "markdown" &&
                "Add this Markdown snippet to your GitHub README.md."}
              {activeEmbedTab === "credential" &&
                "Paste these fields into LinkedIn -> Add Profile Section -> Licenses & Certifications."}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
