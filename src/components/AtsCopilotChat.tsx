import React, { useState, useRef, useEffect } from "react";
import { RefreshCcw, Send } from "lucide-react";
import {
  AtsChatMessage,
  AtsChatModelMode,
  AtsChatPersona,
  AtsResumePatch,
} from "../types";
import type { AtsResumeData } from "../utils/docxExport";
import {
  apiFetchWithTimeout,
  extractApiErrorMessage,
  parseApiErrorResponse,
} from "../utils/apiError";
import { AtsCopilotFixAllBanner, AtsCopilotTopBar } from "./AtsCopilotHeader";
import { AtsCopilotMessageItem } from "./AtsCopilotMessageItem";

interface AtsCopilotChatProps {
  messages: AtsChatMessage[];
  onMessagesChange: React.Dispatch<React.SetStateAction<AtsChatMessage[]>>;
  persona: AtsChatPersona;
  onPersonaChange: (p: AtsChatPersona) => void;
  modelMode: AtsChatModelMode;
  onModelModeChange: (m: AtsChatModelMode) => void;
  resumeText: string;
  jobDescription: string;
  analysisResult: any;
  currentResumeData: AtsResumeData | null;
  onApplyPatch?: (patch: AtsResumePatch, messageId: string) => void;
  onApplyAllPatches?: (
    entries: { patch: AtsResumePatch; messageId: string }[]
  ) => void | Promise<void>;
  isBatchApplying?: boolean;
  onUndoLastPatch?: () => void;
  canUndo?: boolean;
  onOpenBuilder?: () => void;
  compact?: boolean;
  externalPromptRequest?: { id: number; prompt: string } | null;
}

