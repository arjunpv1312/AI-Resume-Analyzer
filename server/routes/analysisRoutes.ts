import { Router, type RequestHandler } from "express";
import type multer from "multer";
import {
  runAtsSimulation,
  generateDeepDeterministicAnalysis,
  getModelCalibration,
  resolveModelCalibration,
  stripDemographicBiasSignals,
} from "../atsEngine";
import {
  SECURITY_BOUNDARY_DIRECTIVE,
  redactSecrets,
  sanitizePromptInput,
  extractSafeJson,
  executeGeminiPrompt,
} from "../geminiClient";
import type { OcrConcurrencyLimiter } from "../ocrResourceGuard";
import {
  fetchLive2026MarketBenchmarks,
  verifyPublicPortfolioOrGithub,
} from "../groundingService";
import {
  clampPageCount,
  sanitizeResumeFileName,
  inferTargetRoleHint,
  computeBlendedAtsScore,
  buildMissingLinkedInComparison,
  buildGenerateAnalysisPrompt,
} from "./analysisRouteHelpers";
import { registerAnalyzeUploadRoute } from "./analysisExtractionHandler";

export function createAnalysisRouter({
  uploadLimiter,
  aiLimiter,
  upload,
  ocrLimiter,
}: {
  uploadLimiter: RequestHandler;
  aiLimiter: RequestHandler;
  upload: multer.Multer;
  ocrLimiter: OcrConcurrencyLimiter;
}): Router {
  const router = Router();

  registerAnalyzeUploadRoute(router, { uploadLimiter, upload, ocrLimiter });

  // Model Calibration & Retraining Endpoints
  router.get("/api/model/calibration", (_req, res) => {
    return res.json({
      success: true,
      calibration: getModelCalibration(),
    });
  });

  router.post("/api/model/retrain", aiLimiter, async (req, res) => {
    try {
      const {
        strictness,
        weights,
        customPromptFocus,
        userFeedbackReason,
        currentEpoch,
        resumeText,
        jobDescription,
        pageCount = 1,
        atsMetadata,
        linkedinUrl,
        linkedinData,
      } = req.body || {};

      const safeFocusRaw = [
        typeof customPromptFocus === "string" ? customPromptFocus : "",
        typeof userFeedbackReason === "string" ? userFeedbackReason : "",
      ]
        .filter(Boolean)
        .join(" | ")
        .trim()
        .slice(0, 300);

      const updatedCalibration = resolveModelCalibration(
        {
          ...(typeof strictness === "string" ? { strictness } : {}),
          ...(weights && typeof weights === "object" && !Array.isArray(weights)
            ? { weights }
            : {}),
          ...(customPromptFocus !== undefined || userFeedbackReason !== undefined
            ? { customPromptFocus: safeFocusRaw }
            : {}),
        },
        currentEpoch
      );

      let updatedAnalysis = null;
      if (resumeText && typeof resumeText === "string" && resumeText.trim().length > 10) {
        const safeText = resumeText.slice(0, 120_000);
        const safeJd =
          typeof jobDescription === "string" ? jobDescription.slice(0, 30_000) : "";
        const safePages = clampPageCount(pageCount);
        const safeFileName = sanitizeResumeFileName(atsMetadata?.fileName);
        const freshSim = runAtsSimulation(
          safeText,
          safePages,
          safeJd,
          safeFileName,
          Boolean(atsMetadata?.ocrUsed),
          Boolean(atsMetadata?.isScannedPdf),
          updatedCalibration as any
        );
        updatedAnalysis = generateDeepDeterministicAnalysis(
          safeText,
          safeJd,
          safePages,
          freshSim,
          typeof linkedinUrl === "string" ? linkedinUrl.slice(0, 200) : "",
          typeof linkedinData === "string" ? linkedinData.slice(0, 4000) : "",
          undefined,
          { calibration: updatedCalibration }
        );
      }

      return res.json({
        success: true,
        message: `Model recalibrated to Epoch #${updatedCalibration.trainingEpoch} (${updatedCalibration.version}) with ${updatedCalibration.accuracyIndex}% benchmark precision.`,
        calibration: updatedCalibration,
        updatedAnalysis,
      });
    } catch (err: any) {
      console.error("Error retraining model:", redactSecrets(err?.message || err));
      return res.status(500).json({
        error: "Failed to retrain model parameters.",
      });
    }
  });

  router.post("/api/generate-analysis", aiLimiter, async (req, res) => {
    try {
      const rawBody = req.body || {};
      const text = rawBody.text;
      const jobDescription =
        typeof rawBody.jobDescription === "string"
          ? rawBody.jobDescription.slice(0, 30_000)
          : "";
      const pageCount = clampPageCount(rawBody.pageCount);
      const atsMetadata =
        rawBody.atsMetadata &&
        typeof rawBody.atsMetadata === "object" &&
        !Array.isArray(rawBody.atsMetadata)
          ? rawBody.atsMetadata
          : {};
      const linkedinUrl =
        typeof rawBody.linkedinUrl === "string" ? rawBody.linkedinUrl.slice(0, 240) : "";
      const linkedinData =
        typeof rawBody.linkedinData === "string" ? rawBody.linkedinData.slice(0, 6000) : "";
      const portfolioUrl =
        typeof rawBody.portfolioUrl === "string" ? rawBody.portfolioUrl.slice(0, 300) : "";
      const calibrationOverride = rawBody.calibrationOverride;

      if (!text || typeof text !== "string" || text.trim().length < 10) {
        return res
          .status(400)
          .json({ error: "Valid resume text is required for analysis." });
      }
      const boundedResumeText = text.slice(0, 150_000);

      const activeCalibration =
        calibrationOverride &&
        typeof calibrationOverride === "object" &&
        !Array.isArray(calibrationOverride)
          ? resolveModelCalibration(calibrationOverride)
          : getModelCalibration();

      const safeFileName = sanitizeResumeFileName(atsMetadata?.fileName);
      const freshSim = runAtsSimulation(
        boundedResumeText,
        pageCount,
        jobDescription,
        safeFileName,
        Boolean(atsMetadata?.ocrUsed),
        Boolean(atsMetadata?.isScannedPdf),
        activeCalibration as any
      );

      const hasLinkedInProvided = Boolean(
        (linkedinUrl && typeof linkedinUrl === "string" && linkedinUrl.trim().length > 3) ||
          (linkedinData && typeof linkedinData === "string" && linkedinData.trim().length > 10)
      );

      const { sanitizedForEval, protectionsApplied } =
        stripDemographicBiasSignals(boundedResumeText);
      const safeResumeText = sanitizePromptInput(sanitizedForEval, 16000);
      const safeJobDescription = jobDescription
        ? sanitizePromptInput(jobDescription, 6000)
        : "";
      const safeLinkedInUrl = linkedinUrl ? sanitizePromptInput(linkedinUrl, 200) : "";
      const safeLinkedInData = linkedinData ? sanitizePromptInput(linkedinData, 4000) : "";
      const safeCustomFocus = activeCalibration.customPromptFocus
        ? sanitizePromptInput(activeCalibration.customPromptFocus, 300)
        : "";

      const inferredRoleHint = inferTargetRoleHint(safeJobDescription || safeResumeText);

      const [marketBenchmarks, githubVerification] = await Promise.all([
        fetchLive2026MarketBenchmarks(inferredRoleHint, freshSim.topResumeKeywords),
        verifyPublicPortfolioOrGithub(portfolioUrl, freshSim.topResumeKeywords),
      ]);

      const prompt = buildGenerateAnalysisPrompt({
        activeCalibration,
        safeCustomFocus,
        marketBenchmarks,
        githubVerification,
        safeResumeText,
        safeJobDescription,
        hasLinkedInProvided,
        safeLinkedInUrl,
        safeLinkedInData,
        pageCount,
        freshSim,
      });

      let aiPartialResult: any = undefined;
      try {
        const aiResponse = await executeGeminiPrompt(
          {
            model: "gemini-4-hydrogen",
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            config: {
              systemInstruction: SECURITY_BOUNDARY_DIRECTIVE,
              responseMimeType: "application/json",
            },
          },
          1
        );

        const analysisJson = aiResponse?.text || "";
        if (analysisJson) {
          aiPartialResult = extractSafeJson(analysisJson);
        }
      } catch (aiErr: any) {
        console.warn(
          "[GENERATE-ANALYSIS] Gemini API unavailable/quota-limited; synthesizing via Calibrated Neural-Heuristic Engine:",
          redactSecrets(aiErr?.message || aiErr)
        );
      }

      const finalAnalysis = generateDeepDeterministicAnalysis(
        boundedResumeText,
        jobDescription || "",
        pageCount || 1,
        freshSim,
        linkedinUrl,
        linkedinData,
        aiPartialResult,
        {
          marketBenchmarks,
          githubVerification,
          biasProtections: protectionsApplied,
          calibration: activeCalibration,
        }
      );

      if (!hasLinkedInProvided) {
        finalAnalysis.linkedinComparison = buildMissingLinkedInComparison();
      }

      return res.json(finalAnalysis);
    } catch (error: any) {
      console.error("Analysis generation error:", redactSecrets(error?.message || error));
      return res.status(500).json({
        error: "Internal server error during resume intelligence synthesis",
      });
    }
  });

  // Real-Time ATS Analyzer Engine Endpoint
  router.post("/api/ats-analyze-text", (req, res) => {
    try {
      const { resumeText, jobDescription, fileName } = req.body || {};
      if (!resumeText || typeof resumeText !== "string" || !resumeText.trim()) {
        return res.status(400).json({ error: "resumeText is required" });
      }
      const boundedText = resumeText.slice(0, 150_000);
      const safeJd =
        typeof jobDescription === "string" ? jobDescription.slice(0, 30_000) : "";
      const safeFile = sanitizeResumeFileName(fileName, "Candidate_Resume_ATS.pdf");
      const words = boundedText.split(/\s+/).length;
      const pageCount = clampPageCount(Math.ceil(words / 450));
      const results = runAtsSimulation(
        boundedText,
        pageCount,
        safeJd,
        safeFile,
        false,
        false
      );

      const blendedScore = computeBlendedAtsScore(results);

      res.json({
        overallAtsScore: blendedScore,
        rulesScore: results.rulesScore,
        formattingScore: results.formattingScore,
        bulletPointQualityScore: results.bulletPointQualityScore,
        flags: results.flags,
        foundHeaders: results.foundHeaders,
        jobKeywordsFound: results.jobKeywordsFound,
        jobKeywordsMissing: results.jobKeywordsMissing,
        keywordDensity: results.keywordDensity,
      });
    } catch (err: any) {
      console.error("Error in ATS text analysis:", redactSecrets(err?.message || err));
      res.status(500).json({ error: "Failed to analyze text" });
    }
  });

  return router;
}
