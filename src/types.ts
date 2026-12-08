export interface ScoreReasonItem {
  id: string;
  category:
    | "ATS Structure & Parsing"
    | "Impact & XYZ Quantification"
    | "Technical & Domain Keywords"
    | "Executive & Action Language"
    | "Career Trajectory & Scope";
  factor: string;
  impactDelta: number; // e.g. +14 or -12
  scoreEarned: number;
  maxScore: number;
  status: "strong" | "moderate" | "critical";
  evidenceFromResume: string;
  detailedReason: string;
  howToFix: string;
  sourceLabel?: string;
  sourceUrl?: string;
  sourceCategory?:
    | "resume"
    | "job_description"
    | "market_search"
    | "github"
    | "portfolio"
    | "linkedin"
    | "ats_rules";
}

export interface GroundingSourceItem {
  id: string;
  title: string;
  url?: string;
  category:
    | "market_search"
    | "github"
    | "portfolio"
    | "job_description"
    | "resume"
    | "linkedin";
  snippet?: string;
  verifiedAt?: string;
}

export interface FairnessAuditInfo {
  biasProtectionsApplied: string[];
  groundingStatus: "live_search" | "deterministic_baseline";
  optionalSourcesExcludedWithoutPenalty: string[];
  modelDisclosure: string;
}

export interface GithubVerificationData {
  provided: boolean;
  url?: string;
  profileType?: "github" | "portfolio";
  handle?: string;
  verified: boolean;
  status: "verified" | "unreachable" | "missing_excluded" | "invalid_url";
  publicReposCount?: number;
  followersCount?: number;
  topLanguages?: string[];
  recentRepoNames?: string[];
  portfolioHighlights?: string[];
  matchedResumeSkills?: string[];
  summary: string;
}

export interface ModelCalibrationConfig {
  version: string;
  strictness: "standard" | "faang_strict" | "executive_leadership" | "technical_deep";
  weights: {
    impactQuantification: number; // %
    keywordAlignment: number; // %
    atsFormatting: number; // %
    actionVerbStrength: number; // %
    careerTrajectory: number; // %
  };
  customPromptFocus?: string;
  lastTrainedAt: string;
  trainingEpoch: number;
  benchmarkDatasetSize: number;
  accuracyIndex: number;
}

export interface DetailedSuggestionItem {
  title: string;
  category: string;
  impact: string;
  reason: string;
  beforeExample?: string;
  afterExample?: string;
  actionSteps: string[];
}

export interface BulletAnalysisItem {
  original: string;
  hasActionVerb: boolean;
  hasMetric: boolean;
  hasWeakPhrase: boolean;
  score: number;
  issueReason: string;
  suggestedRewrite: string;
}

export interface SkillHalfLifeNode {
  skill: string;
  category: string;
  tier: "Perennial Invariant" | "Architectural Core" | "Ephemeral Syntax";
  halfLifeYears: number;
  projectedObsolescenceYear: number | null;
  obsolescenceWindow: string;
  futureProofReplacement: string;
  retention2030: number;
  retention2050: number;
  retention5026: number;
  automationExposure: number; // 0-100 (lower is safer)
  invariantAnchor: string;
}

export interface MonteCarloTimepoint {
  label: string;
  horizonYear: number;
  yearsOut: number;
  p10Score: number;
  p50Score: number;
  p90Score: number;
}

export interface MonteCarloRoleForecast {
  roleTitle: string;
  targetHorizon: string;
  probabilityPct: number;
  medianYearsToReach: number;
  keyCatalyst: string;
}

export interface CareerMonteCarloData {
  trialsCount: number;
  annualSkillGrowthPct: number;
  volatilityPct: number;
  sharpeResilienceRatio: number;
  timepoints: MonteCarloTimepoint[];
  roleAdvancements: MonteCarloRoleForecast[];
  upsideNote: string;
}

export interface ResilienceHorizonReport {
  horizonYear: 2026 | 2050 | 5026;
  label: string;
  immunityScore: number;
  automationRiskPct: number;
  vulnerableBulletsCount: number;
  irreducibleBulletsCount: number;
  narrative: string;
  obsolescenceMitigations: {
    originalTask: string;
    riskLevel: "High" | "Moderate" | "Low";
    irreducibleUpgrade: string;
  }[];
}

export interface CareerDagStep {
  stepOrder: number;
  nodeId: string;
  roleTitle: string;
  horizon: string;
  requiredSkill: string;
  transitionCost: number;
  resilienceGain: number;
  cumulativeResilience: number;
  rationale: string;
}

export interface CryptographicAttestation {
  algorithm: "SHA-256";
  attestationDigest: string;
  resumeFingerprint: string;
  linkedinStatus: "verified" | "missing_excluded";
  calibrationEpoch: number;
  engineVersion: string;
  issuedAt: string;
  checksPassed: string[];
}

export interface EngineTraceEntry {
  id: string;
  stage: string;
  algorithm: string;
  complexity: string;
  durationMs: number;
  status: "passed" | "warn" | "info";
  detail: string;
  timestamp: string;
}

