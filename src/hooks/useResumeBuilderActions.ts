import { useState, useEffect, useRef, useCallback } from "react";
import type { AtsResumeData } from "../utils/docxExport";
import type { AtsBuilderTemplateStyle } from "../utils/pdfExport";
import { applyPatchToSnapshot } from "../utils/resumePatch";
import { apiFetchWithTimeout } from "../utils/apiError";
import {
  buildFallbackBuilderResume,
  buildFallbackBulletImprovement,
  parseSelectedBulletKey,
  type BulletImprovementResult,
} from "../utils/resumeBuilderFallbacks";
import type { AtsChatMessage, AtsChatPersona, AtsResumePatch } from "../types";

export function cloneResumeSnapshot(data: AtsResumeData): AtsResumeData {
  if (typeof structuredClone === "function") {
    return structuredClone(data);
  }
  return JSON.parse(JSON.stringify(data));
}

export interface UseResumeBuilderActionsParams {
  isOpen: boolean;
  resumeData: AtsResumeData | null;
  setResumeData: React.Dispatch<React.SetStateAction<AtsResumeData | null>>;
  setChatMessages: React.Dispatch<React.SetStateAction<AtsChatMessage[]>>;
  persona: AtsChatPersona;
  templateStyle: AtsBuilderTemplateStyle;
  rawResumeText: string;
  jobDescription: string;
  analysisResult: any;
}

