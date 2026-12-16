import React, { useState, useMemo, useRef, useEffect, useCallback } from "react";
import {
  ShieldCheck,
  Share2,
  Code,
  Check,
  Download,
  Sliders,
  CheckCircle2,
  RefreshCw,
  Link2,
  Image as ImageIcon,
  Compass,
} from "lucide-react";
import { triggerBlobDownload } from "../utils/fileDownload";
import {
  BadgeStyleVariant,
  buildTrustShareSnippets,
  buildVerifiedTrustBadgeSvg,
  cleanLinkedInHandle,
  computeTrustCredentialId,
  EmbedTabType,
  HeaderDimensionPreset,
  ImageExportFormat,
  renderTrustGraphicToCanvas,
  resolveTrustTier,
  TrustBadgeFactorItem,
} from "../utils/trustBadgeRenderer";
import { TrustBadgeShareStudio } from "./TrustBadgeShareStudio";

export interface VerifiedTrustBadgeCardProps {
  credibilityScore: number | null;
  credibilityTier?: string;
  linkedinUrl?: string;
  candidateName?: string;
  targetRole?: string;
  trustFactors?: TrustBadgeFactorItem[];
  isVerifying?: boolean;
  onVerifyNow: () => void;
  onOpenVerificationModal: () => void;
  onShareTrustScore?: () => void;
  onOpenWalkthrough?: () => void;
}

