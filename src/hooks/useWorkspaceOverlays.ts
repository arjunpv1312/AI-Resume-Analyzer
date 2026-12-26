import { useState, useRef, useEffect, useCallback } from "react";
import type { AtsChatMessage } from "../types";

export const LINKEDIN_SHARE_COPY =
  "Just analyzed my resume with Resume Studio! Clear ATS scoring, skill gap analysis, and actionable bullet fixes. #CareerDevelopment #ResumeTips";

export const createInitialCopilotMessages = (): AtsChatMessage[] => [
  {
    id: "copilot_init",
    role: "model",
    text: "I scanned your resume against the target role. Ask what is missing for a crisp breakdown, or click any quick gap check to get one-click resume fixes.",
    timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    persona: "scanner",
    modelUsed: "gemini-4-hydrogen",
    followUpPrompts: [
      "Find what is missing for this job",
      "Fix my weakest bullets",
    ],
  },
];

export function computeSafeKeywordAnchor(
  rect: { bottom: number; left: number },
  viewportWidth: number,
  scrollX: number,
  scrollY: number
): { top: number; left: number } {
  const safeBottom = Number.isFinite(rect.bottom) ? rect.bottom : 0;
  const safeLeft = Number.isFinite(rect.left) ? rect.left : 0;
  const safeScrollX = Number.isFinite(scrollX) ? scrollX : 0;
  const safeScrollY = Number.isFinite(scrollY) ? scrollY : 0;
  const safeWidth = Number.isFinite(viewportWidth) && viewportWidth > 0 ? viewportWidth : 1024;
  const maxLeft = Math.max(16, safeWidth - 380);
  return {
    top: Math.max(16, safeBottom + safeScrollY + 8),
    left: Math.min(maxLeft, Math.max(16, safeLeft + safeScrollX - 40)),
  };
}

export function useWorkspaceOverlays() {
  const [isTraceDrawerOpen, setIsTraceDrawerOpen] = useState(false);
  const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [isConnectLinkedInModalOpen, setIsConnectLinkedInModalOpen] = useState(false);
  const [isLinkedInModalOpen, setIsLinkedInModalOpen] = useState(false);
  const [isPurgePromptOpen, setIsPurgePromptOpen] = useState(false);
  const [isResumeBuilderOpen, setIsResumeBuilderOpen] = useState(false);
  const [isCopilotDrawerOpen, setIsCopilotDrawerOpen] = useState(false);
  const [isComparisonModalOpen, setIsComparisonModalOpen] = useState(false);
  const [isPdfPreviewOpen, setIsPdfPreviewOpen] = useState(false);
  const [isLinkedInVerificationModalOpen, setIsLinkedInVerificationModalOpen] = useState(false);
  const [isShareTrustScoreOpen, setIsShareTrustScoreOpen] = useState(false);
  const [isTrustScoreWalkthroughOpen, setIsTrustScoreWalkthroughOpen] = useState(false);

  const [isSessionPurged, setIsSessionPurged] = useState(false);
  const [copiedText, setCopiedText] = useState(false);

  const isMountedRef = useRef(true);
  const purgeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scrollTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (purgeTimeoutRef.current) clearTimeout(purgeTimeoutRef.current);
      if (copyTimeoutRef.current) clearTimeout(copyTimeoutRef.current);
      if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current);
    };
  }, []);

  const copyToClipboard = useCallback((text: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedText(true);
    if (copyTimeoutRef.current) clearTimeout(copyTimeoutRef.current);
    copyTimeoutRef.current = setTimeout(() => {
      if (isMountedRef.current) setCopiedText(false);
    }, 2000);
  }, []);

  const triggerPurgeBanner = useCallback(() => {
    setIsSessionPurged(true);
    setIsPurgePromptOpen(false);
    if (purgeTimeoutRef.current) clearTimeout(purgeTimeoutRef.current);
    purgeTimeoutRef.current = setTimeout(() => {
      if (isMountedRef.current) setIsSessionPurged(false);
    }, 3000);
  }, []);

  const scheduleScrollToSection = useCallback(
    (sectionId: string, block: ScrollLogicalPosition) => {
      if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current);
      scrollTimeoutRef.current = setTimeout(() => {
        if (!isMountedRef.current) return;
        const el = document.getElementById(sectionId);
        if (el) el.scrollIntoView({ behavior: "smooth", block });
      }, 50);
    },
    []
  );

  const closeAllWorkspaceOverlays = useCallback(() => {
    setIsCopilotDrawerOpen(false);
    setIsHistoryOpen(false);
    setIsComparisonModalOpen(false);
    setIsPdfPreviewOpen(false);
    setIsResumeBuilderOpen(false);
    setIsLinkedInModalOpen(false);
    setIsConnectLinkedInModalOpen(false);
    setIsLinkedInVerificationModalOpen(false);
    setIsShareTrustScoreOpen(false);
    setIsTrustScoreWalkthroughOpen(false);
    setIsExportMenuOpen(false);
    setIsTraceDrawerOpen(false);
  }, []);

  return {
    isTraceDrawerOpen,
    setIsTraceDrawerOpen,
    isExportMenuOpen,
    setIsExportMenuOpen,
    isHistoryOpen,
    setIsHistoryOpen,
    isGuideOpen,
    setIsGuideOpen,
    isConnectLinkedInModalOpen,
    setIsConnectLinkedInModalOpen,
    isLinkedInModalOpen,
    setIsLinkedInModalOpen,
    isPurgePromptOpen,
    setIsPurgePromptOpen,
    isResumeBuilderOpen,
    setIsResumeBuilderOpen,
    isCopilotDrawerOpen,
    setIsCopilotDrawerOpen,
    isComparisonModalOpen,
    setIsComparisonModalOpen,
    isPdfPreviewOpen,
    setIsPdfPreviewOpen,
    isLinkedInVerificationModalOpen,
    setIsLinkedInVerificationModalOpen,
    isShareTrustScoreOpen,
    setIsShareTrustScoreOpen,
    isTrustScoreWalkthroughOpen,
    setIsTrustScoreWalkthroughOpen,
    isSessionPurged,
    copiedText,
    copyToClipboard,
    triggerPurgeBanner,
    scheduleScrollToSection,
    closeAllWorkspaceOverlays,
  };
}
