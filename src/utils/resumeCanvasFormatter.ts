import type { AnalysisResult } from "../types";
import type { FormattingFixesState } from "../components/ResumeQuickFixToolbar";

export function buildCanvasRawResumeText(result: AnalysisResult): string {
  if (result.atsMetadata?.rawText) {
    return result.atsMetadata.rawText;
  }
  const missingSkillsList =
    result.missingSkills || result.skillGapReport?.map((s) => s.skill) || [];
  const skillsList = result.foundSkills.slice(0, 15).join(", ");
  return `TARGET ROLE: ${result.careerPath.topRole || "Executive Leadership"}
OVERALL MATCH SCORE: ${result.overallScore}% | ATS COMPATIBILITY: ${result.atsCompatibility}%

PROFESSIONAL SUMMARY
${result.executiveSummary || "Demonstrated executive leadership with cross-functional mastery, team stewardship, and sustained track record delivering strategic impact across core organizational pillars."}

CORE COMPETENCIES & KEYWORDS
${skillsList || "Strategic Leadership, Operational Excellence, Budget Management, Cross-Functional Leadership"}

KEY CAREER STRENGTHS
${result.foundSkills.map((s) => `• Demonstrated capability in ${s}`).join("\n")}

RECOMMENDED STRATEGIC ADDITIONS (CRITICAL ATS KEYWORDS)
${missingSkillsList.map((s) => `• Recommended keyword addition: ${s}`).join("\n")}

CAREER TRAJECTORY & ROADMAP
Primary Target: ${result.careerPath.topRole} (${result.careerPath.confidence}% Alignment)
${result.careerPath.alternatives.map((a) => `Pivot Alternative: ${a.role} (${a.match}% Alignment)`).join("\n")}`;
}

export function applyCanvasFormattingFixes(
  rawText: string,
  options: { removeComplexTables: boolean; standardizeHeaders: boolean }
): string {
  let text = rawText;

  if (options.removeComplexTables) {
    const lines = text.split("\n");
    const cleaned = lines.map((line) => {
      if (/^(\|[ -:]+\|)+$/.test(line.trim()) || /^(\+[-+]+\+)+$/.test(line.trim())) {
        return "";
      }
      if (line.includes("|") && line.trim().startsWith("|") && line.trim().endsWith("|")) {
        const parts = line
          .split("|")
          .map((p) => p.trim())
          .filter(Boolean);
        if (parts.length > 1) {
          return `• ${parts[0]}: ${parts.slice(1).join(" — ")}`;
        }
      } else if (line.includes(" | ")) {
        const parts = line
          .split(" | ")
          .map((p) => p.trim())
          .filter(Boolean);
        if (parts.length >= 2) {
          return `${parts[0]}\n  • ${parts.slice(1).join(" • ")}`;
        }
      } else if (line.includes("\t") && line.split("\t").filter(Boolean).length >= 2) {
        const parts = line
          .split("\t")
          .map((p) => p.trim())
          .filter(Boolean);
        return `• ${parts.join(" — ")}`;
      }
      return line;
    });
    text = cleaned.filter((l, idx, arr) => !(l === "" && arr[idx - 1] === "")).join("\n");
  }

  if (options.standardizeHeaders) {
    text = text
      .replace(/^(Summary|About Me|Profile|Professional Bio)[:]?$/gim, "PROFESSIONAL SUMMARY")
      .replace(
        /^(Skills|Technical Skills|Competencies|Core Skills)[:]?$/gim,
        "CORE COMPETENCIES & TECHNICAL SKILLS"
      )
      .replace(
        /^(Work Experience|Experience|Employment History|Career History)[:]?$/gim,
        "PROFESSIONAL EXPERIENCE"
      )
      .replace(
        /^(Education|Academic Background|Degrees)[:]?$/gim,
        "EDUCATION & CREDENTIALS"
      )
      .replace(
        /^(Projects|Key Projects|Portfolio)[:]?$/gim,
        "KEY PROJECTS & ACHIEVEMENTS"
      );
  }

  return text;
}

export function getCanvasFontFamilyStyle(
  convertToStandardFont: boolean,
  selectedFont: FormattingFixesState["selectedFont"]
): { fontFamily: string } | undefined {
  if (!convertToStandardFont) return undefined;
  switch (selectedFont) {
    case "Arial":
      return { fontFamily: "Arial, Helvetica, sans-serif" };
    case "Calibri":
      return { fontFamily: "Calibri, 'Segoe UI', sans-serif" };
    case "Georgia":
      return { fontFamily: "Georgia, 'Times New Roman', serif" };
    case "Inter":
    default:
      return { fontFamily: "'Inter', Arial, -apple-system, BlinkMacSystemFont, sans-serif" };
  }
}
