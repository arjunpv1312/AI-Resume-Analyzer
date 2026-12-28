/**
 * Calibrated Neural-Heuristic ATS & Year-5026 Career Intelligence Engine (v5.0)
 *
 * Provides:
 * 1. O(N) Single-Pass Inverted Token Indexing + Okapi BM25 skill & keyword scoring
 * 2. Deep 12-point ATS structural, formatting, and XYZ bullet-point impact simulation
 * 3. Evidence-backed Score Reasons (`scoreReasons`) explaining exact point contributions (+pts / -pts)
 * 4. Real-time Model Retraining & Hyperparameter Calibration (`ModelCalibrationConfig`)
 * 5. Year-5026 Skill Half-Life Decay, Automation Resilience Simulator, Dijkstra Career DAG, and SHA-256 Attestation
 */
import { buildTokenIndex } from "./futureEngine";
import {
  CANONICAL_SKILLS_DICTIONARY,
  STRONG_ACTION_VERBS,
  WEAK_PASSIVE_PHRASES,
  extractDomainSkillsAndKeywords,
  stripDemographicBiasSignals,
} from "./atsTaxonomy";
import {
  type ModelCalibrationConfig,
  type StudioModelCalibration,
  getModelCalibration,
  resolveModelCalibration,
} from "./atsCalibration";
import {
  type ScoreReasonItem,
  type AtsSimulationResult,
  buildCalibratedAnalysisResult,
  generateDeepDeterministicAnalysis,
} from "./atsDiagnostics";
import {
  resolveStrictnessMultiplier,
  clampSimulationPageCount,
  mapScoreReasonsForSchema,
  buildSimulationTrace,
} from "./atsBulletAnalyzer";
import {
  evaluateKeywordAlignmentCheck,
  evaluateOcrAndFilenameChecks,
} from "./atsRuleChecks";
import {
  evaluateContactAndSectionChecks,
  evaluateImpactAndLanguageChecks,
  evaluateTimelineCheck,
} from "./atsStructureAndImpactChecks";

export {
  type ModelCalibrationConfig,
  type StudioModelCalibration,
  type ScoreReasonItem,
  type AtsSimulationResult,
  CANONICAL_SKILLS_DICTIONARY,
  STRONG_ACTION_VERBS,
  WEAK_PASSIVE_PHRASES,
  extractDomainSkillsAndKeywords,
  stripDemographicBiasSignals,
  getModelCalibration,
  resolveModelCalibration,
  buildCalibratedAnalysisResult,
  generateDeepDeterministicAnalysis,
};

