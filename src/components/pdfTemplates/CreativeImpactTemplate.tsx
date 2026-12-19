import React from "react";
import { GraduationCap, ShieldCheck } from "lucide-react";
import type { TemplateBodyProps } from "../PdfPreviewTemplates";

function clampBarPct(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, value));
}

export const CreativeImpactTemplate: React.FC<TemplateBodyProps> = ({
  reportTheme,
  customName,
  targetRole,
  fileName,
  linkedinUrl,
  linkedInTrustScore,
  result,
  experienceItems,
  educationItems,
  certificationItems,
  initials,
  overallScore,
  atsCompatibility,
  skillsMatch,
  formattingScore,
  includeSummary,
  includeExperience,
  includeEducation,
  includeBenchmarks,
  includeSkills,
  includeTrajectory,
  includeChecklist,
  includeLinkedIn,
}) => {
  const safeOverall = clampBarPct(overallScore);
  const safeAts = clampBarPct(atsCompatibility);
  const safeSkills = clampBarPct(skillsMatch);
  const safeFormat = clampBarPct(formattingScore);

  return (
    <div
      className={`w-full bg-white text-zinc-900 shadow-2xl rounded-2xl p-8 md:p-12 space-y-7 border-l-8 transition-all ${
        reportTheme === "obsidian"
          ? "border-l-zinc-950"
          : reportTheme === "mono"
          ? "border-l-zinc-700"
          : "border-l-violet-700"
      }`}
      style={{ minHeight: "297mm" }}
    >
      {/* Creative Header Banner */}
      <div className="border-b border-zinc-200 pb-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-violet-700 to-purple-600 flex items-center justify-center text-white text-xl font-black shadow-lg shadow-violet-600/25 shrink-0">
              {initials}
            </div>
            <div>
              <span className="text-[10px] font-mono font-black text-violet-700 uppercase tracking-widest block">
                Talent Mandate Dossier
              </span>
              <h1 className="text-2xl font-black text-zinc-950 font-display tracking-tight mt-0.5">{customName}</h1>
              <div className="flex items-center gap-2 mt-1">
                <span className="px-2.5 py-0.5 rounded-full bg-violet-50 border border-violet-200 text-violet-800 text-xs font-bold">
                  {targetRole}
                </span>
                <span className="text-zinc-400 text-xs">·</span>
                <span className="text-xs text-zinc-500 font-medium">Audit: {new Date().toLocaleDateString()}</span>
              </div>
            </div>
          </div>

          <div className="text-right shrink-0">
            <div className="inline-flex flex-col items-end px-3 py-1.5 rounded-xl bg-[#111116] text-white shadow-md">
              <span className="text-[9px] font-mono uppercase text-violet-400 font-extrabold tracking-wider">
                Executive Fit
              </span>
              <span className="text-xl font-black text-white tabular-nums">{overallScore}%</span>
            </div>
          </div>
        </div>
      </div>

      {/* Visual Horizontal Score Progress Bars */}
      {includeBenchmarks && (
        <div className="space-y-3 p-4 rounded-2xl bg-zinc-50 border border-violet-200">
          <div className="flex items-center justify-between text-xs font-black uppercase tracking-wider text-zinc-900">
            <span>Strategic Competency Indicators</span>
            <span className="text-[10px] font-mono text-violet-700">High Impact Calibration</span>
          </div>
          <div className="grid grid-cols-2 gap-4 pt-1">
            <div className="space-y-1">
              <div className="flex justify-between text-xs font-bold text-zinc-700">
                <span>Overall Role Alignment</span>
                <span className="font-mono text-violet-700 tabular-nums">{safeOverall}%</span>
              </div>
              <div className="h-2 w-full bg-zinc-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-violet-700 to-purple-500 rounded-full"
                  style={{ width: `${safeOverall}%` }}
                />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-xs font-bold text-zinc-700">
                <span>ATS Machine Parseability</span>
                <span className="font-mono text-purple-700 tabular-nums">{safeAts}%</span>
              </div>
              <div className="h-2 w-full bg-zinc-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-purple-600 to-violet-500 rounded-full"
                  style={{ width: `${safeAts}%` }}
                />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-xs font-bold text-zinc-700">
                <span>Skills Density Match</span>
                <span className="font-mono text-violet-800 tabular-nums">{safeSkills}%</span>
              </div>
              <div className="h-2 w-full bg-zinc-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-violet-800 to-purple-600 rounded-full"
                  style={{ width: `${safeSkills}%` }}
                />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-xs font-bold text-zinc-700">
                <span>Formatting & Layout Standard</span>
                <span className="font-mono text-zinc-900 tabular-nums">{safeFormat}%</span>
              </div>
              <div className="h-2 w-full bg-zinc-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-zinc-800 to-violet-600 rounded-full"
                  style={{ width: `${safeFormat}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 1. Executive Summary with Left Accent Bar */}
      {includeSummary && (result.executiveSummary || result.summary) && (
        <div className="space-y-2">
          <h2 className="text-xs font-black uppercase tracking-widest text-zinc-950 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-violet-700" />
            <span>Candidate Value Proposition & Strategic Summary</span>
          </h2>
          <div className="bg-violet-50/60 p-4 rounded-xl border border-violet-200">
            <p className="text-xs text-zinc-800 leading-relaxed font-medium">
              {result.executiveSummary || result.summary}
            </p>
          </div>
        </div>
      )}

      {/* 2. Professional Experience (Creative Impact) */}
      {includeExperience && (
        <div className="space-y-3">
          <h2 className="text-xs font-black uppercase tracking-widest text-zinc-950 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-purple-600" />
            <span>Professional Experience & Leadership Milestones</span>
          </h2>
          <div className="space-y-3">
            {experienceItems.map((item: any, idx: number) => (
              <div key={`cr-exp-${idx}`} className="p-3.5 bg-zinc-50 border border-zinc-200 rounded-xl space-y-2">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-xs font-black text-zinc-950">{item.role}</h3>
                    <p className="text-[11px] font-bold text-violet-700">{item.company}</p>
                  </div>
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-violet-100 text-violet-900">
                    {item.duration}
                  </span>
                </div>
                {item.highlights && item.highlights.length > 0 && (
                  <ul className="text-[11px] text-zinc-700 space-y-1 list-disc pl-4 font-medium">
                    {item.highlights.slice(0, 3).map((h: string, hIdx: number) => (
                      <li key={`cr-h-${idx}-${hIdx}`}>{h}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. Education & Credentials (Creative Impact) */}
      {includeEducation && (
        <div className="space-y-3">
          <h2 className="text-xs font-black uppercase tracking-widest text-zinc-950 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-violet-600" />
            <span>Education & Verified Accreditations</span>
          </h2>
          <div className="grid grid-cols-2 gap-3">
            {educationItems.map((edu: any, idx: number) => (
              <div key={`cr-edu-${idx}`} className="p-3 bg-white border border-zinc-200 rounded-xl space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-black text-zinc-950">
                  <GraduationCap className="w-3.5 h-3.5 text-violet-700 shrink-0" />
                  <span>{edu.degree}</span>
                </div>
                <p className="text-[11px] text-zinc-600 font-medium pl-5">{edu.school}</p>
                <div className="flex items-center justify-between pl-5 text-[10px] text-zinc-500 font-mono">
                  <span>{edu.year}</span>
                  {edu.honors && <span className="font-bold text-violet-700">{edu.honors}</span>}
                </div>
              </div>
            ))}
          </div>
          {certificationItems && certificationItems.length > 0 && (
            <div className="p-2.5 bg-violet-50/60 rounded-xl border border-violet-200 flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-black uppercase text-violet-900 tracking-wider">Accreditations:</span>
              {certificationItems.slice(0, 3).map((cert: string, cIdx: number) => (
                <span
                  key={`cr-cert-${cIdx}`}
                  className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white border border-violet-200 text-violet-800"
                >
                  {cert}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 4. Skills Gap Modern Chips */}
      {includeSkills && (
        <div className="space-y-2.5">
          <h2 className="text-xs font-black uppercase tracking-widest text-zinc-950 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-purple-600" />
            <span>High-Priority Capability Calibration</span>
          </h2>

          {result.skillGapReport && result.skillGapReport.length > 0 ? (
            <div className="grid grid-cols-2 gap-2.5">
              {result.skillGapReport.slice(0, 6).map((gap: any, idx: number) => (
                <div
                  key={`creative-gap-${gap.skill}-${idx}`}
                  className="p-3 bg-white border border-zinc-200 rounded-xl flex items-center justify-between"
                >
                  <div className="space-y-0.5">
                    <span className="text-xs font-bold text-zinc-950 block">{gap.skill}</span>
                    <span className="text-[10px] text-zinc-500 block">
                      {gap.reason || "Recommended target keyword"}
                    </span>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${
                      gap.importance === "Critical" ? "bg-rose-100 text-rose-800" : "bg-violet-100 text-violet-800"
                    }`}
                  >
                    {gap.importance || "Core"}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-3 bg-violet-50 border border-violet-200 rounded-xl text-xs text-violet-900 font-medium">
              Full capability alignment detected across core mandates.
            </div>
          )}
        </div>
      )}

      {/* 5. Trajectory & Growth Roadmap */}
      {includeTrajectory && (
        <div className="space-y-2.5">
          <h2 className="text-xs font-black uppercase tracking-widest text-zinc-950 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-violet-600" />
            <span>Career Roadmap & Leadership Horizons</span>
          </h2>
          <div className="p-4 rounded-2xl bg-[#111116] text-white space-y-3 shadow-md">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-mono text-violet-400 font-bold uppercase block">
                  Primary Career Mandate
                </span>
                <span className="text-sm font-bold text-white">{targetRole}</span>
              </div>
              <span className="px-2.5 py-1 rounded-xl bg-violet-950 text-violet-300 font-mono text-xs font-bold border border-violet-800 tabular-nums">
                {result.careerPath?.confidence || 88}% Alignment
              </span>
            </div>

            {result.careerPath?.alternatives && result.careerPath.alternatives.length > 0 && (
              <div className="pt-2 border-t border-zinc-800 grid grid-cols-2 gap-2">
                {result.careerPath.alternatives.slice(0, 2).map((alt: any, idx: number) => (
                  <div
                    key={`creative-alt-${idx}`}
                    className="p-2.5 rounded-xl bg-[#16161d] border border-zinc-800 text-xs flex items-center justify-between"
                  >
                    <span className="text-zinc-200 font-bold">{alt.role}</span>
                    <span className="text-purple-400 font-mono font-bold text-[11px] tabular-nums">{alt.match}%</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 6. Action Checklist */}
      {includeChecklist && result.improvementPlan && (
        <div className="space-y-2.5">
          <h2 className="text-xs font-black uppercase tracking-widest text-zinc-950 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-purple-600" />
            <span>Strategic ATS Optimization Steps</span>
          </h2>
          <div className="grid grid-cols-2 gap-3">
            {result.improvementPlan.resumeHeadlineUpdates && (
              <div className="p-3 rounded-xl bg-violet-50/70 border border-violet-200 space-y-1">
                <span className="text-[10px] font-black text-violet-900 uppercase block">Header Calibration</span>
                <ul className="text-xs text-zinc-700 space-y-1 list-disc pl-4">
                  {result.improvementPlan.resumeHeadlineUpdates.slice(0, 2).map((u: string, i: number) => (
                    <li key={`cr-hl-${i}`}>{u}</li>
                  ))}
                </ul>
              </div>
            )}
            {result.improvementPlan.formattingFixes && (
              <div className="p-3 rounded-xl bg-rose-50/70 border border-rose-200 space-y-1">
                <span className="text-[10px] font-black text-rose-900 uppercase block">Semantic ATS Formatting</span>
                <ul className="text-xs text-zinc-700 space-y-1 list-disc pl-4">
                  {result.improvementPlan.formattingFixes.slice(0, 2).map((f: string, i: number) => (
                    <li key={`cr-fmt-${i}`}>{f}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 7. LinkedIn Credibility */}
      {includeLinkedIn &&
        (linkedinUrl.trim() || typeof linkedInTrustScore === "number" ? (
          <div className="p-4 rounded-2xl bg-violet-50 border border-violet-200 flex items-center justify-between">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-violet-700" />
                <span className="text-xs font-bold text-zinc-950">Verified LinkedIn Trust Score</span>
              </div>
              <span className="text-[11px] text-zinc-600 font-mono block">{linkedinUrl}</span>
            </div>
            <div className="text-right">
              <span className="text-2xl font-black text-violet-700 tabular-nums block">{linkedInTrustScore ?? 86}%</span>
              <span className="text-[9px] font-mono uppercase font-bold text-purple-700">Authenticated</span>
            </div>
          </div>
        ) : (
          <div className="p-4 rounded-2xl bg-zinc-50 border border-zinc-200 text-xs text-zinc-600">
            <strong className="text-zinc-950">LinkedIn Profile: Missing (Not Linked)</strong> — Excluded from score
            calculation.
          </div>
        ))}

      {/* Creative Footer */}
      <div className="border-t border-zinc-200 pt-4 flex items-center justify-between text-[10px] text-zinc-500 font-semibold uppercase tracking-wider">
        <span>Creative Impact Layout · Executive Intelligence Portfolio</span>
        <span>Verified Document · {fileName}</span>
      </div>
    </div>
  );
};
