import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { triggerBlobDownload } from "../utils/fileDownload";
import { toSafeExternalHref } from "../utils/safeUrl";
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

function clampScore(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

export interface UseTrustBadgeExportsOptions {
  credibilityScore: number | null;
  credibilityTier?: string;
  linkedinUrl: string;
  candidateName: string;
  targetRole: string;
  trustFactors?: TrustBadgeFactorItem[];
}

export function useTrustBadgeExports({
  credibilityScore,
  credibilityTier,
  linkedinUrl,
  candidateName,
  targetRole,
  trustFactors,
}: UseTrustBadgeExportsOptions) {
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

  const isLiveVerified =
    typeof credibilityScore === "number" && Number.isFinite(credibilityScore);
  const hasLinkedIn = Boolean(linkedinUrl.trim() || isLiveVerified);

  const effectiveScore = useMemo(() => {
    if (isLiveVerified) return clampScore(credibilityScore as number);
    return linkedinUrl.trim() ? 86 : 0;
  }, [credibilityScore, isLiveVerified, linkedinUrl]);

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
    const safeUrl = linkedinUrl.trim() ? toSafeExternalHref(linkedinUrl.trim()) : null;
    return safeUrl || originUrl;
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
    navigator.clipboard?.writeText?.(text).catch(() => {});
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

  return {
    isShareDrawerOpen,
    setIsShareDrawerOpen,
    badgeStyle,
    setBadgeStyle,
    activeEmbedTab,
    setActiveEmbedTab,
    exportFormat,
    setExportFormat,
    dimensionPreset,
    setDimensionPreset,
    copiedKey,
    isExportingImage,
    previewCanvasRef,
    hasLinkedIn,
    isLiveVerified,
    effectiveScore,
    cleanHandle,
    resolvedTier,
    credentialId,
    defaultFactors,
    badgeSvgUrl,
    profileDestinationUrl,
    shareSnippets,
    handleExportGraphic,
    handleCopyGraphicToClipboard,
    handleCopy,
    handleDownloadSvg,
  };
}
