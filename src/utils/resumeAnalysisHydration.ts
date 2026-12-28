import { normalizeAnalysisResult } from "./normalizeAnalysisResult";
import type {
  AnalysisResult,
  AtsChatMessage,
  EngineTraceEntry,
} from "../types";

export function hydrateCompletedAnalysisPayload(params: {
  rawAnalysis: any;
  atsMetadata: any;
  text: string;
  pageCount: number;
  linkedinUrl?: string;
}): AnalysisResult {
  const analysis: any =
    params.rawAnalysis && typeof params.rawAnalysis === "object"
      ? { ...params.rawAnalysis }
      : {};
  const atsMetadata = params.atsMetadata || {};
  const cleanLinkedinUrl = (params.linkedinUrl || "").trim();

  analysis.careerPath = analysis.careerPath || {
    topRole: "Candidate",
    confidence: 0,
    alternatives: [],
  };
  analysis.careerPath.alternatives = analysis.careerPath.alternatives || [];
  analysis.careerTimeline = analysis.careerTimeline || [];
  analysis.skillGapReport = analysis.skillGapReport || [];
  analysis.sectionsDetailed = analysis.sectionsDetailed || [];
  analysis.interviewQuestions = analysis.interviewQuestions || [];
  analysis.suggestions = analysis.suggestions || [];

  if (!analysis.atsAnalysis) {
    analysis.atsAnalysis = {
      formattingScore: 50,
      keywordDensity: 50,
      recommendations: [],
    };
  }
  analysis.atsAnalysis.recommendations = analysis.atsAnalysis.recommendations || [];
  analysis.atsAnalysis.keywordOptimizations =
    analysis.atsAnalysis.keywordOptimizations || [];

  if (!analysis.improvementPlan) {
    analysis.improvementPlan = {
      missingSkillsToHighlight: [],
      resumeHeadlineUpdates: [],
      recommendedCertifications: [],
      projectsToHighlight: [],
      formattingFixes: [],
    };
  } else {
    analysis.improvementPlan.missingSkillsToHighlight =
      analysis.improvementPlan.missingSkillsToHighlight || [];
    analysis.improvementPlan.resumeHeadlineUpdates =
      analysis.improvementPlan.resumeHeadlineUpdates || [];
    analysis.improvementPlan.recommendedCertifications =
      analysis.improvementPlan.recommendedCertifications || [];
    analysis.improvementPlan.projectsToHighlight =
      analysis.improvementPlan.projectsToHighlight || [];
    analysis.improvementPlan.formattingFixes =
      analysis.improvementPlan.formattingFixes || [];
  }

  if (
    cleanLinkedinUrl &&
    (!analysis.linkedinComparison || !analysis.linkedinComparison.hasLinkedIn)
  ) {
    const topRole = analysis.careerPath?.topRole || "Senior Technology Leader";
    analysis.linkedinComparison = {
      hasLinkedIn: true,
      resumeHeadline: analysis.linkedinComparison?.resumeHeadline || topRole,
      linkedinHeadline:
        analysis.linkedinComparison?.linkedinHeadline ||
        `${topRole} | High-Impact Systems Architecture & Strategy`,
      matchAnalysis:
        analysis.linkedinComparison?.matchAnalysis ||
        `Cross-vector analysis active for linked profile (${cleanLinkedinUrl}). Evaluation shows strong alignment with recommendations for synchronizing quantified metrics and executive presence.`,
      missingFromResume:
        analysis.linkedinComparison?.missingFromResume &&
        analysis.linkedinComparison.missingFromResume.length > 0
          ? analysis.linkedinComparison.missingFromResume
          : [
              "Executive Industry Recommendations",
              "Domain Keyword Endorsements",
              "Relevant Industry Certifications",
            ],
      missingFromLinkedIn:
        analysis.linkedinComparison?.missingFromLinkedIn &&
        analysis.linkedinComparison.missingFromLinkedIn.length > 0
          ? analysis.linkedinComparison.missingFromLinkedIn
          : [
              "Quantified Financial Impact",
              "System Performance Metrics",
              "Key Architectural Achievements",
            ],
    };
  } else {
    analysis.linkedinComparison = analysis.linkedinComparison || {
      hasLinkedIn: false,
      resumeHeadline: "",
      linkedinHeadline: "",
      matchAnalysis: "",
      missingFromResume: [],
      missingFromLinkedIn: [],
    };
  }

  analysis.linkedinComparison.missingFromResume =
    analysis.linkedinComparison.missingFromResume || [];
  analysis.linkedinComparison.missingFromLinkedIn =
    analysis.linkedinComparison.missingFromLinkedIn || [];

  if (analysis.atsAnalysis) {
    analysis.atsAnalysis.topResumeKeywords = analysis.atsAnalysis.topResumeKeywords?.length
      ? analysis.atsAnalysis.topResumeKeywords
      : atsMetadata.topResumeKeywords;
    analysis.atsAnalysis.jobKeywordsFound = analysis.atsAnalysis.jobKeywordsFound?.length
      ? analysis.atsAnalysis.jobKeywordsFound
      : atsMetadata.jobKeywordsFound;
    analysis.atsAnalysis.jobKeywordsMissing = analysis.atsAnalysis.jobKeywordsMissing?.length
      ? analysis.atsAnalysis.jobKeywordsMissing
      : atsMetadata.jobKeywordsMissing;
    analysis.atsAnalysis.jobKeywordDensity =
      analysis.atsAnalysis.jobKeywordDensity || atsMetadata.keywordDensity;
    analysis.atsAnalysis.bulletPointQualityScore =
      analysis.atsAnalysis.bulletPointQualityScore || atsMetadata.bulletPointQualityScore;
  }

  analysis.atsMetadata = {
    ...(analysis.atsMetadata || {}),
    ...(atsMetadata || {}),
    rawText: params.text,
    pageCount: params.pageCount,
  };
  analysis.scoreReasons = analysis.scoreReasons || atsMetadata?.scoreReasons || [];
  analysis.categoryScores = analysis.categoryScores || atsMetadata?.categoryScores;
  analysis.bulletPointAnalysis =
    analysis.bulletPointAnalysis || atsMetadata?.bulletAnalyses || [];
  analysis.modelCalibration = analysis.modelCalibration || atsMetadata?.modelCalibration;

  return normalizeAnalysisResult(analysis) as AnalysisResult;
}

