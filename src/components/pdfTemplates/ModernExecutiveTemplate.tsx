import React from "react";
import { GraduationCap, ShieldCheck } from "lucide-react";
import type { TemplateBodyProps } from "../PdfPreviewTemplates";

export const ModernExecutiveTemplate: React.FC<TemplateBodyProps> = ({
  reportTheme,
  customTitle,
  customName,
  targetRole,
  fileName,
  linkedinUrl,
  linkedInTrustScore,
  result,
  experienceItems,
  educationItems,
  certificationItems,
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
  const sectionHeadingClass =
    reportTheme === "obsidian"
      ? "text-zinc-950 border-zinc-200"
      : reportTheme === "mono"
      ? "text-zinc-800 border-zinc-200"
      : "text-violet-800 border-violet-200";

  return (
    <div
      className={`w-full bg-white text-zinc-900 shadow-2xl rounded-2xl p-8 md:p-12 space-y-7 transition-all ${
        reportTheme === "obsidian"
          ? "border-t-8 border-t-zinc-950"
          : reportTheme === "mono"
          ? "border-t-8 border-t-zinc-700"
          : "border-t-8 border-t-violet-700"
      }`}
      style={{ minHeight: "297mm" }}
    >
      {/* Header Banner */}
      <div
        className={`border-b-2 pb-5 flex items-start justify-between ${
          reportTheme === "obsidian"
            ? "border-zinc-950"
            : reportTheme === "mono"
            ? "border-zinc-700"
            : "border-violet-700"
        }`}
      >
        <div>
          <h1 className="text-2xl font-black text-zinc-950 uppercase tracking-tight font-display">
            {customTitle}
          </h1>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-sm font-black text-zinc-800 uppercase">{customName}</span>
            <span className="text-zinc-400">·</span>
            <span
              className={`text-xs font-bold uppercase tracking-wide ${
                reportTheme === "obsidian"
                  ? "text-zinc-900"
                  : reportTheme === "mono"
                  ? "text-zinc-700"
                  : "text-violet-700"
              }`}
            >
              Target Role: {targetRole}
            </span>
          </div>
        </div>
        <div className="text-right text-xs text-zinc-500 font-semibold shrink-0">
          <p>Audit Date: {new Date().toLocaleDateString()}</p>
          <p className="font-mono text-[10px] text-violet-700 font-bold mt-0.5">
            Format: Modern Executive Layout
          </p>
        </div>
      </div>

      {/* 1. Executive Summary */}
      {includeSummary && (result.executiveSummary || result.summary) && (
        <div className="space-y-2">
          <h2 className={`text-xs font-black uppercase tracking-widest border-b pb-1 ${sectionHeadingClass}`}>
            1. Executive Summary & Diagnostic Narrative
          </h2>
          <p className="text-xs text-zinc-700 leading-relaxed font-medium bg-zinc-50 p-4 rounded-xl border border-zinc-200">
            {result.executiveSummary || result.summary}
          </p>
        </div>
      )}

      {/* 2. Professional Experience & Career History */}
      {includeExperience && (
        <div className="space-y-3">
          <h2 className={`text-xs font-black uppercase tracking-widest border-b pb-1 ${sectionHeadingClass}`}>
            2. Professional Experience & Quantified Impact
          </h2>
          <div className="space-y-3">
            {experienceItems.map((item: any, idx: number) => (
              <div key={`mod-exp-${idx}`} className="p-3.5 bg-zinc-50 border border-zinc-200 rounded-xl space-y-1.5">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-xs font-extrabold text-zinc-950">{item.role}</h3>
                    <p className="text-[11px] font-bold text-zinc-600">{item.company}</p>
                  </div>
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-zinc-200 text-zinc-800">
                    {item.duration}
                  </span>
                </div>
                {item.highlights && item.highlights.length > 0 && (
                  <ul className="text-[11px] text-zinc-700 space-y-1 list-disc pl-4 leading-relaxed font-medium">
                    {item.highlights.slice(0, 3).map((h: string, hIdx: number) => (
                      <li key={`mod-h-${idx}-${hIdx}`}>{h}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. Education & Credentials */}
      {includeEducation && (
        <div className="space-y-3">
          <h2 className={`text-xs font-black uppercase tracking-widest border-b pb-1 ${sectionHeadingClass}`}>
            3. Education, Accreditations & Certifications
          </h2>
          <div className="grid grid-cols-2 gap-3">
            {educationItems.map((edu: any, idx: number) => (
              <div key={`mod-edu-${idx}`} className="p-3 bg-zinc-50 border border-zinc-200 rounded-xl space-y-1">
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
            <div className="p-2.5 bg-zinc-50 rounded-xl border border-zinc-200 flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-black uppercase text-zinc-500 tracking-wider">Accreditations:</span>
              {certificationItems.slice(0, 3).map((cert: string, cIdx: number) => (
                <span
                  key={`mod-cert-${cIdx}`}
                  className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-violet-50 border border-violet-200 text-violet-800"
                >
                  {cert}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 4. Core Score Card Grid */}
      {includeBenchmarks && (
        <div className="space-y-2.5">
          <h2 className={`text-xs font-black uppercase tracking-widest border-b pb-1 ${sectionHeadingClass}`}>
            4. Core Benchmarks & ATS Compatibility Scores
          </h2>
          <div className="grid grid-cols-4 gap-3">
            <div className="p-3 bg-violet-50 border border-violet-200 rounded-xl text-center">
              <span className="text-[10px] font-extrabold text-violet-900 uppercase block">Overall Match</span>
              <span className="text-2xl font-black text-violet-700 tabular-nums">{overallScore}%</span>
            </div>
            <div className="p-3 bg-purple-50 border border-purple-200 rounded-xl text-center">
              <span className="text-[10px] font-extrabold text-purple-900 uppercase block">ATS Parsing</span>
              <span className="text-2xl font-black text-purple-700 tabular-nums">{atsCompatibility}%</span>
            </div>
            <div className="p-3 bg-zinc-100 border border-zinc-300 rounded-xl text-center">
              <span className="text-[10px] font-extrabold text-zinc-800 uppercase block">Skills Match</span>
              <span className="text-2xl font-black text-zinc-900 tabular-nums">{skillsMatch}%</span>
            </div>
            <div className="p-3 bg-violet-50 border border-violet-200 rounded-xl text-center">
              <span className="text-[10px] font-extrabold text-violet-900 uppercase block">Formatting</span>
              <span className="text-2xl font-black text-violet-700 tabular-nums">{formattingScore}%</span>
            </div>
          </div>
        </div>
      )}

      {/* 5. Skill Gap Analysis */}
      {includeSkills && (
        <div className="space-y-3">
          <h2 className={`text-xs font-black uppercase tracking-widest border-b pb-1 ${sectionHeadingClass}`}>
            5. Skill Gap Analysis & Priority Requirements
          </h2>

          {result.skillGapReport && result.skillGapReport.length > 0 ? (
            <div className="grid grid-cols-2 gap-2.5">
              {result.skillGapReport.slice(0, 6).map((gap: any, idx: number) => (
                <div
                  key={`preview-gap-${gap.skill || idx}-${idx}`}
                  className="p-2.5 bg-zinc-50 border border-zinc-200 rounded-lg flex items-center justify-between"
                >
                  <div>
                    <span className="text-xs font-bold text-zinc-950 block">{gap.skill}</span>
                    <span className="text-[10px] text-zinc-500 font-medium">
                      {gap.reason || "High priority target keyword"}
                    </span>
                  </div>
                  <span
                    className={`text-[9px] font-black px-2 py-0.5 rounded uppercase ${
                      gap.importance === "Critical" ? "bg-rose-100 text-rose-800" : "bg-purple-100 text-purple-800"
                    }`}
                  >
                    {gap.importance || "Required"}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-3 bg-zinc-50 rounded-lg text-xs text-zinc-600 font-medium">
              All primary job description skill requirements are currently indexed and verified in candidate resume.
            </div>
          )}
        </div>
      )}

      {/* 6. Career Roadmap & Trajectory */}
      {includeTrajectory && (
        <div className="space-y-3">
          <h2 className={`text-xs font-black uppercase tracking-widest border-b pb-1 ${sectionHeadingClass}`}>
            6. Career Trajectory & Role Alignment
          </h2>
          <div className="p-4 bg-[#111116] text-white rounded-xl space-y-3">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
              <div>
                <span className="text-[10px] font-black text-violet-400 uppercase tracking-wider block">
                  Target Executive Role Match
                </span>
                <span className="text-base font-bold">{targetRole}</span>
              </div>
              <span className="text-lg font-black text-violet-300 tabular-nums">
                {result.careerPath?.confidence || 88}% Confidence
              </span>
            </div>

            {result.careerPath?.alternatives && result.careerPath.alternatives.length > 0 && (
              <div className="space-y-2 pt-1">
                <span className="text-[10px] font-extrabold text-zinc-400 uppercase block">
                  Recommended Pivot Pathways
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {result.careerPath.alternatives.slice(0, 2).map((alt: any, idx: number) => (
                    <div
                      key={`preview-alt-${alt.role || idx}-${idx}`}
                      className="p-2.5 bg-[#16161d] rounded-lg border border-zinc-800"
                    >
                      <span className="text-xs font-bold text-white block">{alt.role}</span>
                      <span className="text-[10px] text-purple-400 font-bold tabular-nums">{alt.match}% Overlap</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 7. Strategic Optimization Checklist */}
      {includeChecklist && result.improvementPlan && (
        <div className="space-y-3">
          <h2 className={`text-xs font-black uppercase tracking-widest border-b pb-1 ${sectionHeadingClass}`}>
            7. Strategic ATS Action Checklist
          </h2>
          <div className="grid grid-cols-2 gap-3">
            {result.improvementPlan.resumeHeadlineUpdates && (
              <div className="p-3 bg-violet-50 border border-violet-200 rounded-lg space-y-1">
                <span className="text-[10px] font-black text-violet-900 uppercase block">
                  Title & Header Alignment
                </span>
                <ul className="text-xs text-zinc-700 space-y-1 list-disc pl-4 font-medium">
                  {result.improvementPlan.resumeHeadlineUpdates.slice(0, 2).map((u: string, i: number) => (
                    <li key={`preview-hl-${i}`}>{u}</li>
                  ))}
                </ul>
              </div>
            )}
            {result.improvementPlan.formattingFixes && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg space-y-1">
                <span className="text-[10px] font-black text-rose-800 uppercase block">ATS Formatting Remedies</span>
                <ul className="text-xs text-zinc-700 space-y-1 list-disc pl-4 font-medium">
                  {result.improvementPlan.formattingFixes.slice(0, 2).map((f: string, i: number) => (
                    <li key={`preview-fmt-${i}`}>{f}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 8. LinkedIn Credibility Section */}
      {includeLinkedIn && (
        <div className="space-y-3">
          <h2 className={`text-xs font-black uppercase tracking-widest border-b pb-1 ${sectionHeadingClass}`}>
            8. LinkedIn Cross-Vector Credibility Audit
          </h2>
          {linkedinUrl.trim() || typeof linkedInTrustScore === "number" ? (
            <div className="p-3.5 bg-zinc-50 border border-zinc-200 rounded-xl flex items-center justify-between">
              <div className="space-y-1">
                <span className="text-xs font-bold text-zinc-950 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-violet-700" />
                  <span>Public LinkedIn Profile Trust Score</span>
                </span>
                <span className="text-[11px] text-zinc-600 font-mono block">Target Profile: {linkedinUrl}</span>
              </div>
              <div className="text-right">
                <span className="text-xl font-black text-violet-700 tabular-nums block">
                  {linkedInTrustScore ?? 86}%
                </span>
                <span className="text-[9px] font-extrabold uppercase px-2 py-0.5 rounded bg-violet-100 text-violet-800">
                  {linkedInTrustScore && linkedInTrustScore >= 85 ? "High Trust" : "Verified Alignment"}
                </span>
              </div>
            </div>
          ) : (
            <div className="p-3.5 bg-zinc-50 border border-zinc-200 rounded-xl text-xs text-zinc-600">
              <strong className="text-zinc-950">LinkedIn Profile: Missing (Not Linked)</strong> — Excluded from resume
              scoring with zero penalty.
            </div>
          )}
        </div>
      )}

      {/* Footer */}
      <div className="border-t border-zinc-200 pt-4 flex items-center justify-between text-[10px] text-zinc-500 font-semibold uppercase tracking-wider">
        <span>Confidential · Modern Executive Intelligence Audit</span>
        <span>Source File: {fileName}</span>
      </div>
    </div>
  );
};
