import React, { lazy, Suspense, useEffect } from "react";
import { AlertCircle, BookmarkPlus, ShieldCheck, X } from "lucide-react";

const AtsGuideModal = lazy(() =>
  import("./AtsGuideModal").then((m) => ({ default: m.AtsGuideModal }))
);

export interface PurgeAndGuideModalsProps {
  isGuideOpen: boolean;
  onCloseGuide: () => void;
  isLinkedInModalOpen: boolean;
  onCloseLinkedInModal: () => void;
  linkedinCopy: string;
  copiedText: boolean;
  onCopyLinkedInPost: (text: string) => void;
  isPurgePromptOpen: boolean;
  onClosePurgePrompt: () => void;
  onConfirmPurge: () => void;
  isSessionPurged: boolean;
  snapshotToast: string | null;
}

export const PurgeAndGuideModals: React.FC<PurgeAndGuideModalsProps> = ({
  isGuideOpen,
  onCloseGuide,
  isLinkedInModalOpen,
  onCloseLinkedInModal,
  linkedinCopy,
  copiedText,
  onCopyLinkedInPost,
  isPurgePromptOpen,
  onClosePurgePrompt,
  onConfirmPurge,
  isSessionPurged,
  snapshotToast,
}) => {
  useEffect(() => {
    if (!isPurgePromptOpen && !isGuideOpen && !isLinkedInModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (isPurgePromptOpen) onClosePurgePrompt();
      if (isGuideOpen) onCloseGuide();
      if (isLinkedInModalOpen) onCloseLinkedInModal();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    isPurgePromptOpen,
    isGuideOpen,
    isLinkedInModalOpen,
    onClosePurgePrompt,
    onCloseGuide,
    onCloseLinkedInModal,
  ]);

  return (
    <>
      {isGuideOpen && (
        <Suspense fallback={null}>
          <AtsGuideModal isOpen={isGuideOpen} onClose={onCloseGuide} />
        </Suspense>
      )}

      {isLinkedInModalOpen && (
        <div
          key="linkedin-post-modal"
          onClick={onCloseLinkedInModal}
          className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/75 backdrop-blur-sm"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="linkedin-post-modal-title"
            onClick={(e) => e.stopPropagation()}
            className="max-w-xl w-full bg-white dark:bg-[#111116] rounded-3xl border border-zinc-200 dark:border-zinc-800 shadow-2xl p-10 space-y-6"
          >
            <div className="flex justify-between items-center">
              <h3
                id="linkedin-post-modal-title"
                className="text-xl font-black text-zinc-950 dark:text-white uppercase tracking-tighter"
              >
                LinkedIn Post Content
              </h3>
              <button
                type="button"
                aria-label="Close LinkedIn post preview"
                onClick={onCloseLinkedInModal}
                className="text-zinc-500 hover:text-zinc-950 dark:hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <div className="p-6 bg-zinc-50 dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 text-sm italic">
              {linkedinCopy}
            </div>
            <button
              type="button"
              onClick={() => onCopyLinkedInPost(linkedinCopy)}
              className="w-full btn-primary py-4 text-xs"
            >
              {copiedText ? "Copied!" : "Copy to Clipboard"}
            </button>
          </div>
        </div>
      )}

      {isPurgePromptOpen && (
        <div
          key="purge-prompt-modal"
          onClick={onClosePurgePrompt}
          className="fixed inset-0 z-[110] flex items-center justify-center p-6 bg-black/75 backdrop-blur-sm"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-purge-title"
            onClick={(e) => e.stopPropagation()}
            className="max-w-md w-full bg-white dark:bg-[#111116] rounded-3xl border border-rose-500/35 p-10 space-y-6 shadow-2xl"
          >
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-rose-500/10 flex items-center justify-center">
                  <AlertCircle className="h-5 w-5 text-rose-600 dark:text-rose-400" aria-hidden="true" />
                </div>
                <div>
                  <h3
                    id="confirm-purge-title"
                    className="text-lg font-black text-rose-700 dark:text-rose-400 font-display uppercase tracking-widest"
                  >
                    Confirm Purge
                  </h3>
                </div>
              </div>
              <button
                type="button"
                aria-label="Cancel session purge"
                onClick={onClosePurgePrompt}
                className="text-zinc-500 hover:text-zinc-950 dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <p className="text-sm text-zinc-600 dark:text-zinc-300 font-medium leading-relaxed">
              Are you sure you want to permanently delete all session data? This removes your
              active resume, job description, saved browser drafts, autosave cache, LinkedIn
              profile details, and copilot history from this browser.
            </p>
            <div className="grid grid-cols-2 gap-4">
              <button
                type="button"
                onClick={onClosePurgePrompt}
                className="py-3 px-4 rounded-xl bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white font-bold text-[11px] uppercase tracking-widest transition-colors duration-150 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={onConfirmPurge}
                className="py-3 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-[11px] uppercase tracking-widest transition-colors duration-150 shadow-sm cursor-pointer"
              >
                Delete Data
              </button>
            </div>
          </div>
        </div>
      )}

      {isSessionPurged && (
        <div
          key="session-purged-toast"
          role="status"
          aria-live="polite"
          className="fixed top-24 left-1/2 -translate-x-1/2 z-[100] bg-zinc-950 dark:bg-violet-700 text-white border border-violet-500/40 px-8 py-3 rounded-2xl shadow-2xl flex items-center gap-3 font-black uppercase tracking-widest text-xs"
        >
          <ShieldCheck className="h-5 w-5 text-violet-300" aria-hidden="true" />
          Session &amp; Local Drafts Purged
        </div>
      )}

      {snapshotToast && (
        <div
          key="snapshot-toast"
          role="status"
          aria-live="polite"
          className="fixed bottom-8 right-8 z-[100] bg-zinc-950 text-white border border-violet-500/40 px-6 py-4 rounded-2xl shadow-2xl flex items-center gap-3 font-bold text-xs uppercase tracking-wide"
        >
          <BookmarkPlus className="w-5 h-5 text-violet-400 shrink-0" aria-hidden="true" />
          <span>{snapshotToast}</span>
        </div>
      )}
    </>
  );
};