export const AtsCopilotChat: React.FC<AtsCopilotChatProps> = ({
  messages,
  onMessagesChange,
  persona,
  onPersonaChange,
  modelMode,
  onModelModeChange,
  resumeText,
  jobDescription,
  analysisResult,
  currentResumeData,
  onApplyPatch,
  onApplyAllPatches,
  isBatchApplying = false,
  onUndoLastPatch,
  canUndo = false,
  onOpenBuilder,
  compact = false,
  externalPromptRequest,
}) => {
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [openDiffIds, setOpenDiffIds] = useState<Record<string, boolean>>({});
  const [isFixAllPreviewOpen, setIsFixAllPreviewOpen] = useState(false);
  const [selectedBatchPatchIds, setSelectedBatchPatchIds] = useState<Record<string, boolean>>({});
  const threadEndRef = useRef<HTMLDivElement>(null);
  const lastExternalReqId = useRef<number>(0);

  const unappliedPatches = React.useMemo(() => {
    const entries: { patch: AtsResumePatch; messageId: string }[] = [];
    for (const m of messages) {
      if (m.role !== "model" || m.isError || !Array.isArray(m.patches)) continue;
      for (const p of m.patches) {
        if (!p.applied && p.confidence !== "medium") {
          entries.push({ patch: p, messageId: m.id });
        }
      }
    }
    return entries;
  }, [messages]);

  const handleOpenFixAllPreview = () => {
    const defaults: Record<string, boolean> = {};
    unappliedPatches.forEach(({ patch }) => {
      defaults[patch.id] = true;
    });
    setSelectedBatchPatchIds(defaults);
    setIsFixAllPreviewOpen(true);
  };

  const selectedBatchEntries = unappliedPatches.filter(
    ({ patch }) => selectedBatchPatchIds[patch.id] !== false
  );

  const handleConfirmFixAll = async () => {
    if (!onApplyAllPatches || selectedBatchEntries.length === 0 || isBatchApplying) return;
    await onApplyAllPatches(selectedBatchEntries);
    setIsFixAllPreviewOpen(false);
  };

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const sendMessage = async (textOverride?: string) => {
    const query = (textOverride ?? input).trim();
    if (!query || isLoading) return;

    const userMsg: AtsChatMessage = {
      id: `u_${Date.now()}`,
      role: "user",
      text: query,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    const nextHistory = [...messages, userMsg];
    onMessagesChange(nextHistory);
    if (!textOverride) setInput("");
    setIsLoading(true);

    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      const res = await apiFetchWithTimeout("/api/ats-chat", {
        method: "POST",
        headers,
        timeoutMs: 55_000,
        body: JSON.stringify({
          message: query,
          chatHistory: nextHistory.map((m) => ({ role: m.role, text: m.text })),
          persona,
          modelMode,
          resumeText,
          jobDescription,
          analysisResult,
          currentResumeData,
        }),
      });

      if (!res.ok) {
        const parsedError = await parseApiErrorResponse(
          res,
          "Unable to complete analysis turn. Please retry."
        );
        onMessagesChange((prev) => [
          ...prev,
          {
            id: `err_${Date.now()}`,
            role: "model",
            text: parsedError.userMessage,
            timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
            isError: true,
          },
        ]);
        return;
      }

      const data = await res.json();
      const aiMsg: AtsChatMessage = {
        id: `m_${Date.now()}`,
        role: "model",
        text: data.reply || "Here are your top missing gaps and ready-to-apply suggestions.",
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        persona,
        modelUsed: data.modelUsed || "gemini-4-hydrogen",
        shortMissingPoints: data.shortMissingPoints || [],
        patches: data.patches || [],
        followUpPrompts: data.followUpPrompts || [],
      };

      onMessagesChange((prev) => [...prev, aiMsg]);
    } catch (err: any) {
      onMessagesChange((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          role: "model",
          text: extractApiErrorMessage(err, "Network error contacting ATS Copilot."),
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          isError: true,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (externalPromptRequest && externalPromptRequest.id !== lastExternalReqId.current) {
      lastExternalReqId.current = externalPromptRequest.id;
      sendMessage(externalPromptRequest.prompt);
    }
  }, [externalPromptRequest]);

  const handleCopy = (id: string, value: string) => {
    navigator.clipboard.writeText(value);
    setCopiedId(id);
    setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 1800);
  };

  const toggleDiff = (patchId: string) => {
    setOpenDiffIds((prev) => ({ ...prev, [patchId]: !prev[patchId] }));
  };

  const handleClearChat = () => {
    onMessagesChange([
      {
        id: `welcome_${Date.now()}`,
        role: "model",
        text: "Ready to audit your resume. Ask me what is missing, select a quick gap check below, or click any missing keyword to weave it right in.",
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        persona,
        modelUsed: "gemini-4-hydrogen",
        followUpPrompts: ["What's missing for this job?", "Fix my weakest bullet"],
      },
    ]);
  };

  return (
    <div className="flex flex-col h-full bg-white dark:bg-[#111116] text-zinc-950 dark:text-zinc-100 overflow-hidden">
      <AtsCopilotTopBar
        persona={persona}
        onPersonaChange={onPersonaChange}
        modelMode={modelMode}
        onModelModeChange={onModelModeChange}
        canUndo={canUndo}
        onUndoLastPatch={onUndoLastPatch}
        onClearChat={handleClearChat}
        isLoading={isLoading}
        onQuickPrompt={sendMessage}
      />

      {onApplyAllPatches && (
        <AtsCopilotFixAllBanner
          unappliedPatches={unappliedPatches}
          isFixAllPreviewOpen={isFixAllPreviewOpen}
          selectedBatchPatchIds={selectedBatchPatchIds}
          selectedBatchCount={selectedBatchEntries.length}
          isBatchApplying={isBatchApplying}
          onTogglePreview={() =>
            isFixAllPreviewOpen ? setIsFixAllPreviewOpen(false) : handleOpenFixAllPreview()
          }
          onClosePreview={() => setIsFixAllPreviewOpen(false)}
          onTogglePatchSelection={(patchId, checked) =>
            setSelectedBatchPatchIds((prev) => ({ ...prev, [patchId]: checked }))
          }
          onConfirmFixAll={handleConfirmFixAll}
        />
      )}

      {/* Scrollable Multi-Turn Conversation Thread */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
        {messages.map((msg) => (
          <AtsCopilotMessageItem
            key={msg.id}
            msg={msg}
            copiedId={copiedId}
            openDiffIds={openDiffIds}
            isLoading={isLoading}
            onToggleDiff={toggleDiff}
            onCopy={handleCopy}
            onApplyPatch={onApplyPatch}
            onOpenBuilder={onOpenBuilder}
            onSendFollowUp={sendMessage}
          />
        ))}

        {isLoading && (
          <div
            role="status"
            aria-live="polite"
            className="flex items-center gap-2.5 text-violet-700 dark:text-violet-300 text-xs p-3 rounded-xl bg-zinc-50 dark:bg-[#16161d] border border-zinc-200 dark:border-zinc-800"
          >
            <RefreshCcw className="w-3.5 h-3.5 animate-spin text-violet-600 dark:text-violet-400 shrink-0" />
            <span>Scanning missing gaps & preparing ready-to-apply suggestions...</span>
          </div>
        )}
        <div ref={threadEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-3 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#09090b] shrink-0">
        <div className="flex items-center gap-2">
          <input
            type="text"
            aria-label="Message ATS Copilot"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
              }
            }}
            disabled={isLoading}
            placeholder={
              compact
                ? "Ask what's missing or request a fix..."
                : "Ask what's missing, paste a bullet to rewrite, or inject JD keywords..."
            }
            className="flex-1 bg-white dark:bg-[#111116] border border-zinc-300 dark:border-zinc-700 focus:border-violet-600 dark:focus:border-violet-500 rounded-xl px-3.5 py-2.5 text-xs text-zinc-950 dark:text-white placeholder-zinc-400 dark:placeholder-zinc-500 outline-none transition-colors"
          />
          <button
            type="button"
            onClick={() => sendMessage()}
            disabled={!input.trim() || isLoading}
            className="px-3.5 py-2.5 rounded-xl bg-violet-700 hover:bg-violet-600 disabled:opacity-40 text-white font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
            title="Send message"
            aria-label="Send message"
          >
            <Send className="w-3.5 h-3.5" />
            {!compact && <span>Send</span>}
          </button>
        </div>
      </div>
    </div>
  );
};