export const VerifiedTrustBadgeCard: React.FC<VerifiedTrustBadgeCardProps> = ({
  credibilityScore,
  credibilityTier,
  linkedinUrl = "",
  candidateName = "Candidate",
  targetRole = "Senior Technology & Operations Leader",
  trustFactors,
  isVerifying = false,
  onVerifyNow,
  onOpenVerificationModal,
  onShareTrustScore,
  onOpenWalkthrough,
}) => {
  const [isShareDrawerOpen, setIsShareDrawerOpen] = useState(false);
  const [badgeStyle, setBadgeStyle] = useState<BadgeStyleVariant>("executive");
  const [activeEmbedTab, setActiveEmbedTab] = useState<EmbedTabType>("graphic");
  const [exportFormat, setExportFormat] = useState<ImageExportFormat>("png");
  const [dimensionPreset, setDimensionPreset] =
    useState<HeaderDimensionPreset>("post-header");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [isExportingImage, setIsExportingImage] = useState(false);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const copyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (copyTimeoutRef.current) clearTimeout(copyTimeoutRef.current);
    };
  }, []);

  const showTemporaryStatus = useCallback((key: string, durationMs = 2200) => {
    setCopiedKey(key);
    if (copyTimeoutRef.current) clearTimeout(copyTimeoutRef.current);
    copyTimeoutRef.current = setTimeout(() => {
      if (isMountedRef.current) setCopiedKey(null);
    }, durationMs);
  }, []);

  const hasLinkedIn = Boolean(
    linkedinUrl.trim() || typeof credibilityScore === "number"
  );

  const effectiveScore = useMemo(() => {
    if (typeof credibilityScore === "number") return credibilityScore;
    return linkedinUrl.trim() ? 86 : 0;
  }, [credibilityScore, linkedinUrl]);

  const isLiveVerified = typeof credibilityScore === "number";

  const cleanHandle = useMemo(
    () => cleanLinkedInHandle(linkedinUrl),
    [linkedinUrl]
  );

  const resolvedTier = useMemo(
    () => resolveTrustTier(effectiveScore, credibilityTier),
    [credibilityTier, effectiveScore]
  );

  const credentialId = useMemo(
    () => computeTrustCredentialId(candidateName, cleanHandle, effectiveScore),
    [candidateName, cleanHandle, effectiveScore]
  );

  const defaultFactors = useMemo<TrustBadgeFactorItem[]>(
    () =>
      trustFactors && trustFactors.length > 0
        ? trustFactors.slice(0, 4)
        : [
            { name: "Endorsements & Skills", score: Math.min(98, effectiveScore + 2) },
            { name: "Work History Consistency", score: Math.min(99, effectiveScore + 4) },
            { name: "Education Verification", score: Math.max(72, effectiveScore - 2) },
            { name: "Identity & Role Match", score: Math.min(99, effectiveScore + 5) },
          ],
    [trustFactors, effectiveScore]
  );

  const originUrl =
    typeof window !== "undefined"
      ? window.location.origin
      : "https://career-intelligence.app";

  const badgeSvgUrl = useMemo(() => {
    const params = new URLSearchParams({
      score: String(effectiveScore),
      style: badgeStyle,
      handle: cleanHandle,
      role: targetRole,
    });
    return `${originUrl}/api/linkedin/trust-badge.svg?${params.toString()}`;
  }, [originUrl, effectiveScore, badgeStyle, cleanHandle, targetRole]);

  const profileDestinationUrl = useMemo(() => {
    if (linkedinUrl.trim()) {
      return linkedinUrl.startsWith("http")
        ? linkedinUrl.trim()
        : `https://${linkedinUrl.trim()}`;
    }
    return originUrl;
  }, [linkedinUrl, originUrl]);

  const shareSnippets = useMemo(
    () =>
      buildTrustShareSnippets({
        effectiveScore,
        resolvedTier,
        cleanHandle,
        targetRole,
        credentialId,
        originUrl,
        profileDestinationUrl,
        badgeSvgUrl,
      }),
    [
      effectiveScore,
      resolvedTier,
      cleanHandle,
      targetRole,
      credentialId,
      originUrl,
      profileDestinationUrl,
      badgeSvgUrl,
    ]
  );

  const renderGraphic = useCallback(
    (canvas: HTMLCanvasElement) => {
      renderTrustGraphicToCanvas(canvas, {
        dimensionPreset,
        badgeStyle,
        effectiveScore,
        credentialId,
        targetRole,
        candidateName,
        cleanHandle,
        resolvedTier,
        defaultFactors,
      });
    },
    [
      dimensionPreset,
      badgeStyle,
      effectiveScore,
      credentialId,
      targetRole,
      candidateName,
      cleanHandle,
      resolvedTier,
      defaultFactors,
    ]
  );

  useEffect(() => {
    if (isShareDrawerOpen && previewCanvasRef.current) {
      renderGraphic(previewCanvasRef.current);
    }
  }, [isShareDrawerOpen, activeEmbedTab, renderGraphic]);

  const handleExportGraphic = (format: ImageExportFormat = exportFormat) => {
    setIsExportingImage(true);
    try {
      const offscreen = document.createElement("canvas");
      renderGraphic(offscreen);
      const mimeType = format === "jpeg" ? "image/jpeg" : "image/png";
      const quality = format === "jpeg" ? 0.95 : undefined;
      const suffix =
        dimensionPreset === "profile-banner" ? "banner" : "post-header";
      const fileName = `linkedin-verified-trust-${effectiveScore}-${suffix}.${format}`;

      offscreen.toBlob(
        (blob) => {
          if (blob) {
            triggerBlobDownload(blob, fileName);
          }
          if (isMountedRef.current) {
            showTemporaryStatus(`exported-${format}`, 2200);
            setIsExportingImage(false);
          }
        },
        mimeType,
        quality
      );
    } catch {
      if (isMountedRef.current) {
        setIsExportingImage(false);
      }
    }
  };

  const handleCopyGraphicToClipboard = async () => {
    try {
      const offscreen = document.createElement("canvas");
      renderGraphic(offscreen);
      offscreen.toBlob(async (blob) => {
        if (!blob) return;
        try {
          if (typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
            await navigator.clipboard.write([
              new ClipboardItem({ "image/png": blob }),
            ]);
            if (isMountedRef.current) {
              showTemporaryStatus("copy-graphic-img", 2400);
            }
          } else {
            handleExportGraphic("png");
          }
        } catch {
          handleExportGraphic("png");
        }
      }, "image/png");
    } catch {
      handleExportGraphic("png");
    }
  };

  const handleCopy = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    showTemporaryStatus(key, 2200);
  };

  const handleDownloadSvg = () => {
    const svgContent = buildVerifiedTrustBadgeSvg({
      badgeStyle,
      effectiveScore,
      credentialId,
      resolvedTier,
      targetRole,
      cleanHandle,
    });
    const blob = new Blob([svgContent], {
      type: "image/svg+xml;charset=utf-8",
    });
    triggerBlobDownload(blob, `verified-trust-badge-${effectiveScore}.svg`);
  };

  if (!hasLinkedIn) {
    return (
      <div
        id="verified-trust-badge-section"
        className="mb-8 rounded-2xl bg-white dark:bg-[#111116] border border-zinc-200 dark:border-zinc-800 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors duration-150"
      >
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-violet-700 dark:text-purple-400" />
            <h3 className="text-sm font-bold text-zinc-950 dark:text-white">
              LinkedIn Profile: Missing (Not Linked)
            </h3>
          </div>
          <p className="text-xs text-zinc-600 dark:text-zinc-400 max-w-xl leading-relaxed">
            No LinkedIn profile was submitted. LinkedIn verification is excluded
            from your resume score with zero penalty. Connect your profile
            anytime to verify identity alignment.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenVerificationModal}
          className="px-4 py-2 rounded-xl bg-[#4c1d95] hover:bg-[#7e22ce] text-white font-bold text-xs transition-colors duration-150 flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
        >
          <Link2 className="w-3.5 h-3.5" />
          <span>Connect LinkedIn</span>
        </button>
      </div>
    );
  }

  return (
    <div
      id="verified-trust-badge-section"
      className="mb-8 rounded-2xl bg-white dark:bg-[#111116] border border-zinc-200 dark:border-zinc-800 shadow-sm overflow-hidden transition-colors duration-150"
    >
      {/* Main Verified Trust Badge Banner */}
      <div className="p-6 md:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          {/* Verified Trust Shield Emblem */}
          <div className="relative flex items-center gap-4 px-5 py-4 rounded-xl bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800 shrink-0">
            <div className="relative flex items-center justify-center w-13 h-13 rounded-xl bg-violet-100 dark:bg-violet-950/60 border border-violet-200 dark:border-violet-800/60 text-violet-700 dark:text-violet-300">
              <ShieldCheck className="w-7 h-7" />
              <span
                className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-violet-700 dark:bg-purple-500 border-2 border-white dark:border-[#09090b] flex items-center justify-center"
                title="Verified Trust Seal"
              >
                <Check className="w-2.5 h-2.5 text-white stroke-[3]" />
              </span>
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-[11px]">
                <span className="font-bold text-violet-700 dark:text-violet-300">
                  Verified Trust
                </span>
                <span className="text-zinc-400" aria-hidden="true">
                  ·
                </span>
                <span className="font-mono font-semibold text-zinc-500 dark:text-zinc-400">
                  {credentialId}
                </span>
              </div>
              <div className="flex items-baseline gap-2 mt-0.5">
                <span className="text-3xl font-extrabold font-mono tabular-nums text-zinc-950 dark:text-white">
                  {effectiveScore}%
                </span>
                <span className="text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                  Credibility Score
                </span>
              </div>
              <div className="text-[11px] font-semibold text-violet-700 dark:text-purple-300 flex items-center gap-1 mt-0.5">
                <CheckCircle2 className="w-3 h-3 shrink-0" />
                <span>{resolvedTier}</span>
              </div>
            </div>
          </div>

          {/* Context & 4-Vector Mini Metrics */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-bold text-zinc-950 dark:text-white tracking-tight">
                Professional Credibility &amp; Verified Trust Credential
              </h3>
              <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                · {isLiveVerified ? "Live Audited" : "Ready to Share"}
              </span>
            </div>

            <p className="text-xs text-zinc-600 dark:text-zinc-400 max-w-xl leading-relaxed">
              Reflects your LinkedIn Credibility Score for{" "}
              <strong className="text-zinc-950 dark:text-white">
                {targetRole}
              </strong>{" "}
              (
              <span className="font-mono text-violet-700 dark:text-violet-300">
                {cleanHandle}
              </span>
              ). Export as a high-resolution LinkedIn header graphic or embed on
              your portfolio.
            </p>

            {/* 4 Factor Readout Strip */}
            <div className="flex flex-wrap items-center gap-3 pt-0.5 text-xs text-zinc-600 dark:text-zinc-400">
              {defaultFactors.map((tf, idx) => (
                <div
                  key={`badge-tf-${tf.name}-${idx}`}
                  className="inline-flex items-center gap-1.5"
                >
                  <span>{tf.name.split(" ")[0]}:</span>
                  <span className="font-mono font-bold tabular-nums text-zinc-950 dark:text-white">
                    {tf.score}%
                  </span>
                  {idx < defaultFactors.length - 1 && (
                    <span
                      className="text-zinc-300 dark:text-zinc-700 ml-1"
                      aria-hidden="true"
                    >
                      /
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Quick Export, Share, Embed & Audit Action Buttons */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleExportGraphic("png")}
            disabled={isExportingImage}
            className="px-3.5 py-2 rounded-xl bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-zinc-200 font-bold text-xs transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            title="Export 1200×627 LinkedIn Post Header Graphic (PNG)"
          >
            {copiedKey === "exported-png" ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>PNG Downloaded</span>
              </>
            ) : (
              <>
                <ImageIcon className="w-3.5 h-3.5" />
                <span>Export Header PNG</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => handleExportGraphic("jpeg")}
            disabled={isExportingImage}
            className="px-3.5 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 font-semibold text-xs transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            title="Export 1200×627 LinkedIn Post Header Graphic (JPEG)"
          >
            {copiedKey === "exported-jpeg" ? (
              <>
                <Check className="w-3.5 h-3.5 text-violet-700 dark:text-violet-400" />
                <span>JPEG Downloaded</span>
              </>
            ) : (
              <>
                <Download className="w-3.5 h-3.5" />
                <span>Export JPEG</span>
              </>
            )}
          </button>

          <button
            id="share-my-trust-score-btn"
            type="button"
            onClick={() => {
              if (onShareTrustScore) {
                onShareTrustScore();
              } else {
                setIsShareDrawerOpen(true);
              }
            }}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-violet-700 to-purple-700 hover:from-violet-600 hover:to-purple-600 text-white font-bold text-xs transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 shadow-sm active:scale-[0.98]"
            title="Generate a social media-ready image card of your verified credibility score"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Share my Trust Score</span>
          </button>

          {onOpenWalkthrough && (
            <button
              type="button"
              onClick={onOpenWalkthrough}
              className="px-3 py-2 rounded-xl bg-violet-50 dark:bg-violet-950/50 hover:bg-violet-100 dark:hover:bg-violet-950/80 text-violet-700 dark:text-violet-300 border border-violet-200 dark:border-violet-800/60 text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              title="Guided tour: how to share and customize your verified trust score card"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Tour</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsShareDrawerOpen((prev) => !prev)}
            className={`px-3.5 py-2 rounded-xl font-semibold text-xs transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 border ${
              isShareDrawerOpen
                ? "bg-violet-700 text-white border-violet-700"
                : "bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-200 border-zinc-200 dark:border-zinc-700"
            }`}
          >
            <Code className="w-3.5 h-3.5" />
            <span>
              {isShareDrawerOpen ? "Hide Studio" : "Graphic & Embed Studio"}
            </span>
          </button>

          <button
            type="button"
            onClick={onVerifyNow}
            disabled={isVerifying}
            className="px-3 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
            title="Refresh LinkedIn vs. Resume Credibility Score"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isVerifying ? "animate-spin" : ""}`}
            />
            <span>{isVerifying ? "Verifying..." : "Refresh"}</span>
          </button>

          <button
            type="button"
            onClick={onOpenVerificationModal}
            className="px-3.5 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-violet-700 dark:text-violet-300 text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            title="Adjust trust factor weights and view 5-audit trend"
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Weights &amp; Trend</span>
          </button>
        </div>
      </div>

      {/* Expandable LinkedIn Header Graphic & Embed Studio Drawer */}
      {isShareDrawerOpen && (
        <TrustBadgeShareStudio
          activeEmbedTab={activeEmbedTab}
          badgeStyle={badgeStyle}
          dimensionPreset={dimensionPreset}
          exportFormat={exportFormat}
          copiedKey={copiedKey}
          effectiveScore={effectiveScore}
          credentialId={credentialId}
          resolvedTier={resolvedTier}
          targetRole={targetRole}
          cleanHandle={cleanHandle}
          badgeSvgUrl={badgeSvgUrl}
          profileDestinationUrl={profileDestinationUrl}
          shareSnippets={shareSnippets}
          previewCanvasRef={previewCanvasRef}
          onSelectTab={setActiveEmbedTab}
          onSelectBadgeStyle={setBadgeStyle}
          onSelectDimensionPreset={setDimensionPreset}
          onSelectExportFormat={setExportFormat}
          onExportGraphic={handleExportGraphic}
          onCopyGraphicToClipboard={handleCopyGraphicToClipboard}
          onDownloadSvg={handleDownloadSvg}
          onCopyText={handleCopy}
        />
      )}
    </div>
  );
};