export function runAtsSimulation(
  resumeText: string,
  pages: number = 1,
  jobDesc?: string,
  fileName?: string,
  isScannedPdf: boolean = false,
  ocrUsed: boolean = false,
  calibration?: ModelCalibrationConfig
): AtsSimulationResult {
  const safeResumeText = typeof resumeText === "string" ? resumeText : "";
  let rulesScore = 88; // Calibrated base starting point
  let formattingScore = 92;
  const flags: string[] = [];
  const scoreReasons: ScoreReasonItem[] = [];

  const applyCheck = (check: {
    rulesDelta: number;
    formattingDelta: number;
    flags: string[];
    reasons: ScoreReasonItem[];
  }) => {
    rulesScore += check.rulesDelta;
    formattingScore += check.formattingDelta;
    flags.push(...check.flags);
    scoreReasons.push(...check.reasons);
  };

  const strictnessMultiplier = resolveStrictnessMultiplier(calibration);

  // 0 & 1. Scanned / OCR & File Naming Convention Checks
  applyCheck(
    evaluateOcrAndFilenameChecks({
      isScannedPdf,
      ocrUsed,
      fileName,
      strictnessMultiplier,
    })
  );

  // 2. O(N) Inverted Token Indexing & Okapi BM25 Skill Matching against Job Description
  const tIndex0 = performance.now();
  const resumeIndex = buildTokenIndex(safeResumeText);
  const resumeExtracted = extractDomainSkillsAndKeywords(safeResumeText, resumeIndex);
  const topResumeKeywords = resumeExtracted.topKeywords;
  const tIndexMs = Math.max(0.2, Number((performance.now() - tIndex0).toFixed(2)));

  const keywordCheck = evaluateKeywordAlignmentCheck({
    resumeText: safeResumeText,
    resumeIndex,
    canonicalSkills: resumeExtracted.canonicalSkills,
    jobDesc,
    strictnessMultiplier,
  });
  applyCheck(keywordCheck);
  const {
    jobKeywordsFound,
    jobKeywordsMissing,
    keywordDensity,
    bm25Score,
    tBm25Ms,
  } = keywordCheck;

  // 3 & 4. Contact Header & Section Architecture Checks
  const structureCheck = evaluateContactAndSectionChecks(safeResumeText);
  applyCheck(structureCheck);
  const { hasEmail, hasPhone, hasLinkedIn, foundHeaders } = structureCheck;

  // 5, 6 & 7. Bullet Impact, Passive Phrasing, Buzzwords & Redundant Terms Checks
  const impactCheck = evaluateImpactAndLanguageChecks({
    resumeText: safeResumeText,
    strictnessMultiplier,
  });
  applyCheck(impactCheck);
  const {
    extractedMetrics,
    strongVerbsFound,
    weakPhrasesFound,
    quantifiedBulletsCount,
    totalBulletsCount,
    verbRatio,
    bulletPointQualityScore,
    bulletAnalyses,
  } = impactCheck.bulletMetrics;

  // 8. Career Timeline & Chronological Progression Check
  applyCheck(evaluateTimelineCheck(safeResumeText));

  // Map scoreReasons so both server and frontend ScoreReasonItem schemas are 100% populated
  const mappedScoreReasons = mapScoreReasonsForSchema(scoreReasons);

  const finalRulesScore = Math.max(25, Math.min(98, Math.round(rulesScore)));
  const finalFormattingScore = Math.max(30, Math.min(98, Math.round(formattingScore)));
  const totalJdKws = jobKeywordsFound.length + jobKeywordsMissing.length;
  const keywordAlignmentScore =
    totalJdKws > 0
      ? Math.min(98, Math.max(38, Math.round(42 + (jobKeywordsFound.length / totalJdKws) * 54)))
      : Math.min(96, Math.max(58, 64 + topResumeKeywords.length * 2));
  const actionVerbStrengthScore = Math.min(
    98,
    Math.max(
      40,
      Math.round(
        verbRatio * 85 +
          (strongVerbsFound.length >= 4 ? 12 : 0) -
          weakPhrasesFound.length * 8
      )
    )
  );
  const careerTrajectoryScore = Math.min(
    96,
    Math.max(52, Math.round(bulletPointQualityScore * 0.6 + keywordAlignmentScore * 0.4))
  );

  const engineTrace = buildSimulationTrace({
    tokenCount: resumeIndex.tokenCount,
    tIndexMs,
    canonicalSkillCount: resumeExtracted.canonicalSkills.length,
    topKeywordCount: topResumeKeywords.length,
    bm25VectorCount: jobKeywordsFound.length + jobKeywordsMissing.length || topResumeKeywords.length,
    tBm25Ms,
    bm25Score,
    foundCount: jobKeywordsFound.length,
    missingCount: jobKeywordsMissing.length,
  });

  return {
    rulesScore: finalRulesScore,
    formattingScore: finalFormattingScore,
    flags,
    foundHeaders,
    hasEmail,
    hasPhone,
    hasLinkedIn,
    hasLinkedInHeader: hasLinkedIn,
    pageCount: clampSimulationPageCount(pages),
    topResumeKeywords,
    jobKeywordsFound,
    jobKeywordsMissing,
    keywordDensity,
    bulletPointQualityScore,
    quantifiedBulletsCount,
    totalBulletsCount,
    strongVerbsFound,
    foundVerbs: strongVerbsFound,
    weakPhrasesFound,
    extractedMetrics,
    scoreReasons: mappedScoreReasons as any,
    bm25Score,
    engineTrace,
    categoryScores: {
      impactQuantification: bulletPointQualityScore,
      keywordAlignment: keywordAlignmentScore,
      atsFormatting: Math.round((finalRulesScore + finalFormattingScore) / 2),
      actionVerbStrength: actionVerbStrengthScore,
      careerTrajectory: careerTrajectoryScore,
    },
    bulletAnalyses,
    ocrUsed,
    isScannedPdf,
  };
}