export function useResumeBuilderActions({
  isOpen,
  resumeData,
  setResumeData,
  setChatMessages,
  persona,
  templateStyle,
  rawResumeText,
  jobDescription,
  analysisResult,
}: UseResumeBuilderActionsParams) {
  const [isGeneratingInitial, setIsGeneratingInitial] = useState(false);
  const [undoStack, setUndoStack] = useState<AtsResumeData[]>([]);
  const [appliedNotification, setAppliedNotification] = useState<string | null>(null);

  const [pdfBlobUrl, setPdfBlobUrl] = useState<string | null>(null);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [vectorRenderError, setVectorRenderError] = useState<boolean>(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);

  const [isDownloadingDocx, setIsDownloadingDocx] = useState(false);
  const [docxDownloaded, setDocxDownloaded] = useState(false);

  const [isBulletImproverOpen, setIsBulletImproverOpen] = useState(false);
  const [selectedExpKey, setSelectedExpKey] = useState<string>("");
  const [isImprovingBullet, setIsImprovingBullet] = useState(false);
  const [bulletImprovementResult, setBulletImprovementResult] =
    useState<BulletImprovementResult | null>(null);

  const pdfBlobUrlRef = useRef<string | null>(null);
  const toastTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const docxToastTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMountedRef = useRef(true);

  const triggerToast = useCallback((msg: string) => {
    setAppliedNotification(msg);
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = setTimeout(() => {
      if (isMountedRef.current) setAppliedNotification(null);
    }, 3200);
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
      if (docxToastTimeoutRef.current) clearTimeout(docxToastTimeoutRef.current);
      if (pdfBlobUrlRef.current) {
        URL.revokeObjectURL(pdfBlobUrlRef.current);
        pdfBlobUrlRef.current = null;
      }
    };
  }, []);

  // Real-time PDF Blob generation whenever resumeData or templateStyle changes
  useEffect(() => {
    if (!resumeData) return;
    let active = true;
    const timer = setTimeout(async () => {
      try {
        setIsGeneratingPdf(true);
        const { generateAtsResumePdfBlob } = await import("../utils/pdfExport");
        const blob = await generateAtsResumePdfBlob(resumeData, templateStyle);
        const url = URL.createObjectURL(blob);
        if (active && isMountedRef.current) {
          setVectorRenderError(false);
          setPdfBlobUrl((prev) => {
            if (prev) URL.revokeObjectURL(prev);
            pdfBlobUrlRef.current = url;
            return url;
          });
        } else {
          URL.revokeObjectURL(url);
        }
      } catch (err) {
        console.warn("Real-time PDF compilation error:", err);
      } finally {
        if (active && isMountedRef.current) setIsGeneratingPdf(false);
      }
    }, 320);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [resumeData, templateStyle]);

  // Default selected bullet
  useEffect(() => {
    if (resumeData?.experience && resumeData.experience.length > 0 && !selectedExpKey) {
      const firstExp = resumeData.experience[0];
      if (firstExp.bulletPoints && firstExp.bulletPoints.length > 0) {
        setSelectedExpKey(`${firstExp.id || "exp_0"}:0`);
      }
    }
  }, [resumeData, selectedExpKey]);

  const generateInitialAtsResume = useCallback(async () => {
    setIsGeneratingInitial(true);
    try {
      const res = await apiFetchWithTimeout("/api/generate-ats-resume", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        timeoutMs: 45_000,
        body: JSON.stringify({
          resumeText: rawResumeText,
          jobDescription,
          analysisResult,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!isMountedRef.current) return;
      if (res.ok && data?.name) {
        setResumeData(data);
      } else {
        setResumeData(buildFallbackBuilderResume(rawResumeText, analysisResult));
      }
    } catch (err) {
      console.error("Initial ATS resume structuring error:", err);
    } finally {
      if (isMountedRef.current) setIsGeneratingInitial(false);
    }
  }, [rawResumeText, jobDescription, analysisResult, setResumeData]);

  useEffect(() => {
    if (isOpen && !resumeData && !isGeneratingInitial) {
      void generateInitialAtsResume();
    }
  }, [isOpen]);

  const handleApplyChatPatch = useCallback(
    (patch: AtsResumePatch, messageId: string) => {
      if (!resumeData) return;

      const snapshot = cloneResumeSnapshot(resumeData);
      setUndoStack((prev) => [...prev.slice(-14), snapshot]);
      setResumeData((prev) => (prev ? applyPatchToSnapshot(prev, patch) : prev));

      setChatMessages((prev) =>
        prev.map((m) =>
          m.id === messageId
            ? {
                ...m,
                patches: m.patches?.map((p) => (p.id === patch.id ? { ...p, applied: true } : p)),
              }
            : m
        )
      );

      triggerToast(`Applied: ${patch.label}`);
    },
    [resumeData, setResumeData, setChatMessages, triggerToast]
  );

  const handleApplyAllChatPatches = useCallback(
    (entries: { patch: AtsResumePatch; messageId: string }[]) => {
      if (!resumeData || entries.length === 0) return;
      const snapshot = cloneResumeSnapshot(resumeData);
      setUndoStack((prev) => [...prev.slice(-14), snapshot]);

      setResumeData((prev) => {
        if (!prev) return prev;
        return entries.reduce((acc, entry) => applyPatchToSnapshot(acc, entry.patch), prev);
      });

      const appliedPairKeys = new Set(entries.map((e) => `${e.messageId}::${e.patch.id}`));
      setChatMessages((prev) =>
        prev.map((m) => ({
          ...m,
          patches: m.patches?.map((p) =>
            appliedPairKeys.has(`${m.id}::${p.id}`) ? { ...p, applied: true } : p
          ),
        }))
      );

      triggerToast(`Applied ${entries.length} high-confidence fixes`);
    },
    [resumeData, setResumeData, setChatMessages, triggerToast]
  );

  const handleUndoLastPatch = useCallback(() => {
    setUndoStack((prev) => {
      if (prev.length === 0) return prev;
      const lastState = prev[prev.length - 1];
      setResumeData(lastState);
      triggerToast("Reverted last edit");
      return prev.slice(0, -1);
    });
  }, [setResumeData, triggerToast]);

  const handleImmediateDocxDownload = useCallback(async () => {
    if (!resumeData) return;
    try {
      setIsDownloadingDocx(true);
      const { exportAtsResumeToDocx } = await import("../utils/docxExport");
      await exportAtsResumeToDocx(resumeData);
      if (!isMountedRef.current) return;
      setDocxDownloaded(true);
      if (docxToastTimeoutRef.current) clearTimeout(docxToastTimeoutRef.current);
      docxToastTimeoutRef.current = setTimeout(() => {
        if (isMountedRef.current) setDocxDownloaded(false);
      }, 3000);
    } catch (err) {
      console.error("Immediate DOCX export failed:", err);
    } finally {
      if (isMountedRef.current) setIsDownloadingDocx(false);
    }
  }, [resumeData]);

  const handleImmediatePdfDownload = useCallback(async () => {
    if (!resumeData) return;
    try {
      setIsDownloadingPdf(true);
      const { downloadAtsResumePdf } = await import("../utils/pdfExport");
      await downloadAtsResumePdf(resumeData, templateStyle);
    } catch (err) {
      console.error("PDF download failed:", err);
    } finally {
      if (isMountedRef.current) setIsDownloadingPdf(false);
    }
  }, [resumeData, templateStyle]);

  const handleOpenBulletImprover = useCallback((expId: string, bpIdx: number) => {
    setSelectedExpKey(`${expId}:${bpIdx}`);
    setIsBulletImproverOpen(true);
    setBulletImprovementResult(null);
  }, []);

  const handleExecuteImproveBullet = useCallback(async () => {
    if (!resumeData) return;
    const parsed = parseSelectedBulletKey(selectedExpKey);
    if (!parsed) return;
    const { expId, bpIdx } = parsed;

    const exp =
      resumeData.experience?.find((e, idx) => (e.id || `exp_${idx}`) === expId) ||
      resumeData.experience?.[0];
    if (!exp || !exp.bulletPoints?.[bpIdx]) return;

    const originalBullet = exp.bulletPoints[bpIdx];
    setIsImprovingBullet(true);
    setBulletImprovementResult(null);

    try {
      const res = await apiFetchWithTimeout("/api/improve-bullet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        timeoutMs: 30_000,
        body: JSON.stringify({
          bulletPoint: originalBullet,
          position: exp.position,
          company: exp.company,
          jobDescription,
          targetRole: analysisResult?.targetRole || exp.position,
        }),
      });

      const data = await res.json().catch(() => null);
      if (!isMountedRef.current) return;
      if (res.ok && data?.improvedBullet) {
        setBulletImprovementResult(data);
      } else {
        setBulletImprovementResult(buildFallbackBulletImprovement(exp.company, exp.position));
      }
    } catch (err) {
      console.error("Improve bullet error:", err);
    } finally {
      if (isMountedRef.current) setIsImprovingBullet(false);
    }
  }, [resumeData, selectedExpKey, jobDescription, analysisResult]);

  const handleApplyImprovedBullet = useCallback(
    (newBullet: string) => {
      if (!resumeData) return;
      const parsed = parseSelectedBulletKey(selectedExpKey);
      if (!parsed) return;
      const { expId, bpIdx } = parsed;

      setUndoStack((prev) => [...prev.slice(-14), cloneResumeSnapshot(resumeData)]);

      let expCompany = "";
      setResumeData((prev) => {
        if (!prev) return null;
        const updatedExperience = prev.experience.map((e, idx) => {
          if ((e.id || `exp_${idx}`) === expId) {
            expCompany = e.company;
            const updatedBullets = [...e.bulletPoints];
            if (bpIdx < updatedBullets.length) {
              updatedBullets[bpIdx] = newBullet;
            }
            return { ...e, bulletPoints: updatedBullets };
          }
          return e;
        });
        return { ...prev, experience: updatedExperience };
      });

      setChatMessages((prev) => [
        ...prev,
        {
          id: `applied_${Date.now()}`,
          role: "model",
          text: `Updated bullet in ${expCompany || "Experience"} with quantified impact metrics. Your live ATS score updated automatically.`,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          persona,
          modelUsed: "XYZ Optimizer",
        },
      ]);

      triggerToast(`Applied bullet to ${expCompany || "Experience"}`);
    },
    [resumeData, selectedExpKey, persona, setResumeData, setChatMessages, triggerToast]
  );

  return {
    isGeneratingInitial,
    undoStack,
    appliedNotification,
    pdfBlobUrl,
    isGeneratingPdf,
    vectorRenderError,
    setVectorRenderError,
    isDownloadingPdf,
    isDownloadingDocx,
    docxDownloaded,
    isBulletImproverOpen,
    setIsBulletImproverOpen,
    selectedExpKey,
    setSelectedExpKey,
    isImprovingBullet,
    bulletImprovementResult,
    setBulletImprovementResult,
    handleApplyChatPatch,
    handleApplyAllChatPatches,
    handleUndoLastPatch,
    handleImmediateDocxDownload,
    handleImmediatePdfDownload,
    handleOpenBulletImprover,
    handleExecuteImproveBullet,
    handleApplyImprovedBullet,
  };
}
