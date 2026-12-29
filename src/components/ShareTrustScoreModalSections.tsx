import React from "react";
import { Share2, Download, Copy, Check } from "lucide-react";

export function computeTrustCredentialId(
  customName: string,
  cleanHandle: string,
  effectiveScore: number
): string {
  const hash = Math.abs(
    (customName + cleanHandle + effectiveScore)
      .split("")
      .reduce((acc, c) => (acc << 5) - acc + c.charCodeAt(0), 0)
  )
    .toString(16)
    .toUpperCase()
    .slice(0, 6);
  return `VT-${effectiveScore}-${hash}`;
}

export function buildTrustScorePostCaption(params: {
  effectiveScore: number;
  resolvedTier: string;
  cleanHandle: string;
  targetRole: string;
  credentialId: string;
}): string {
  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://resume-studio.app";
  return `Verified Trust Credential: ${params.effectiveScore}% LinkedIn Credibility Score (${params.resolvedTier})

I completed a cross-vector credibility audit of my LinkedIn profile (${params.cleanHandle}) against my executive resume for ${params.targetRole} mandates.

Verification ID: ${params.credentialId}
• Endorsement & Skill Consistency Verified
• Work History & Milestone Metrics Audited
• Education & Public Identity Alignment Authenticated

Audited via Career Intelligence Studio: ${origin}`;
}

interface ShareTrustScoreCaptionSectionProps {
  postCaption: string;
  copiedCaption: boolean;
  onCopyCaption: () => void;
}

export const ShareTrustScoreCaptionSection: React.FC<
  ShareTrustScoreCaptionSectionProps
> = ({ postCaption, copiedCaption, onCopyCaption }) => (
  <div className="p-4 rounded-xl bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800 space-y-2.5">
    <div className="flex items-center justify-between">
      <span className="text-xs font-bold text-zinc-900 dark:text-zinc-200">
        Pre-Formatted LinkedIn Post Copy
      </span>
      <button
        type="button"
        onClick={onCopyCaption}
        className="px-3 py-1 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 hover:border-violet-500 text-violet-700 dark:text-violet-300 text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
      >
        {copiedCaption ? (
          <>
            <Check className="w-3.5 h-3.5" />
            <span>Copied Caption</span>
          </>
        ) : (
          <>
            <Copy className="w-3.5 h-3.5" />
            <span>Copy Caption</span>
          </>
        )}
      </button>
    </div>
    <pre className="text-[11px] font-sans text-zinc-700 dark:text-zinc-300 bg-white dark:bg-[#111116] p-3 rounded-lg border border-zinc-200 dark:border-zinc-800 overflow-x-auto whitespace-pre-wrap leading-relaxed">
      {postCaption}
    </pre>
  </div>
);

interface ShareTrustScoreFooterProps {
  copiedImage: boolean;
  isExporting: boolean;
  onCopyImage: () => void;
  onDownload: (imgFormat: "png" | "jpeg") => void;
  onNativeShare: () => void;
}

export const ShareTrustScoreFooter: React.FC<ShareTrustScoreFooterProps> = ({
  copiedImage,
  isExporting,
  onCopyImage,
  onDownload,
  onNativeShare,
}) => (
  <div className="p-5 bg-zinc-50 dark:bg-[#111116] border-t border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={onCopyImage}
        className="px-4 py-2 rounded-xl bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 text-xs font-semibold transition-colors flex items-center gap-2 cursor-pointer"
      >
        {copiedImage ? (
          <>
            <Check className="w-4 h-4 text-violet-700 dark:text-violet-400" />
            <span>Copied to Clipboard</span>
          </>
        ) : (
          <>
            <Copy className="w-4 h-4 text-violet-700 dark:text-violet-400" />
            <span>Copy Card Image</span>
          </>
        )}
      </button>

      <button
        type="button"
        onClick={() => onDownload("jpeg")}
        disabled={isExporting}
        className="px-4 py-2 rounded-xl bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 text-xs font-semibold transition-colors flex items-center gap-2 cursor-pointer disabled:opacity-50"
      >
        <Download className="w-4 h-4 text-zinc-500 dark:text-zinc-400" />
        <span>JPEG</span>
      </button>
    </div>

    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={onNativeShare}
        className="px-4 py-2 rounded-xl bg-violet-50 dark:bg-violet-950/50 hover:bg-violet-100 dark:hover:bg-violet-950 border border-violet-200 dark:border-violet-800/60 text-violet-700 dark:text-violet-300 text-xs font-semibold transition-colors flex items-center gap-2 cursor-pointer"
      >
        <Share2 className="w-4 h-4" />
        <span>Share Post</span>
      </button>

      <button
        type="button"
        onClick={() => onDownload("png")}
        disabled={isExporting}
        className="px-5 py-2 rounded-xl bg-gradient-to-r from-violet-700 to-purple-700 hover:from-violet-600 hover:to-purple-600 text-white font-bold text-xs transition-all shadow-sm active:scale-[0.98] cursor-pointer flex items-center gap-2 disabled:opacity-50"
      >
        <Download className="w-4 h-4" />
        <span>Download High-Res PNG</span>
      </button>
    </div>
  </div>
);