export interface FutureIntelligenceData {
  algorithmicProfile: string;
  skillHalfLives: SkillHalfLifeNode[];
  resilienceHorizons: ResilienceHorizonReport[];
  optimalCareerPath: {
    algorithm: string;
    totalTransitionCost: number;
    targetArchetype: string;
    projected5026Resilience: number;
    steps: CareerDagStep[];
  };
  monteCarloProjection?: CareerMonteCarloData;
  attestation: CryptographicAttestation;
  engineTrace: EngineTraceEntry[];
}

export interface SkillYoYGrowthItem {
  skill: string;
  yoyGrowthPct: number;
  trendDirection: "surging" | "growing" | "stable" | "declining";
  demandSignal: string;
  sourceName?: string;
  inResume: boolean;
}

export interface SkillYoYGrowthData {
  targetRole: string;
  skillSource: "job_description" | "role_baseline";
  summary: string;
  averageYoYGrowthPct: number;
  topGrowingSkill: string;
  items: SkillYoYGrowthItem[];
  groundingSources: { title: string; url: string }[];
  searchQueries: string[];
  groundedAt: string;
}

export interface AnalysisResult {
  overallScore: number;
  atsCompatibility: number;
  skillsMatch: number;
  formattingHealthScore?: number;
  careerTrajectoryFitScore?: number;
  foundSkills: string[];
  missingSkills?: string[];
  softSkills?: string[];
  powerVerbs?: string[];
  scoreReasons?: ScoreReasonItem[];
  categoryScores?: {
    impactQuantification: number;
    keywordAlignment: number;
    atsFormatting: number;
    actionVerbStrength: number;
    careerTrajectory: number;
  };
  modelCalibration?: ModelCalibrationConfig;
  detailedSuggestions?: DetailedSuggestionItem[];
  bulletPointAnalysis?: BulletAnalysisItem[];
  improvementPlan?: {
    missingSkillsToHighlight: string[];
    resumeHeadlineUpdates: string[];
    recommendedCertifications: string[];
    projectsToHighlight: string[];
    formattingFixes: string[];
  };
  careerPath: {
    topRole: string;
    confidence: number;
    alternatives: { role: string; match: number; reasoning?: string }[];
  };
  careerTimeline?: {
    role: string;
    company: string;
    duration: string;
    highlights: string[];
  }[];
  linkedinComparison?: {
    hasLinkedIn: boolean;
    resumeHeadline: string;
    linkedinHeadline: string;
    matchAnalysis: string;
    missingFromResume: string[];
    missingFromLinkedIn: string[];
  };
  atsAnalysis: {
    formattingScore: number;
    keywordDensity: number;
    bulletPointQualityScore?: number;
    recommendations: string[];
    topResumeKeywords?: string[];
    jobKeywordsFound?: string[];
    jobKeywordsMissing?: string[];
    jobKeywordDensity?: number;
    keywordOptimizations?: { keyword: string; suggestedPhrases: string[] }[];
  };
  skillGapReport: { skill: string; importance: string; reason?: string }[];
  executiveSummary?: string;
  careerTrajectories?: {
    title: string;
    timeline: string;
    requiredSkills: string[];
    requiredCertifications: string[];
  }[];
  sectionsFound: string[];
  sectionsDetailed?: { sectionName: string; summary: string }[];
  summary: string;
  suggestions: string[];
  interviewQuestions?: string[];
  resumeRewriteDraft?: string;
  coverLetterDraft?: string;
  globalBenchmarking?: string;
  recruiterSummary?: string;
  targetRole?: string;
  groundingSources?: GroundingSourceItem[];
  fairnessAudit?: FairnessAuditInfo;
  githubVerification?: GithubVerificationData;
  futureIntelligence?: FutureIntelligenceData;
  skillYoYGrowth?: SkillYoYGrowthData;
  atsMetadata?: {
    ocrUsed?: boolean;
    isScannedPdf?: boolean;
    rulesScore?: number;
    formattingScore?: number;
    parsedLength?: number;
    rawText?: string;
    [key: string]: any;
  };
}

export type AtsChatPersona = "scanner" | "recruiter" | "rewriter";
export type AtsChatModelMode = "auto" | "fast" | "standard" | "deep";

export interface AtsMissingPoint {
  id: string;
  title: string;
  whyItMatters: string;
  severity: "critical" | "recommended" | "polish";
}

export interface AtsResumePatch {
  id: string;
  label: string;
  targetSection: "title" | "summary" | "experience" | "skills";
  expIndex?: number;
  bulletIndex?: number;
  beforeText: string;
  afterText: string;
  skillsToAdd?: string[];
  estimatedPointsGain: number;
  applied?: boolean;
  confidence?: "high" | "medium";
  category?: "formatting" | "keyword" | "bullet" | "summary";
}

export interface AtsChatMessage {
  id: string;
  role: "user" | "model";
  text: string;
  timestamp: string;
  persona?: AtsChatPersona;
  modelUsed?: string;
  shortMissingPoints?: AtsMissingPoint[];
  patches?: AtsResumePatch[];
  followUpPrompts?: string[];
  isError?: boolean;
}

