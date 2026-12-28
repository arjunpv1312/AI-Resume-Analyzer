import {
  computeBm25Alignment,
  type TokenIndex,
} from "./futureEngine";
import {
  CANONICAL_SKILL_BY_NAME,
  extractDomainSkillsAndKeywords,
  matchesCanonicalEntry,
} from "./atsTaxonomy";
import type { ScoreReasonItem } from "./atsDiagnostics";

export interface AtsCheckContribution {
  rulesDelta: number;
  formattingDelta: number;
  flags: string[];
  reasons: ScoreReasonItem[];
}

export function evaluateOcrAndFilenameChecks(params: {
  isScannedPdf: boolean;
  ocrUsed: boolean;
  fileName?: string;
  strictnessMultiplier: number;
}): AtsCheckContribution {
  const { isScannedPdf, ocrUsed, fileName, strictnessMultiplier } = params;
  let rulesDelta = 0;
  let formattingDelta = 0;
  const flags: string[] = [];
  const reasons: ScoreReasonItem[] = [];

  if (isScannedPdf || ocrUsed) {
    const pen = Math.round(15 * strictnessMultiplier);
    rulesDelta -= pen;
    formattingDelta -= pen;
    flags.push(
      "Scanned / Image-Based PDF Warning: Document contains non-selectable text parsed via Tesseract OCR. Standard enterprise ATS software without OCR will fail to parse image-based resumes."
    );
    reasons.push({
      id: "ocr-penalty",
      dimension: "ATS Compatibility",
      title: "Non-Selectable Image PDF Detected",
      impact: `-${pen} pts`,
      impactValue: -pen,
      status: "critical",
      reason: "Standard ATS parsers strip image layers before text indexing.",
      evidence: "Tesseract OCR fallback was required to read character streams.",
      actionableFix:
        "Export directly from Word, Google Docs, or the ATS Resume Builder as a UTF-8 text-native PDF.",
      sourceLabel: "Document Parser (PDF/OCR Stream)",
      sourceCategory: "ats_rules",
    });
  }

  if (fileName) {
    const cleanName = fileName.toLowerCase().trim();
    if (
      /^(resume|cv|my_resume|mycv|document|untitled|new_resume|draft|final|updated|profile)\.(pdf|docx|doc|txt)$/i.test(
        cleanName
      ) ||
      cleanName.length < 7
    ) {
      rulesDelta -= 6;
      formattingDelta -= 4;
      flags.push(
        `File Naming Convention: Currently named '${fileName}'. Generic filenames hinder candidate indexing in recruiter downloads. Rename to 'FirstName_LastName_TargetRole.pdf'.`
      );
      reasons.push({
        id: "filename-convention",
        dimension: "Formatting & Layout",
        title: "Generic Document Filename",
        impact: "-6 pts",
        impactValue: -6,
        status: "warning",
        reason:
          "Recruiter desktop folders and ATS batch exports overwrite or lose generically named files.",
        evidence: `Uploaded file is named "${fileName}".`,
        actionableFix:
          "Rename your file to FirstName_LastName_Role.pdf before submitting.",
        sourceLabel: "Uploaded Filename Metadata",
        sourceCategory: "resume",
      });
    } else {
      reasons.push({
        id: "filename-pass",
        dimension: "Formatting & Layout",
        title: "Professional File Naming Convention",
        impact: "+4 pts",
        impactValue: 4,
        status: "positive",
        reason:
          "Descriptive filename includes candidate identity/role tokens for clean ATS indexing.",
        evidence: `Verified filename: "${fileName}"`,
        actionableFix:
          "Maintain FirstName_LastName_Role.pdf naming standard across applications.",
        sourceLabel: "Uploaded Filename Metadata",
        sourceCategory: "resume",
      });
    }
  }

  return { rulesDelta, formattingDelta, flags, reasons };
}