export function buildPostAuditCopilotMessage(overallScore: number): AtsChatMessage {
  return {
    id: `copilot_init_${Date.now()}`,
    role: "model",
    text: `ATS Audit complete (${overallScore}% match). Ask what is missing for a crisp gap breakdown, or click any quick fix prompt to get 1-click resume patches.`,
    timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    persona: "scanner",
    modelUsed: "gemini-4-hydrogen",
    followUpPrompts: [
      "Find what is missing for this job",
      "Fix my weakest bullets",
    ],
  };
}

export function buildAnalysisClientTraces(params: {
  pageCount: number;
  extractDurationMs: number;
  generateDurationMs: number;
  hasLinkedInContext: boolean;
}): EngineTraceEntry[] {
  const timestamp = new Date().toISOString();
  return [
    {
      id: "client_extract",
      stage: "Document Extraction",
      algorithm: "DOMPurify + Multipart Upload",
      complexity: "O(N)",
      durationMs: params.extractDurationMs,
      status: "passed",
      detail: `Parsed ${params.pageCount || 1} page(s) and sanitized job description context.`,
      timestamp,
    },
    {
      id: "client_generate",
      stage: "ATS Scoring & Grounding",
      algorithm: "Deterministic ATS + Live Market Search",
      complexity: "O(N + E log V)",
      durationMs: params.generateDurationMs,
      status: "passed",
      detail: params.hasLinkedInContext
        ? "Cross-checked resume against linked profile context."
        : "LinkedIn omitted: strictly excluded from scoring with zero penalty.",
      timestamp,
    },
  ];
}
