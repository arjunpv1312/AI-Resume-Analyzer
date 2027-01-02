import React from "react";
import type { AtsResumeData } from "../utils/docxExport";
import {
  ResumeBuilderEducationEditor,
  ResumeBuilderExperienceEditor,
} from "./ResumeBuilderExperienceEducationEditors";

export { ResumeBuilderHeatmapTab } from "./ResumeBuilderHeatmapTab";
export type { ResumeBuilderHeatmapTabProps } from "./ResumeBuilderHeatmapTab";

export interface ResumeBuilderSectionEditorTabProps {
  resumeData: AtsResumeData | null;
  onResumeDataChange: React.Dispatch<React.SetStateAction<AtsResumeData | null>>;
  onAskCopilot: (prompt: string) => void;
  onOpenBulletImprover: (expId: string, bpIdx: number) => void;
}

const INPUT_CLASS =
  "w-full bg-zinc-50 dark:bg-[#16161d] border border-zinc-200 dark:border-zinc-700 rounded-lg p-2 text-xs text-zinc-950 dark:text-white focus:outline-none focus:border-violet-500";

function parseCommaList(raw: string): string[] {
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export const ResumeBuilderSectionEditorTab: React.FC<ResumeBuilderSectionEditorTabProps> = ({
  resumeData,
  onResumeDataChange,
  onAskCopilot,
  onOpenBulletImprover,
}) => {
  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <div className="p-4 rounded-2xl bg-white dark:bg-[#111116] border border-zinc-200 dark:border-zinc-800 space-y-3">
        <h4 className="text-xs font-bold text-violet-700 dark:text-violet-400 uppercase tracking-wider">
          Header & Contact Details
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-[11px] text-zinc-600 dark:text-zinc-400 font-medium block mb-1">Full Name</label>
            <input
              type="text"
              value={resumeData?.name || ""}
              onChange={(e) => onResumeDataChange((prev) => (prev ? { ...prev, name: e.target.value } : null))}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className="text-[11px] text-zinc-600 dark:text-zinc-400 font-medium block mb-1">Target Title</label>
            <input
              type="text"
              value={resumeData?.title || ""}
              onChange={(e) => onResumeDataChange((prev) => (prev ? { ...prev, title: e.target.value } : null))}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className="text-[11px] text-zinc-600 dark:text-zinc-400 font-medium block mb-1">Email Address</label>
            <input
              type="text"
              value={resumeData?.contact?.email || ""}
              onChange={(e) =>
                onResumeDataChange((prev) =>
                  prev ? { ...prev, contact: { ...prev.contact, email: e.target.value } } : null,
                )
              }
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className="text-[11px] text-zinc-600 dark:text-zinc-400 font-medium block mb-1">Phone Number</label>
            <input
              type="text"
              value={resumeData?.contact?.phone || ""}
              onChange={(e) =>
                onResumeDataChange((prev) =>
                  prev ? { ...prev, contact: { ...prev.contact, phone: e.target.value } } : null,
                )
              }
              className={INPUT_CLASS}
            />
          </div>
        </div>
      </div>

      {/* Summary Editor */}
      <div className="p-4 rounded-2xl bg-white dark:bg-[#111116] border border-zinc-200 dark:border-zinc-800 space-y-2">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold text-violet-700 dark:text-violet-400 uppercase tracking-wider">
            Professional Summary
          </h4>
          <button
            type="button"
            onClick={() =>
              onAskCopilot(
                "Rewrite my Professional Summary into a tight 3-line executive hook with missing JD keywords.",
              )
            }
            className="text-[11px] font-semibold text-violet-700 dark:text-violet-300 hover:text-violet-900 dark:hover:text-white cursor-pointer"
          >
            Improve with Copilot
          </button>
        </div>
        <textarea
          rows={3}
          value={resumeData?.summary || ""}
          onChange={(e) => onResumeDataChange((prev) => (prev ? { ...prev, summary: e.target.value } : null))}
          className="w-full bg-zinc-50 dark:bg-[#16161d] border border-zinc-200 dark:border-zinc-700 rounded-lg p-2.5 text-xs text-zinc-950 dark:text-white leading-relaxed focus:outline-none focus:border-violet-500"
        />
      </div>

      <ResumeBuilderExperienceEditor
        experience={resumeData?.experience}
        onResumeDataChange={onResumeDataChange}
        onOpenBulletImprover={onOpenBulletImprover}
      />

      {/* Skills Editor */}
      <div className="p-4 rounded-2xl bg-white dark:bg-[#111116] border border-zinc-200 dark:border-zinc-800 space-y-3">
        <h4 className="text-xs font-bold text-violet-700 dark:text-violet-400 uppercase tracking-wider">
          Skills & Competencies
        </h4>
        <div className="space-y-2.5">
          <div>
            <label className="text-[11px] text-zinc-600 dark:text-zinc-400 font-medium block mb-1">
              Core Skills (comma separated)
            </label>
            <input
              type="text"
              value={resumeData?.skills?.core?.join(", ") || ""}
              onChange={(e) => {
                const arr = parseCommaList(e.target.value);
                onResumeDataChange((prev) => (prev ? { ...prev, skills: { ...prev.skills, core: arr } } : null));
              }}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className="text-[11px] text-zinc-600 dark:text-zinc-400 font-medium block mb-1">
              Tools & Frameworks (comma separated)
            </label>
            <input
              type="text"
              value={resumeData?.skills?.tools?.join(", ") || ""}
              onChange={(e) => {
                const arr = parseCommaList(e.target.value);
                onResumeDataChange((prev) => (prev ? { ...prev, skills: { ...prev.skills, tools: arr } } : null));
              }}
              className={INPUT_CLASS}
            />
          </div>
        </div>
      </div>

      <ResumeBuilderEducationEditor
        education={resumeData?.education}
        onResumeDataChange={onResumeDataChange}
      />
    </div>
  );
};
