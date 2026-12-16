import React from "react";
import {
  ShieldCheck,
  Code,
  Copy,
  Check,
  Download,
  ExternalLink,
  Award,
  Link2,
  Image as ImageIcon,
} from "lucide-react";
import { toSafeExternalHref } from "../utils/safeUrl";
import {
  BadgeStyleVariant,
  EmbedTabType,
  HeaderDimensionPreset,
  ImageExportFormat,
  TrustBadgeShareSnippets,
} from "../utils/trustBadgeRenderer";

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
  const safeShareTarget =
    toSafeExternalHref(profileDestinationUrl) || "https://linkedin.com";

  return (
    <div className="p-6 bg-zinc-50 dark:bg-[#09090b] border-t border-zinc-200 dark:border-zinc-800 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 bg-white dark:bg-[#111116] p-1 rounded-xl border border-zinc-200 dark:border-zinc-800">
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
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-violet-700 dark:text-violet-400" />
                <span className="text-xs font-bold text-zinc-950 dark:text-white">
                  {dimensionPreset === "post-header"
                    ? "LinkedIn Post Header (1200 × 627 px)"
                    : "LinkedIn Profile Banner (1584 × 396 px)"}
                </span>
              </div>
              <div className="flex items-center gap-1 bg-white dark:bg-[#111116] p-1 rounded-xl border border-zinc-200 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => onSelectDimensionPreset("post-header")}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    dimensionPreset === "post-header"
                      ? "bg-violet-700 text-white"
                      : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
                  }`}
                >
                  Post Header
                </button>
                <button
                  type="button"
                  onClick={() => onSelectDimensionPreset("profile-banner")}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    dimensionPreset === "profile-banner"
                      ? "bg-violet-700 text-white"
                      : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
                  }`}
                >
                  Profile Banner
                </button>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-white dark:bg-[#111116] border border-zinc-200 dark:border-zinc-800 overflow-hidden flex items-center justify-center">
              <canvas
                ref={previewCanvasRef}
                className="w-full h-auto rounded-lg border border-zinc-200 dark:border-zinc-800 shadow-sm"
              />
            </div>
          </div>

          <div className="lg:col-span-5 p-5 rounded-xl bg-white dark:bg-[#111116] border border-zinc-200 dark:border-zinc-800 space-y-4">
            <div>
              <h4 className="text-sm font-bold text-zinc-950 dark:text-white flex items-center gap-2">
                <Award className="w-4 h-4 text-violet-700 dark:text-violet-400" />
                <span>Export Shareable Graphic</span>
              </h4>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1 leading-relaxed">
                Formatted for LinkedIn feed headers and featured media. Includes
                your verified score ({effectiveScore}%), credential ID (
                <span className="font-mono">{credentialId}</span>), and
                verification pillars.
              </p>
            </div>

            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block">
                Image Format
              </span>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => onSelectExportFormat("png")}
                  className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                    exportFormat === "png"
                      ? "bg-violet-50 dark:bg-violet-950/50 border-violet-600 text-zinc-950 dark:text-white"
                      : "bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400"
                  }`}
                >
                  <div className="text-xs font-bold flex items-center justify-between">
                    <span>PNG (Lossless)</span>
                    {exportFormat === "png" && (
                      <Check className="w-3.5 h-3.5 text-violet-700 dark:text-violet-400" />
                    )}
                  </div>
                  <span className="text-[11px] text-zinc-500 dark:text-zinc-400 block mt-0.5">
                    Crisp vector-sharp edges
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onSelectExportFormat("jpeg")}
                  className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                    exportFormat === "jpeg"
                      ? "bg-violet-50 dark:bg-violet-950/50 border-violet-600 text-zinc-950 dark:text-white"
                      : "bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400"
                  }`}
                >
                  <div className="text-xs font-bold flex items-center justify-between">
                    <span>JPEG (95% HQ)</span>
                    {exportFormat === "jpeg" && (
                      <Check className="w-3.5 h-3.5 text-violet-700 dark:text-violet-400" />
                    )}
                  </div>
                  <span className="text-[11px] text-zinc-500 dark:text-zinc-400 block mt-0.5">
                    Compact feed upload size
                  </span>
                </button>
              </div>
            </div>

            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                onClick={() => onExportGraphic(exportFormat)}
                className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-violet-700 to-purple-700 hover:from-violet-600 hover:to-purple-600 text-white font-bold text-xs tracking-wide transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm"
              >
                <Download className="w-4 h-4" />
                <span>
                  Download{" "}
                  {dimensionPreset === "post-header" ? "Post Header" : "Banner"}{" "}
                  (.{exportFormat.toUpperCase()})
                </span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onCopyGraphicToClipboard}
                  className="py-2 px-3 rounded-xl bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-xs font-semibold text-zinc-800 dark:text-zinc-200 transition-colors flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  {copiedKey === "copy-graphic-img" ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-violet-700 dark:text-violet-400" />
                      <span>Image Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Image</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={onDownloadSvg}
                  className="py-2 px-3 rounded-xl bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-xs font-semibold text-zinc-800 dark:text-zinc-200 transition-colors flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Code className="w-3.5 h-3.5 text-violet-700 dark:text-violet-400" />
                  <span>Download .SVG</span>
                </button>
              </div>
            </div>

            <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-2">
              <span className="text-xs text-zinc-600 dark:text-zinc-400">
                Share externally:
              </span>
              <a
                href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(
                  safeShareTarget
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-1.5 rounded-lg bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 text-xs font-bold transition-colors flex items-center gap-1.5 whitespace-nowrap"
              >
                <span>Open LinkedIn Composer</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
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
