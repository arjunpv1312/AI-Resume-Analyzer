import React from "react";
import {
  Code,
  Copy,
  Check,
  Download,
  ExternalLink,
  Award,
  Image as ImageIcon,
} from "lucide-react";
import { toSafeExternalHref } from "../utils/safeUrl";
import {
  HeaderDimensionPreset,
  ImageExportFormat,
} from "../utils/trustBadgeRenderer";

interface TrustBadgeGraphicPanelProps {
  dimensionPreset: HeaderDimensionPreset;
  exportFormat: ImageExportFormat;
  copiedKey: string | null;
  effectiveScore: number;
  credentialId: string;
  profileDestinationUrl: string;
  previewCanvasRef: React.RefObject<HTMLCanvasElement | null>;
  onSelectDimensionPreset: (preset: HeaderDimensionPreset) => void;
  onSelectExportFormat: (format: ImageExportFormat) => void;
  onExportGraphic: (format: ImageExportFormat) => void;
  onCopyGraphicToClipboard: () => void;
  onDownloadSvg: () => void;
}

export const TrustBadgeGraphicPanel: React.FC<TrustBadgeGraphicPanelProps> = ({
  dimensionPreset,
  exportFormat,
  copiedKey,
  effectiveScore,
  credentialId,
  profileDestinationUrl,
  previewCanvasRef,
  onSelectDimensionPreset,
  onSelectExportFormat,
  onExportGraphic,
  onCopyGraphicToClipboard,
  onDownloadSvg,
}) => {
  const safeShareTarget =
    toSafeExternalHref(profileDestinationUrl) || "https://linkedin.com";

  return (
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
              aria-pressed={dimensionPreset === "post-header"}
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
              aria-pressed={dimensionPreset === "profile-banner"}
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
            Formatted for LinkedIn feed headers and featured media. Includes your
            verified score ({effectiveScore}%), credential ID (
            <span className="font-mono">{credentialId}</span>), and verification
            pillars.
          </p>
        </div>

        <div className="space-y-1.5">
          <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block">
            Image Format
          </span>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              aria-pressed={exportFormat === "png"}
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
              aria-pressed={exportFormat === "jpeg"}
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
              {dimensionPreset === "post-header" ? "Post Header" : "Banner"} (.
              {exportFormat.toUpperCase()})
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
  );
};
