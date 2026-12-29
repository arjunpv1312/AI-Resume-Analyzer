import React, { useState, useRef, useEffect, useCallback } from "react";
import { X, Share2, Image as ImageIcon } from "lucide-react";
import {
  clampTrustCardScore,
  drawTrustScoreCardCanvas,
  type CardFormat,
  type CardTheme,
} from "../utils/trustScoreCardRenderer";
import { sanitizeDownloadFilenameStem } from "../utils/fileDownload";
import {
  buildTrustScorePostCaption,
  computeTrustCredentialId,
  ShareTrustScoreCaptionSection,
  ShareTrustScoreFooter,
} from "./ShareTrustScoreModalSections";

export interface ShareTrustScoreModalProps {
  isOpen: boolean;
  onClose: () => void;
  credibilityScore: number | null;
  credibilityTier?: string;
  linkedinUrl?: string;
  candidateName?: string;
  targetRole?: string;
  trustFactors?: Array<{
    name: string;
    score: number;
    weight?: string;
    status?: string;
  }>;
}

export const ShareTrustScoreModal: React.FC<ShareTrustScoreModalProps> = ({
  isOpen,
  onClose,
  credibilityScore,
  credibilityTier,
  linkedinUrl = "",
  candidateName = "Executive Candidate",
  targetRole = "Senior Technology Leader",
  trustFactors,
}) => {
  const [theme, setTheme] = useState<CardTheme>("obsidian-violet");
  const [format, setFormat] = useState<CardFormat>("post");
  const [customName, setCustomName] = useState(candidateName);
  const [copiedCaption, setCopiedCaption] = useState(false);
  const [copiedImage, setCopiedImage] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const copyCaptionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copyImageTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyCaptionTimerRef.current) clearTimeout(copyCaptionTimerRef.current);
      if (copyImageTimerRef.current) clearTimeout(copyImageTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (candidateName) {
      setCustomName(candidateName);
    }
  }, [candidateName]);

  const effectiveScore = clampTrustCardScore(credibilityScore, 86);

  const resolvedTier =
    credibilityTier ||
    (effectiveScore >= 85
      ? "Verified High Credibility"
      : effectiveScore >= 70
        ? "Strong Profile Credibility"
        : "Moderate Credibility");

  const cleanHandle = linkedinUrl.trim()
    ? linkedinUrl
        .trim()
        .replace(/^https?:\/\/(www\.)?linkedin\.com\/(in\/)?/i, "")
        .replace(/\/+$/, "")
    : "in/verified-leader";

  const credentialId = computeTrustCredentialId(
    customName,
    cleanHandle,
    effectiveScore
  );

  const factors =
    trustFactors && trustFactors.length > 0
      ? trustFactors.slice(0, 4)
      : [
          { name: "Endorsement & Skill Alignment", score: Math.min(98, effectiveScore + 2) },
          { name: "Work History Consistency", score: Math.min(99, effectiveScore + 4) },
          { name: "Education & Credential Audit", score: Math.max(75, effectiveScore - 1) },
          { name: "Identity & Seniority Match", score: Math.min(98, effectiveScore + 3) },
        ];

  const drawCard = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    drawTrustScoreCardCanvas(canvas, {
      theme,
      format,
      customName,
      targetRole,
      cleanHandle,
      effectiveScore,
      resolvedTier,
      credentialId,
      factors,
    });
  }, [
    theme,
    format,
    customName,
    targetRole,
    cleanHandle,
    effectiveScore,
    resolvedTier,
    credentialId,
    factors,
  ]);

  useEffect(() => {
    if (!isOpen) return;
    const timer = window.setTimeout(() => drawCard(), 50);
    return () => window.clearTimeout(timer);
  }, [isOpen, drawCard]);

  const handleDownload = (imgFormat: "png" | "jpeg" = "png") => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setIsExporting(true);

    try {
      const mime = imgFormat === "jpeg" ? "image/jpeg" : "image/png";
      const dataUrl = canvas.toDataURL(mime, 0.95);
      const safeStem = sanitizeDownloadFilenameStem(cleanHandle, "verified_leader");
      const link = document.createElement("a");
      link.download = `Verified-Trust-Score-${effectiveScore}-${safeStem}.${imgFormat}`;
      link.href = dataUrl;
      link.click();
    } finally {
      setIsExporting(false);
    }
  };

  const handleCopyImage = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    try {
      canvas.toBlob(async (blob) => {
        if (!blob) return;
        try {
          const item = new ClipboardItem({ "image/png": blob });
          await navigator.clipboard.write([item]);
          setCopiedImage(true);
          if (copyImageTimerRef.current) clearTimeout(copyImageTimerRef.current);
          copyImageTimerRef.current = setTimeout(() => setCopiedImage(false), 2200);
        } catch {
          handleDownload("png");
        }
      }, "image/png");
    } catch {
      handleDownload("png");
    }
  };

  const postCaption = buildTrustScorePostCaption({
    effectiveScore,
    resolvedTier,
    cleanHandle,
    targetRole,
    credentialId,
  });

  const handleCopyCaption = async () => {
    try {
      await navigator.clipboard.writeText(postCaption);
      setCopiedCaption(true);
      if (copyCaptionTimerRef.current) clearTimeout(copyCaptionTimerRef.current);
      copyCaptionTimerRef.current = setTimeout(() => setCopiedCaption(false), 2200);
    } catch (err) {
      console.warn("Clipboard copy failed:", err);
    }
  };

  const handleNativeShare = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (navigator.share) {
      try {
        canvas.toBlob(async (blob) => {
          if (!blob) return;
          const file = new File([blob], `Trust-Score-${effectiveScore}.png`, {
            type: "image/png",
          });
          await navigator.share({
            title: `Verified Trust Score: ${effectiveScore}%`,
            text: postCaption,
            files: [file],
          });
        });
        return;
      } catch {
        handleCopyCaption();
      }
    } else {
      handleCopyCaption();
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[130] flex items-center justify-center p-4 md:p-6 bg-black/75 backdrop-blur-md overflow-y-auto">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-trust-score-modal-title"
        className="max-w-4xl w-full bg-white dark:bg-[#111116] border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-2xl overflow-hidden my-auto text-zinc-950 dark:text-zinc-100 flex flex-col max-h-[92vh]"
      >
        <span className="sr-only" role="status" aria-live="polite">
          {copiedCaption
            ? "LinkedIn post caption copied to clipboard."
            : copiedImage
              ? "Trust score card image copied to clipboard."
              : ""}
        </span>

        {/* Header */}
        <div className="p-6 bg-zinc-50 dark:bg-[#111116] border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-xl bg-violet-100 dark:bg-violet-950/60 border border-violet-200 dark:border-violet-800/60 flex items-center justify-center text-violet-700 dark:text-violet-300">
              <Share2 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3
                  id="share-trust-score-modal-title"
                  className="text-lg font-bold font-display tracking-tight text-zinc-950 dark:text-white"
                >
                  Share My Trust Score
                </h3>
                <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  · Social Card Studio
                </span>
              </div>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 font-medium">
                High-resolution social media graphic card for LinkedIn posts and profile headers
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="h-9 w-9 rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white transition-colors flex items-center justify-center cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-6 md:p-8 space-y-6 overflow-y-auto flex-1">
          {/* Customization Toolbar */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-xl bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800">
            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block">
                Graphic Format
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  aria-pressed={format === "post"}
                  onClick={() => setFormat("post")}
                  className={`flex-1 py-1.5 px-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    format === "post"
                      ? "bg-violet-700 text-white"
                      : "bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300"
                  }`}
                >
                  Post (1200×628)
                </button>
                <button
                  type="button"
                  aria-pressed={format === "banner"}
                  onClick={() => setFormat("banner")}
                  className={`flex-1 py-1.5 px-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    format === "banner"
                      ? "bg-violet-700 text-white"
                      : "bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300"
                  }`}
                >
                  Banner (1584×396)
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block">
                Card Palette
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  aria-pressed={theme === "obsidian-violet"}
                  onClick={() => setTheme("obsidian-violet")}
                  className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    theme === "obsidian-violet"
                      ? "bg-zinc-950 text-white border border-violet-500"
                      : "bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300"
                  }`}
                >
                  Obsidian
                </button>
                <button
                  type="button"
                  aria-pressed={theme === "royal-purple"}
                  onClick={() => setTheme("royal-purple")}
                  className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    theme === "royal-purple"
                      ? "bg-purple-700 text-white"
                      : "bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300"
                  }`}
                >
                  Royal
                </button>
                <button
                  type="button"
                  aria-pressed={theme === "clean-white"}
                  onClick={() => setTheme("clean-white")}
                  className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    theme === "clean-white"
                      ? "bg-zinc-200 text-zinc-950 font-bold"
                      : "bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300"
                  }`}
                >
                  White
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="share-card-display-name"
                className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block"
              >
                Card Display Name
              </label>
              <input
                id="share-card-display-name"
                type="text"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="Candidate Name"
                className="w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg px-3 py-1.5 text-xs text-zinc-950 dark:text-white focus:outline-none focus:border-violet-600"
              />
            </div>
          </div>

          {/* Live Canvas Preview */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-zinc-600 dark:text-zinc-400 px-1">
              <span className="font-semibold flex items-center gap-1.5">
                <ImageIcon className="w-3.5 h-3.5 text-violet-700 dark:text-violet-400" />
                <span>High-Resolution Graphic Preview</span>
              </span>
              <span className="font-mono text-[11px] text-violet-700 dark:text-violet-300">
                {format === "post"
                  ? "1200 × 628 px (LinkedIn Post)"
                  : "1584 × 396 px (Banner)"}
              </span>
            </div>

            <div className="w-full bg-zinc-100 dark:bg-[#09090b] p-2 md:p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 overflow-hidden flex items-center justify-center">
              <canvas
                ref={canvasRef}
                className="w-full h-auto max-h-[380px] rounded-lg shadow-md object-contain border border-zinc-200 dark:border-zinc-800"
              />
            </div>
          </div>

          {/* LinkedIn Post Copy Area */}
          <ShareTrustScoreCaptionSection
            postCaption={postCaption}
            copiedCaption={copiedCaption}
            onCopyCaption={handleCopyCaption}
          />
        </div>

        {/* Footer Actions */}
        <ShareTrustScoreFooter
          copiedImage={copiedImage}
          isExporting={isExporting}
          onCopyImage={handleCopyImage}
          onDownload={handleDownload}
          onNativeShare={handleNativeShare}
        />
      </div>
    </div>
  );
};
