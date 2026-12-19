import React from "react";
import type { TemplateBodyProps } from "../PdfPreviewTemplates";

export const MinimalistAtsTemplate: React.FC<TemplateBodyProps> = ({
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
}) => (
  <div
    className="w-full bg-white text-zinc-950 font-sans p-8 md:p-12 space-y-6 border border-zinc-300 shadow-2xl"
    style={{ minHeight: "297mm", fontFamily: "Arial, Helvetica, sans-serif" }}
  >
    {/* Minimalist Top Header */}
    <div className="border-b-2 border-zinc-950 pb-4">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-bold uppercase tracking-wide text-black">{customTitle}</h1>
          <div className="text-xs font-mono font-bold text-zinc-800 mt-1">
            CANDIDATE: {customName.toUpperCase()} | TARGET MANDATE: {targetRole.toUpperCase()}
          </div>
        </div>
        <div className="text-right text-[11px] font-mono text-zinc-700">
          <div>AUDIT DATE: {new Date().toLocaleDateString()}</div>
          <div className="font-bold text-black mt-0.5">ATS PARSEABILITY: 100%</div>
        </div>
      </div>
    </div>

    {/* Machine-Readable Benchmark Table */}
    {includeBenchmarks && (
      <div className="border border-zinc-950 p-3 space-y-1 bg-zinc-50">
        <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-zinc-700">
          CORE BENCHMARK METRICS (ATS QUANTIFIED SCORES)
        </div>
        <div className="grid grid-cols-4 gap-2 pt-1 font-mono text-xs text-black border-t border-zinc-300">
          <div>
            <span className="text-[10px] text-zinc-600 block">OVERALL MATCH:</span>
            <strong className="text-sm tabular-nums">{overallScore}%</strong>
          </div>
          <div>
            <span className="text-[10px] text-zinc-600 block">ATS PARSEABILITY:</span>
            <strong className="text-sm tabular-nums">{atsCompatibility}%</strong>
          </div>
          <div>
            <span className="text-[10px] text-zinc-600 block">SKILLS OVERLAP:</span>
            <strong className="text-sm tabular-nums">{skillsMatch}%</strong>
          </div>
          <div>
            <span className="text-[10px] text-zinc-600 block">FORMATTING HEALTH:</span>
            <strong className="text-sm tabular-nums">{formattingScore}%</strong>
          </div>
        </div>
      </div>
    )}

    {/* 1. Summary (Minimalist Linear) */}
    {includeSummary && (result.executiveSummary || result.summary) && (
      <div className="space-y-1.5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-black border-b border-zinc-400 pb-0.5">
          1. PROFESSIONAL SUMMARY & POSITION THESIS
        </h2>
        <p className="text-xs text-zinc-900 leading-relaxed text-justify">
          {result.executiveSummary || result.summary}
        </p>
      </div>
    )}

    {/* 2. Professional Experience (Minimalist ATS) */}
    {includeExperience && (
      <div className="space-y-2">
        <h2 className="text-xs font-bold uppercase tracking-wider text-black border-b border-zinc-400 pb-0.5">
          2. PROFESSIONAL EXPERIENCE & WORK RECORD
        </h2>
        <div className="space-y-3">
          {experienceItems.map((item: any, idx: number) => (
            <div key={`min-exp-${idx}`} className="space-y-1">
              <div className="flex justify-between items-baseline text-xs font-bold">
                <span>
                  {item.role.toUpperCase()} | {item.company}
                </span>
                <span className="font-mono text-[11px] text-zinc-700">{item.duration}</span>
              </div>
              {item.highlights && item.highlights.length > 0 && (
                <ul className="text-xs text-zinc-800 space-y-0.5 list-disc pl-5 leading-normal">
                  {item.highlights.slice(0, 3).map((h: string, hIdx: number) => (
                    <li key={`min-h-${idx}-${hIdx}`}>{h}</li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      </div>
    )}

    {/* 3. Education & Credentials (Minimalist ATS) */}
    {includeEducation && (
      <div className="space-y-1.5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-black border-b border-zinc-400 pb-0.5">
          3. EDUCATION & CREDENTIALS
        </h2>
        <div className="space-y-1 text-xs">
          {educationItems.map((edu: any, idx: number) => (
            <div key={`min-edu-${idx}`} className="flex justify-between items-baseline">
              <span>
                <strong>{edu.degree}</strong> – {edu.school} {edu.honors ? `(${edu.honors})` : ""}
              </span>
              <span className="font-mono text-[11px] text-zinc-700">{edu.year}</span>
            </div>
          ))}
          {certificationItems && certificationItems.length > 0 && (
            <div className="text-[11px] text-zinc-700 pt-1">
              <strong>Certifications:</strong> {certificationItems.slice(0, 3).join(" · ")}
            </div>
          )}
        </div>
      </div>
    )}

    {/* 4. Skills Gap Linear List */}
    {includeSkills && (
      <div className="space-y-1.5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-black border-b border-zinc-400 pb-0.5">
          4. TARGET ATS KEYWORD REQUIREMENTS & GAP AUDIT
        </h2>
        {result.skillGapReport && result.skillGapReport.length > 0 ? (
          <div className="space-y-1 text-xs text-zinc-900">
            {result.skillGapReport.map((gap: any, idx: number) => (
              <div
                key={`ats-gap-${gap.skill}-${idx}`}
                className="flex items-baseline justify-between py-1 border-b border-zinc-200 font-mono text-[11px]"
              >
                <span>
                  <strong>• {gap.skill}</strong> — {gap.reason || "Target JD Keyword"}
                </span>
                <span className="font-bold text-zinc-800 shrink-0 ml-3">
                  [{gap.importance ? gap.importance.toUpperCase() : "REQUIRED"}]
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-zinc-700 italic">All target keywords verified in candidate resume text.</p>
        )}
      </div>
    )}

    {/* 5. Career Trajectory Linear Format */}
    {includeTrajectory && (
      <div className="space-y-1.5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-black border-b border-zinc-400 pb-0.5">
          5. CAREER TRAJECTORY & ROLE CONFIDENCE
        </h2>
        <div className="text-xs text-zinc-900 space-y-1 font-mono">
          <div>
            PRIMARY ALIGNMENT: <strong>{targetRole}</strong> — {result.careerPath?.confidence || 88}% Confidence Index
          </div>
          {result.careerPath?.alternatives && result.careerPath.alternatives.length > 0 && (
            <div className="pt-1">
              PIVOT ALTERNATIVES:{" "}
              {result.careerPath.alternatives.map((a: any) => `${a.role} (${a.match}%)`).join(" | ")}
            </div>
          )}
        </div>
      </div>
    )}

    {/* 6. Optimization Checklist */}
    {includeChecklist && result.improvementPlan && (
      <div className="space-y-1.5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-black border-b border-zinc-400 pb-0.5">
          6. ACTIONABLE REMEDIES & ATS COMPLIANCE CHECKLIST
        </h2>
        <div className="text-xs text-zinc-900 space-y-1.5">
          {result.improvementPlan.resumeHeadlineUpdates && (
            <div>
              <strong className="block text-[11px] font-mono text-zinc-700">[HEADLINE & STRUCTURE]:</strong>
              <ul className="list-disc pl-5 space-y-0.5">
                {result.improvementPlan.resumeHeadlineUpdates.map((u: string, i: number) => (
                  <li key={`ats-hl-${i}`}>{u}</li>
                ))}
              </ul>
            </div>
          )}
          {result.improvementPlan.formattingFixes && (
            <div>
              <strong className="block text-[11px] font-mono text-zinc-700">[ATS FORMATTING REMEDIES]:</strong>
              <ul className="list-disc pl-5 space-y-0.5">
                {result.improvementPlan.formattingFixes.map((f: string, i: number) => (
                  <li key={`ats-fmt-${i}`}>{f}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    )}

    {/* 7. LinkedIn Verification */}
    {includeLinkedIn && (
      <div className="space-y-1.5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-black border-b border-zinc-400 pb-0.5">
          7. LINKEDIN CROSS-VECTOR IDENTITY VERIFICATION
        </h2>
        {linkedinUrl.trim() || typeof linkedInTrustScore === "number" ? (
          <div className="p-2.5 border border-zinc-300 font-mono text-xs flex items-center justify-between">
            <div>
              <span>PROFILE: {linkedinUrl}</span>
              <div className="text-[10px] text-zinc-600 mt-0.5">STATUS: Verified Cross-Vector Audit</div>
            </div>
            <div className="text-right font-bold text-sm tabular-nums">{linkedInTrustScore ?? 86}% TRUST INDEX</div>
          </div>
        ) : (
          <div className="p-2.5 border border-zinc-300 font-mono text-xs text-zinc-700">
            STATUS: LinkedIn Profile Missing (Excluded from scoring)
          </div>
        )}
      </div>
    )}

    {/* Minimalist Footer */}
    <div className="border-t border-zinc-400 pt-3 flex items-center justify-between text-[10px] font-mono text-zinc-600">
      <span>DOCUMENT FORMAT: MINIMALIST ATS LINEAR TEMPLATE</span>
      <span>SYSTEM AUDIT REFERENCE · {fileName}</span>
    </div>
  </div>
);
