import React from "react";
import { AlertTriangle, CheckCircle2, Plus, Target, Trash2, Wand2 } from "lucide-react";
import type { AtsResumeData } from "../utils/docxExport";
import type { SectionStrengthMetric } from "../hooks/useAtsScoreEngine";

export interface ResumeBuilderHeatmapTabProps {
  activeScore: number;
  sectionMetrics: SectionStrengthMetric[];
  jobKeywordsMissing: string[];
  jobKeywordsFound: string[];
  weakPhrasesDetected: string[];
  onAskCopilot: (prompt: string) => void;
}

export const ResumeBuilderHeatmapTab: React.FC<ResumeBuilderHeatmapTabProps> = ({
  activeScore,
  sectionMetrics,
  jobKeywordsMissing,
  jobKeywordsFound,
  weakPhrasesDetected,
  onAskCopilot,
}) => (
  <div className="max-w-4xl mx-auto space-y-6">
    {/* Section Strength Grader */}
    <div className="p-5 rounded-2xl bg-white dark:bg-[#111116] border border-zinc-200 dark:border-zinc-800 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 dark:border-zinc-800 pb-3">
        <div>
          <h4 className="text-sm font-bold text-zinc-950 dark:text-white">Section Strength Grader</h4>
          <p className="text-xs text-zinc-600 dark:text-zinc-400">
            Click Fix via Copilot on any section below 85% to get a ready-to-apply upgrade.
          </p>
        </div>
        <span className="text-xs font-mono tabular-nums text-violet-700 dark:text-violet-400 font-semibold">
          Overall Live Match: {activeScore}%
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {sectionMetrics.map((sec) => {
          const statusColor =
            sec.status === "strong"
              ? "text-violet-700 dark:text-violet-400"
              : sec.status === "moderate"
              ? "text-purple-700 dark:text-purple-400"
              : "text-rose-700 dark:text-rose-400";
          const barColor =
            sec.status === "strong" ? "bg-violet-600" : sec.status === "moderate" ? "bg-purple-500" : "bg-rose-600";
          return (
            <div
              key={sec.id}
              className="p-3.5 rounded-xl bg-zinc-50 dark:bg-[#16161d] border border-zinc-200 dark:border-zinc-800 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-zinc-950 dark:text-white">{sec.label}</span>
                <span className={`text-xs font-mono font-bold tabular-nums ${statusColor}`}>{sec.score}%</span>
              </div>
              <div className="h-1.5 w-full bg-zinc-200 dark:bg-zinc-800 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                  style={{ width: `${sec.score}%` }}
                />
              </div>
              <div className="flex items-center justify-between gap-2 pt-0.5">
                <p className="text-[11px] text-zinc-600 dark:text-zinc-400">{sec.diagnostic}</p>
                {sec.score < 90 && (
                  <button
                    type="button"
                    onClick={() =>
                      onAskCopilot(
                        `Fix my "${sec.label}" section (${sec.score}%): ${sec.diagnostic}. Give me a 1-click patch.`,
                      )
                    }
                    className="px-2.5 py-1 rounded-lg bg-violet-50 dark:bg-violet-950/50 hover:bg-violet-600 text-violet-700 dark:text-violet-300 hover:text-white border border-violet-200 dark:border-violet-800 text-[11px] font-semibold shrink-0 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Fix via Copilot
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>

    {/* Missing JD Keywords Action Matrix */}
    <div className="p-5 rounded-2xl bg-white dark:bg-[#111116] border border-zinc-200 dark:border-zinc-800 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 dark:border-zinc-800 pb-3">
        <div>
          <h4 className="text-sm font-bold text-zinc-950 dark:text-white flex items-center gap-2">
            <Target className="w-4 h-4 text-rose-600 dark:text-rose-400" />
            Missing Job Description Keywords ({jobKeywordsMissing.length})
          </h4>
          <p className="text-xs text-zinc-600 dark:text-zinc-400">
            Click any missing term to ask AI Copilot for a 1-click skill or bullet insertion.
          </p>
        </div>
        {jobKeywordsMissing.length > 0 && (
          <button
            type="button"
            onClick={() =>
              onAskCopilot(
                `Weave these top missing JD keywords into my summary, core skills, and experience bullets cleanly: ${jobKeywordsMissing
                  .slice(0, 5)
                  .join(", ")}`,
              )
            }
            className="px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            Inject Top Missing Keywords
          </button>
        )}
      </div>

      {jobKeywordsMissing.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {jobKeywordsMissing.map((kw) => (
            <button
              key={kw}
              type="button"
              onClick={() =>
                onAskCopilot(`Give me a short 1-click patch adding the missing keyword "${kw}" naturally into my resume.`)
              }
              className="px-3 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/50 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Click to ask Copilot where to place this keyword"
            >
              <span>+ {kw}</span>
            </button>
          ))}
        </div>
      ) : (
        <div className="p-3 rounded-xl bg-violet-50 dark:bg-violet-950/40 border border-violet-200 dark:border-violet-800 text-xs text-violet-800 dark:text-violet-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-violet-600 dark:text-violet-400 shrink-0" />
          <span>All tracked target keywords are now present in your resume!</span>
        </div>
      )}

      {/* Matched Keywords */}
      {jobKeywordsFound.length > 0 && (
        <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 space-y-2">
          <span className="text-xs font-semibold text-violet-700 dark:text-violet-400 block">
            Matched in Resume ({jobKeywordsFound.length})
          </span>
          <div className="flex flex-wrap gap-2 text-xs">
            {jobKeywordsFound.map((kw) => (
              <span
                key={kw}
                className="px-2.5 py-1 rounded-lg bg-violet-50 dark:bg-violet-950/40 border border-violet-200 dark:border-violet-800 text-violet-800 dark:text-violet-300 text-[11px] font-medium"
              >
                {kw}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Weak Verbs Warning */}
      {weakPhrasesDetected.length > 0 && (
        <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              Weak passive phrases detected:{" "}
              <strong className="font-mono">{weakPhrasesDetected.join(", ")}</strong>
            </span>
          </div>
          <button
            type="button"
            onClick={() =>
              onAskCopilot(
                `Replace weak passive phrases (${weakPhrasesDetected.join(
                  ", ",
                )}) in my experience bullets with executive action verbs and XYZ metrics.`,
              )
            }
            className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors"
          >
            Fix Weak Verbs
          </button>
        </div>
      )}
    </div>
  </div>
);

export interface ResumeBuilderSectionEditorTabProps {
  resumeData: AtsResumeData | null;
  onResumeDataChange: React.Dispatch<React.SetStateAction<AtsResumeData | null>>;
  onAskCopilot: (prompt: string) => void;
  onOpenBulletImprover: (expId: string, bpIdx: number) => void;
}

export const ResumeBuilderSectionEditorTab: React.FC<ResumeBuilderSectionEditorTabProps> = ({
  resumeData,
  onResumeDataChange,
  onAskCopilot,
  onOpenBulletImprover,
}) => (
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
            className="w-full bg-zinc-50 dark:bg-[#16161d] border border-zinc-200 dark:border-zinc-700 rounded-lg p-2 text-xs text-zinc-950 dark:text-white focus:outline-none focus:border-violet-500"
          />
        </div>
        <div>
          <label className="text-[11px] text-zinc-600 dark:text-zinc-400 font-medium block mb-1">Target Title</label>
          <input
            type="text"
            value={resumeData?.title || ""}
            onChange={(e) => onResumeDataChange((prev) => (prev ? { ...prev, title: e.target.value } : null))}
            className="w-full bg-zinc-50 dark:bg-[#16161d] border border-zinc-200 dark:border-zinc-700 rounded-lg p-2 text-xs text-zinc-950 dark:text-white focus:outline-none focus:border-violet-500"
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
            className="w-full bg-zinc-50 dark:bg-[#16161d] border border-zinc-200 dark:border-zinc-700 rounded-lg p-2 text-xs text-zinc-950 dark:text-white focus:outline-none focus:border-violet-500"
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
            className="w-full bg-zinc-50 dark:bg-[#16161d] border border-zinc-200 dark:border-zinc-700 rounded-lg p-2 text-xs text-zinc-950 dark:text-white focus:outline-none focus:border-violet-500"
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
              onChange={(e) => {
                const val = e.target.value;
                onResumeDataChange((prev) => {
                  if (!prev) return null;
                  const updated = [...prev.experience];
                  updated[expIdx] = { ...updated[expIdx], position: val };
                  return { ...prev, experience: updated };
                });
              }}
              className="bg-white dark:bg-[#111116] border border-zinc-200 dark:border-zinc-700 rounded-lg p-2 text-xs text-zinc-950 dark:text-white font-semibold focus:outline-none focus:border-violet-500"
            />
            <input
              type="text"
              placeholder="Company"
              value={exp.company}
              onChange={(e) => {
                const val = e.target.value;
                onResumeDataChange((prev) => {
                  if (!prev) return null;
                  const updated = [...prev.experience];
                  updated[expIdx] = { ...updated[expIdx], company: val };
                  return { ...prev, experience: updated };
                });
              }}
              className="bg-white dark:bg-[#111116] border border-zinc-200 dark:border-zinc-700 rounded-lg p-2 text-xs text-zinc-950 dark:text-white focus:outline-none focus:border-violet-500"
            />
            <input
              type="text"
              placeholder="Duration"
              value={exp.duration}
              onChange={(e) => {
                const val = e.target.value;
                onResumeDataChange((prev) => {
                  if (!prev) return null;
                  const updated = [...prev.experience];
                  updated[expIdx] = { ...updated[expIdx], duration: val };
                  return { ...prev, experience: updated };
                });
              }}
              className="bg-white dark:bg-[#111116] border border-zinc-200 dark:border-zinc-700 rounded-lg p-2 text-xs text-zinc-950 dark:text-white focus:outline-none focus:border-violet-500"
            />
          </div>

          <div className="space-y-2">
            {exp.bulletPoints?.map((bp, bpIdx) => (
              <div key={`edit-bp-${expIdx}-${bpIdx}`} className="flex items-center gap-2">
                <input
                  type="text"
                  value={bp}
                  onChange={(e) => {
                    const val = e.target.value;
                    onResumeDataChange((prev) => {
                      if (!prev) return null;
                      const updated = [...prev.experience];
                      const bps = [...updated[expIdx].bulletPoints];
                      bps[bpIdx] = val;
                      updated[expIdx] = { ...updated[expIdx], bulletPoints: bps };
                      return { ...prev, experience: updated };
                    });
                  }}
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
                  onClick={() => {
                    onResumeDataChange((prev) => {
                      if (!prev) return null;
                      const updated = [...prev.experience];
                      const bps = updated[expIdx].bulletPoints.filter((_, i) => i !== bpIdx);
                      updated[expIdx] = { ...updated[expIdx], bulletPoints: bps };
                      return { ...prev, experience: updated };
                    });
                  }}
                  className="text-rose-600 dark:text-rose-400 hover:text-rose-700 dark:hover:text-rose-300 p-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => {
                onResumeDataChange((prev) => {
                  if (!prev) return null;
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
              }}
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
              const arr = e.target.value
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean);
              onResumeDataChange((prev) => (prev ? { ...prev, skills: { ...prev.skills, core: arr } } : null));
            }}
            className="w-full bg-zinc-50 dark:bg-[#16161d] border border-zinc-200 dark:border-zinc-700 rounded-lg p-2 text-xs text-zinc-950 dark:text-white focus:outline-none focus:border-violet-500"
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
              const arr = e.target.value
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean);
              onResumeDataChange((prev) => (prev ? { ...prev, skills: { ...prev.skills, tools: arr } } : null));
            }}
            className="w-full bg-zinc-50 dark:bg-[#16161d] border border-zinc-200 dark:border-zinc-700 rounded-lg p-2 text-xs text-zinc-950 dark:text-white focus:outline-none focus:border-violet-500"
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
            onChange={(e) => {
              const val = e.target.value;
              onResumeDataChange((prev) => {
                if (!prev) return null;
                const updated = [...prev.education];
                updated[eduIdx] = { ...updated[eduIdx], degree: val };
                return { ...prev, education: updated };
              });
            }}
            className="bg-white dark:bg-[#111116] border border-zinc-200 dark:border-zinc-700 rounded-lg p-2 text-xs text-zinc-950 dark:text-white font-semibold focus:outline-none focus:border-violet-500"
          />
          <input
            type="text"
            placeholder="Institution"
            value={edu.institution}
            onChange={(e) => {
              const val = e.target.value;
              onResumeDataChange((prev) => {
                if (!prev) return null;
                const updated = [...prev.education];
                updated[eduIdx] = { ...updated[eduIdx], institution: val };
                return { ...prev, education: updated };
              });
            }}
            className="bg-white dark:bg-[#111116] border border-zinc-200 dark:border-zinc-700 rounded-lg p-2 text-xs text-zinc-950 dark:text-white focus:outline-none focus:border-violet-500"
          />
          <div className="flex items-center gap-2">
            <input
              type="text"
              placeholder="Year"
              value={edu.year}
              onChange={(e) => {
                const val = e.target.value;
                onResumeDataChange((prev) => {
                  if (!prev) return null;
                  const updated = [...prev.education];
                  updated[eduIdx] = { ...updated[eduIdx], year: val };
                  return { ...prev, education: updated };
                });
              }}
              className="flex-1 bg-white dark:bg-[#111116] border border-zinc-200 dark:border-zinc-700 rounded-lg p-2 text-xs text-zinc-950 dark:text-white focus:outline-none focus:border-violet-500"
            />
            <button
              type="button"
              aria-label="Remove education"
              onClick={() => {
                onResumeDataChange((prev) => {
                  if (!prev) return null;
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
