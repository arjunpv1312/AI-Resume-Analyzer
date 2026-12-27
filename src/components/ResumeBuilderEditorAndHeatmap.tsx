import React from "react";
import { Plus, Trash2, Wand2 } from "lucide-react";
import type { AtsResumeData } from "../utils/docxExport";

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
const CARD_INPUT_CLASS =
  "bg-white dark:bg-[#111116] border border-zinc-200 dark:border-zinc-700 rounded-lg p-2 text-xs text-zinc-950 dark:text-white focus:outline-none focus:border-violet-500";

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
  const updateExperienceField = (
    expIdx: number,
    field: "position" | "company" | "duration",
    value: string,
  ) => {
    onResumeDataChange((prev) => {
      if (!prev || !Array.isArray(prev.experience) || !prev.experience[expIdx]) return prev;
      const updated = [...prev.experience];
      updated[expIdx] = { ...updated[expIdx], [field]: value };
      return { ...prev, experience: updated };
    });
  };

  const updateBullet = (expIdx: number, bpIdx: number, value: string) => {
    onResumeDataChange((prev) => {
      if (!prev || !Array.isArray(prev.experience) || !prev.experience[expIdx]) return prev;
      const updated = [...prev.experience];
      const bps = [...(updated[expIdx].bulletPoints || [])];
      if (bpIdx < 0 || bpIdx >= bps.length) return prev;
      bps[bpIdx] = value;
      updated[expIdx] = { ...updated[expIdx], bulletPoints: bps };
      return { ...prev, experience: updated };
    });
  };

  const removeBullet = (expIdx: number, bpIdx: number) => {
    onResumeDataChange((prev) => {
      if (!prev || !Array.isArray(prev.experience) || !prev.experience[expIdx]) return prev;
      const updated = [...prev.experience];
      const bps = (updated[expIdx].bulletPoints || []).filter((_, i) => i !== bpIdx);
      updated[expIdx] = { ...updated[expIdx], bulletPoints: bps };
      return { ...prev, experience: updated };
    });
  };

  const addBullet = (expIdx: number) => {
    onResumeDataChange((prev) => {
      if (!prev || !Array.isArray(prev.experience) || !prev.experience[expIdx]) return prev;
      const updated = [...prev.experience];
      updated[expIdx] = {
        ...updated[expIdx],
        bulletPoints: [
          ...(updated[expIdx].bulletPoints || []),
          "Increased efficiency by X% through strategic optimization.",
        ],
      };
      return { ...prev, experience: updated };
    });
  };

  const updateEducationField = (
    eduIdx: number,
    field: "degree" | "institution" | "year",
    value: string,
  ) => {
    onResumeDataChange((prev) => {
      if (!prev || !Array.isArray(prev.education) || !prev.education[eduIdx]) return prev;
      const updated = [...prev.education];
      updated[eduIdx] = { ...updated[eduIdx], [field]: value };
      return { ...prev, education: updated };
    });
  };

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

      {/* Experience Editor */}
      <div className="p-4 rounded-2xl bg-white dark:bg-[#111116] border border-zinc-200 dark:border-zinc-800 space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold text-violet-700 dark:text-violet-400 uppercase tracking-wider">
            Work Experience ({resumeData?.experience?.length || 0})
          </h4>
          <button
            type="button"
            onClick={() => {
              const newExp = {
                id: `exp_${Date.now()}`,
                company: "Organization Name",
                position: "Role Title",
                duration: "2022 - Present",
                bulletPoints: ["Spearheaded core architecture delivering 35% performance improvement."],
              };
              onResumeDataChange((prev) =>
                prev ? { ...prev, experience: [...(prev.experience || []), newExp] } : null,
              );
            }}
            className="px-2.5 py-1 rounded-lg bg-violet-50 dark:bg-violet-950/50 hover:bg-violet-600 text-violet-700 dark:text-violet-300 hover:text-white border border-violet-200 dark:border-violet-800 text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors"
          >
            <Plus className="w-3.5 h-3.5" /> Add Role
          </button>
        </div>

        {resumeData?.experience?.map((exp, expIdx) => (
          <div
            key={`edit-exp-${exp.id || expIdx}`}
            className="p-3.5 rounded-xl bg-zinc-50 dark:bg-[#16161d] border border-zinc-200 dark:border-zinc-800 space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                placeholder="Job Position"
                value={exp.position}
                onChange={(e) => updateExperienceField(expIdx, "position", e.target.value)}
                className={`${CARD_INPUT_CLASS} font-semibold`}
              />
              <input
                type="text"
                placeholder="Company"
                value={exp.company}
                onChange={(e) => updateExperienceField(expIdx, "company", e.target.value)}
                className={CARD_INPUT_CLASS}
              />
              <input
                type="text"
                placeholder="Duration"
                value={exp.duration}
                onChange={(e) => updateExperienceField(expIdx, "duration", e.target.value)}
                className={CARD_INPUT_CLASS}
              />
            </div>

            <div className="space-y-2">
              {exp.bulletPoints?.map((bp, bpIdx) => (
                <div key={`edit-bp-${expIdx}-${bpIdx}`} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={bp}
                    onChange={(e) => updateBullet(expIdx, bpIdx, e.target.value)}
                    className="flex-1 bg-white dark:bg-[#111116] border border-zinc-200 dark:border-zinc-700 rounded-lg p-2 text-xs text-zinc-900 dark:text-zinc-200 focus:outline-none focus:border-violet-500"
                  />
                  <button
                    type="button"
                    onClick={() => onOpenBulletImprover(exp.id || `exp_${expIdx}`, bpIdx)}
                    className="px-2.5 py-1.5 rounded-lg bg-purple-50 dark:bg-purple-950/50 hover:bg-purple-600 text-purple-700 dark:text-purple-300 hover:text-white border border-purple-200 dark:border-purple-800 text-[11px] font-semibold flex items-center gap-1 shrink-0 cursor-pointer transition-colors"
                  >
                    <Wand2 className="w-3 h-3" />
                    <span className="hidden sm:inline">Quantify</span>
                  </button>
                  <button
                    type="button"
                    aria-label="Remove bullet"
                    onClick={() => removeBullet(expIdx, bpIdx)}
                    className="text-rose-600 dark:text-rose-400 hover:text-rose-700 dark:hover:text-rose-300 p-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => addBullet(expIdx)}
                className="text-xs text-violet-700 dark:text-violet-400 hover:text-violet-900 dark:hover:text-violet-300 font-semibold flex items-center gap-1 pt-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Bullet
              </button>
            </div>
          </div>
        ))}
      </div>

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

      {/* Education Editor */}
      <div className="p-4 rounded-2xl bg-white dark:bg-[#111116] border border-zinc-200 dark:border-zinc-800 space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold text-violet-700 dark:text-violet-400 uppercase tracking-wider">
            Education & Credentials
          </h4>
          <button
            type="button"
            onClick={() => {
              onResumeDataChange((prev) =>
                prev
                  ? {
                      ...prev,
                      education: [
                        ...(prev.education || []),
                        {
                          id: `edu_${Date.now()}`,
                          degree: "Bachelor of Science",
                          institution: "University",
                          year: "2020",
                        },
                      ],
                    }
                  : null,
              );
            }}
            className="px-2.5 py-1 rounded-lg bg-violet-50 dark:bg-violet-950/50 hover:bg-violet-600 text-violet-700 dark:text-violet-300 hover:text-white border border-violet-200 dark:border-violet-800 text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors"
          >
            <Plus className="w-3.5 h-3.5" /> Add Education
          </button>
        </div>
        {resumeData?.education?.map((edu, eduIdx) => (
          <div
            key={`edit-edu-${edu.id || eduIdx}`}
            className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-2.5 rounded-xl bg-zinc-50 dark:bg-[#16161d] border border-zinc-200 dark:border-zinc-800"
          >
            <input
              type="text"
              placeholder="Degree"
              value={edu.degree}
              onChange={(e) => updateEducationField(eduIdx, "degree", e.target.value)}
              className={`${CARD_INPUT_CLASS} font-semibold`}
            />
            <input
              type="text"
              placeholder="Institution"
              value={edu.institution}
              onChange={(e) => updateEducationField(eduIdx, "institution", e.target.value)}
              className={CARD_INPUT_CLASS}
            />
            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder="Year"
                value={edu.year}
                onChange={(e) => updateEducationField(eduIdx, "year", e.target.value)}
                className={`flex-1 ${CARD_INPUT_CLASS}`}
              />
              <button
                type="button"
                aria-label="Remove education"
                onClick={() => {
                  onResumeDataChange((prev) => {
                    if (!prev || !Array.isArray(prev.education)) return prev;
                    return {
                      ...prev,
                      education: prev.education.filter((_, i) => i !== eduIdx),
                    };
                  });
                }}
                className="text-rose-600 dark:text-rose-400 hover:text-rose-700 dark:hover:text-rose-300 p-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
