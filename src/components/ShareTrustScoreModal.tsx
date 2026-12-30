import React, { useState, useRef, useEffect, useCallback } from "react";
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
import {
  ShareTrustScoreCanvasPreview,
  ShareTrustScoreFormatSelector,
  ShareTrustScoreHeader,
  ShareTrustScorePaletteSelector,
} from "./ShareTrustScoreChrome";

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
        <ShareTrustScoreHeader onClose={onClose} />

        {/* Modal Scrollable Body */}
        <div className="p-6 md:p-8 space-y-6 overflow-y-auto flex-1">
          {/* Customization Toolbar */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-xl bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800">
            <ShareTrustScoreFormatSelector format={format} onChangeFormat={setFormat} />
            <ShareTrustScorePaletteSelector theme={theme} onChangeTheme={setTheme} />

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
          <ShareTrustScoreCanvasPreview canvasRef={canvasRef} format={format} />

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