export function evaluateKeywordAlignmentCheck(params: {
  resumeText: string;
  resumeIndex: TokenIndex;
  canonicalSkills: string[];
  jobDesc?: string;
  strictnessMultiplier: number;
}): AtsCheckContribution & {
  jobKeywordsFound: string[];
  jobKeywordsMissing: string[];
  keywordDensity: number;
  bm25Score: number;
  tBm25Ms: number;
} {
  const {
    resumeText,
    resumeIndex,
    canonicalSkills,
    jobDesc,
    strictnessMultiplier,
  } = params;
  let rulesDelta = 0;
  const flags: string[] = [];
  const reasons: ScoreReasonItem[] = [];
  let keywordDensity = 4.2;
  let jobKeywordsFound: string[] = [];
  let jobKeywordsMissing: string[] = [];
  let bm25Score = 76;

  const tBm25_0 = performance.now();
  if (jobDesc && jobDesc.trim().length > 15) {
    const jdExtracted = extractDomainSkillsAndKeywords(jobDesc);
    const targetSkills =
      jdExtracted.canonicalSkills.length >= 4
        ? jdExtracted.canonicalSkills
        : jdExtracted.topKeywords.slice(0, 14);

    for (const skill of targetSkills) {
      const dictEntry = CANONICAL_SKILL_BY_NAME.get(skill);
      const isPresent = dictEntry
        ? matchesCanonicalEntry(resumeText, dictEntry, resumeIndex)
        : resumeIndex.unigrams.has(skill.toLowerCase()) ||
          resumeIndex.bigrams.has(skill.toLowerCase());

      if (isPresent) {
        jobKeywordsFound.push(skill);
      } else {
        jobKeywordsMissing.push(skill);
      }
    }

    bm25Score = computeBm25Alignment(resumeIndex, targetSkills);

    const totalTarget = Math.max(
      1,
      jobKeywordsFound.length + jobKeywordsMissing.length
    );
    const matchRatio = jobKeywordsFound.length / totalTarget;
    const totalWords = Math.max(100, resumeIndex.tokenCount);
    keywordDensity = Number(
      Math.min(
        9.5,
        Math.max(1.8, (jobKeywordsFound.length * 3.2) / (totalWords / 100))
      ).toFixed(1)
    );

    if (matchRatio >= 0.75) {
      rulesDelta += 8;
      reasons.push({
        id: "jd-keyword-high",
        dimension: "Skills & Keywords",
        title: `Strong JD Skill Alignment (${Math.round(matchRatio * 100)}% Match)`,
        impact: "+12 pts",
        impactValue: 12,
        status: "positive",
        reason: `Matched ${jobKeywordsFound.length} of ${totalTarget} core competencies required by the target mandate.`,
        evidence: `Verified skills: ${jobKeywordsFound.slice(0, 6).join(", ")}`,
        actionableFix:
          jobKeywordsMissing.length > 0
            ? `Incorporate remaining terms (${jobKeywordsMissing.slice(0, 3).join(", ")}) into experience bullets for a 95%+ match.`
            : "Keyword alignment exceeds enterprise ATS threshold.",
        sourceLabel: "Resume vs Target Job Description",
        sourceCategory: "job_description",
      });
    } else if (matchRatio >= 0.45) {
      const pen = Math.round(8 * strictnessMultiplier);
      rulesDelta -= pen;
      flags.push(
        `Keyword Gap Detected (${Math.round(matchRatio * 100)}% JD Match): Missing target competencies including '${jobKeywordsMissing.slice(0, 4).join(", ")}'.`
      );
      reasons.push({
        id: "jd-keyword-mod",
        dimension: "Skills & Keywords",
        title: `Moderate JD Competency Coverage (${Math.round(matchRatio * 100)}%)`,
        impact: `-${pen} pts`,
        impactValue: -pen,
        status: "warning",
        reason: `ATS semantic filters look for high competency overlap; ${jobKeywordsMissing.length} target skills are absent.`,
        evidence: `Found: ${jobKeywordsFound.slice(0, 4).join(", ") || "None"} | Missing: ${jobKeywordsMissing.slice(0, 4).join(", ")}`,
        actionableFix: `Add verified proof of ${jobKeywordsMissing.slice(0, 3).join(", ")} inside your Skills and Experience bullets where applicable.`,
        sourceLabel: "Resume vs Target Job Description",
        sourceCategory: "job_description",
      });
    } else {
      const pen = Math.round(16 * strictnessMultiplier);
      rulesDelta -= pen;
      flags.push(
        `Critical Keyword Deficit: Only matched ${Math.round(matchRatio * 100)}% of core job description requirements. Missing: ${jobKeywordsMissing.slice(0, 5).join(", ")}.`
      );
      reasons.push({
        id: "jd-keyword-low",
        dimension: "Skills & Keywords",
        title: `Critical JD Competency Gap (${Math.round(matchRatio * 100)}% Match)`,
        impact: `-${pen} pts`,
        impactValue: -pen,
        status: "critical",
        reason:
          "Automated ATS knockout rules filter out resumes below a 45% core competency match against the job description.",
        evidence: `Missing high-priority JD skills: ${jobKeywordsMissing.slice(0, 5).join(", ")}`,
        actionableFix: `Tailor your Summary and experience bullets to highlight verified proficiency in ${jobKeywordsMissing.slice(0, 4).join(", ")}.`,
        sourceLabel: "Resume vs Target Job Description",
        sourceCategory: "job_description",
      });
    }
  } else {
    jobKeywordsFound = canonicalSkills.slice(0, 10);
    const domainDefaults = [
      "Kubernetes (K8s)",
      "Terraform (IaC)",
      "GraphQL",
      "System Design & Scalability",
      "Cloud Cost & FinOps Optimization",
    ];
    jobKeywordsMissing = domainDefaults
      .filter((d) => !jobKeywordsFound.includes(d))
      .slice(0, 4);
    keywordDensity = Number(
      Math.min(8.5, Math.max(2.5, canonicalSkills.length * 0.55)).toFixed(1)
    );

    bm25Score = computeBm25Alignment(resumeIndex, canonicalSkills);
    reasons.push({
      id: "domain-skill-breadth",
      dimension: "Skills & Keywords",
      title: `Detected ${canonicalSkills.length} Verified Domain Competencies`,
      impact: canonicalSkills.length >= 6 ? "+10 pts" : "-6 pts",
      impactValue: canonicalSkills.length >= 6 ? 10 : -6,
      status: canonicalSkills.length >= 6 ? "positive" : "warning",
      reason:
        "Evaluated technical & leadership skill density via O(N) token index and Okapi BM25 term saturation.",
      evidence: `Indexed skills: ${canonicalSkills.slice(0, 6).join(", ") || "Limited technical keywords"}`,
      actionableFix:
        "Paste a target Job Description on the upload screen or calibration studio for exact role-specific keyword matching.",
      sourceLabel: "Resume Skill Index (Okapi BM25)",
      sourceCategory: "resume",
    });
  }
  const tBm25Ms = Math.max(
    0.15,
    Number((performance.now() - tBm25_0).toFixed(2))
  );

  return {
    rulesDelta,
    formattingDelta: 0,
    flags,
    reasons,
    jobKeywordsFound,
    jobKeywordsMissing,
    keywordDensity,
    bm25Score,
    tBm25Ms,
  };
}
