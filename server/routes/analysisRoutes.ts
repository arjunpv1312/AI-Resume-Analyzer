import crypto from "node:crypto";
import { Router, type RequestHandler } from "express";
import multer from "multer";
import mammoth from "mammoth";
import { createWorker } from "tesseract.js";
// @ts-ignore
import pdf from "pdf-parse/lib/pdf-parse.js";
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
import { validateUploadedFileBuffer } from "../uploadValidator";
import {
  MAX_PDF_PAGES,
  MAX_DOC_PARSE_TIMEOUT_MS,
  OcrConcurrencyLimiter,
  OcrBusyError,
  OcrTimeoutError,
  DocumentResourceLimitError,
  DocumentParseTimeoutError,
  checkImageResourceLimits,
  checkDocxResourceLimits,
  clampExtractedText,
  withTimeout,
} from "../ocrResourceGuard";
import {
  fetchLive2026MarketBenchmarks,
  verifyPublicPortfolioOrGithub,
} from "../groundingService";
import {
  clampPageCount,
  sanitizeResumeFileName,
  inferTargetRoleHint,
  computeBlendedAtsScore,
  buildAtsMetadataPayload,
  buildMissingLinkedInComparison,
  buildGenerateAnalysisPrompt,
} from "./analysisRouteHelpers";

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

  router.post(
    "/api/analyze",
    uploadLimiter,
    (req, res, next) => {
      upload.single("resume")(req, res, (err) => {
        if (err instanceof multer.MulterError) {
          console.error(`[MulterError] ${err.code}: ${err.message}`);
          return res.status(400).json({
            error: `File upload error: ${err.message}`,
            code: `UPLOAD_${err.code}`,
          });
        } else if (err) {
          console.warn(`[UploadValidation]`, err?.message || err);
          return res.status(400).json({
            error: err?.message || "Invalid file upload.",
            code: "INVALID_UPLOAD",
          });
        }
        next();
      });
    },
    async (req: any, res) => {
      res.set("X-Handled-By", "API-Analyze");
      const requestId =
        typeof req.requestId === "string" && req.requestId
          ? req.requestId
          : crypto.randomUUID();
      try {
        const file = req.file;
        if (!file) {
          console.warn(`[${requestId}] No file uploaded`);
          return res.status(400).json({ error: "No file uploaded", code: "MISSING_FILE" });
        }

        const validation = validateUploadedFileBuffer(
          file.buffer,
          file.mimetype,
          file.originalname,
        );
        if (!validation.valid || !validation.kind) {
          console.warn(
            `[${requestId}] Upload validation failed (${validation.reason || "invalid"}) for ${validation.safeFileName} (${file.mimetype})`,
          );
          return res.status(400).json({
            error:
              "Uploaded file signature does not match an accepted PDF, DOCX, TXT, MD, or image document.",
            code: "INVALID_FILE_SIGNATURE",
          });
        }

        const safeFileName = validation.safeFileName;
        const uploadKind = validation.kind;

        console.log(
          `[${requestId}] Extracting ${uploadKind.toUpperCase()} text from: ${safeFileName} (${file.mimetype})`,
        );

        let text = "";
        let pageCount = 0;
        let ocrUsed = false;
        let isScannedPdf = false;

        try {
          if (uploadKind === "image") {
            checkImageResourceLimits(file.buffer);
            console.log(
              `[${requestId}] Image file detected (${file.mimetype}). Queuing bounded Tesseract OCR engine...`,
            );
            const ocrResult = await ocrLimiter.runOcrWorker(
              () => createWorker("eng"),
              (worker) => worker.recognize(file.buffer),
            );
            text = ocrResult?.data?.text || "";
            pageCount = 1;
            ocrUsed = true;
            isScannedPdf = true;
            console.log(
              `[${requestId}] Image OCR complete. Extracted ${text.length} characters.`,
            );
          } else if (uploadKind === "pdf") {
            console.log(`[${requestId}] Parsing PDF (max ${MAX_PDF_PAGES} pages)...`);
            const pdfParser =
              typeof pdf === "function" ? pdf : pdf.default || pdf;
            const data = await withTimeout<any>(
              pdfParser(Uint8Array.from(file.buffer), { max: MAX_PDF_PAGES + 1 }),
              MAX_DOC_PARSE_TIMEOUT_MS,
              () => new DocumentParseTimeoutError("PDF parsing exceeded the allowed time limit."),
            );
            pageCount = data.numpages || 1;
            if (pageCount > MAX_PDF_PAGES) {
              throw new DocumentResourceLimitError(
                `PDF exceeds maximum allowed resume length of ${MAX_PDF_PAGES} pages (uploaded document has ${pageCount} pages).`,
              );
            }
            text = data.text || "";

            // Check if PDF contains no selectable text (scanned PDF)
            if (!text || text.trim().length < 60) {
              console.log(
                `[${requestId}] PDF contains sparse text (${text.trim().length} chars). Scanned PDF detected! Running bounded Tesseract OCR fallback...`,
              );
              try {
                const ocrResult = await ocrLimiter.runOcrWorker(
                  () => createWorker("eng"),
                  (worker) => worker.recognize(file.buffer),
                );
                if (
                  ocrResult?.data?.text &&
                  ocrResult.data.text.trim().length > text.trim().length
                ) {
                  text = ocrResult.data.text;
                  ocrUsed = true;
                  isScannedPdf = true;
                  console.log(
                    `[${requestId}] Tesseract OCR fallback extracted ${text.length} characters from scanned PDF.`,
                  );
                }
              } catch (ocrErr: any) {
                console.warn(
                  `[${requestId}] Tesseract OCR fallback skipped/failed:`,
                  redactSecrets(ocrErr?.message || ocrErr),
                );
              }
            }
          } else if (uploadKind === "docx") {
            checkDocxResourceLimits(file.buffer);
            console.log(`[${requestId}] Parsing DOCX...`);
            const data = await withTimeout(
              mammoth.extractRawText({ buffer: file.buffer }),
              MAX_DOC_PARSE_TIMEOUT_MS,
              () => new DocumentParseTimeoutError("DOCX parsing exceeded the allowed time limit."),
            );
            text = data.value;
            pageCount = Math.ceil(text.split(/\s+/).length / 500);
          } else {
            console.log(`[${requestId}] Parsing TEXT/MD...`);
            text = file.buffer.toString("utf-8");
            pageCount = Math.ceil(text.split(/\s+/).length / 500);
          }

          text = clampExtractedText(text);
        } catch (err: any) {
          if (err instanceof DocumentResourceLimitError) {
            console.warn(`[${requestId}] Document resource guard triggered: ${err.message}`);
            return res.status(400).json({
              error: err.message,
              code: "RESOURCE_LIMIT_EXCEEDED",
            });
          }
          if (err instanceof OcrBusyError) {
            console.warn(`[${requestId}] OCR limiter busy: ${err.message}`);
            res.set("Retry-After", String(err.retryAfterSec));
            return res.status(503).json({
              error: err.message,
              code: "OCR_BUSY",
            });
          }
          if (err instanceof OcrTimeoutError || err instanceof DocumentParseTimeoutError) {
            console.warn(`[${requestId}] Extraction timeout: ${err.message}`);
            return res.status(504).json({
              error: err.message,
              code: "EXTRACTION_TIMEOUT",
            });
          }
          console.error(`[${requestId}] Text extraction error:`, redactSecrets(err?.message || err));
          return res.status(500).json({
            error: "Failed to extract text from file. Please verify the file is not corrupted or password-protected.",
            code: "EXTRACTION_FAILED",
          });
        }

        if (!text || text.trim().length < 10) {
          console.warn(`[${requestId}] Extracted text too short or empty`);
          return res
            .status(400)
            .json({ error: "Extracted text is too short or empty" });
        }

        console.log(
          `[${requestId}] Extraction complete. Length: ${text.length} chars (OCR used: ${ocrUsed})`,
        );

        const boundedJobDescription =
          typeof req.body?.jobDescription === "string"
            ? req.body.jobDescription.slice(0, 30_000)
            : "";

        const atsRulesResults = runAtsSimulation(
          text,
          pageCount,
          boundedJobDescription,
          safeFileName,
          ocrUsed,
          isScannedPdf,
        );

        res.json({
          text,
          pageCount: atsRulesResults.pageCount,
          atsMetadata: buildAtsMetadataPayload(
            atsRulesResults,
            safeFileName,
            getModelCalibration()
          ),
        });
      } catch (error: any) {
        console.error("Processing error:", redactSecrets(error?.message || error));
        res
          .status(500)
          .json({ error: "Internal server error during extraction" });
      }
    },
  );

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
          ...(weights && typeof weights === "object" && !Array.isArray(weights) ? { weights } : {}),
          ...(customPromptFocus !== undefined || userFeedbackReason !== undefined
            ? { customPromptFocus: safeFocusRaw }
            : {}),
        },
        currentEpoch
      );

      let updatedAnalysis = null;
      if (resumeText && typeof resumeText === "string" && resumeText.trim().length > 10) {
        const safeText = resumeText.slice(0, 120_000);
        const safeJd = typeof jobDescription === "string" ? jobDescription.slice(0, 30_000) : "";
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
      const jobDescription = typeof rawBody.jobDescription === "string" ? rawBody.jobDescription.slice(0, 30_000) : "";
      const pageCount = clampPageCount(rawBody.pageCount);
      const atsMetadata =
        rawBody.atsMetadata && typeof rawBody.atsMetadata === "object" && !Array.isArray(rawBody.atsMetadata)
          ? rawBody.atsMetadata
          : {};
      const linkedinUrl = typeof rawBody.linkedinUrl === "string" ? rawBody.linkedinUrl.slice(0, 240) : "";
      const linkedinData = typeof rawBody.linkedinData === "string" ? rawBody.linkedinData.slice(0, 6000) : "";
      const portfolioUrl = typeof rawBody.portfolioUrl === "string" ? rawBody.portfolioUrl.slice(0, 300) : "";
      const calibrationOverride = rawBody.calibrationOverride;

      if (!text || typeof text !== "string" || text.trim().length < 10) {
        return res.status(400).json({ error: "Valid resume text is required for analysis." });
      }
      const boundedResumeText = text.slice(0, 150_000);

      const activeCalibration =
        calibrationOverride && typeof calibrationOverride === "object" && !Array.isArray(calibrationOverride)
          ? resolveModelCalibration(calibrationOverride)
          : getModelCalibration();

      // Always run the calibrated Neural-Heuristic ATS & Deep Reasoning simulation first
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

      // Strip demographic/age/prestige bias cues prior to LLM evaluation (strictly bounded)
      const { sanitizedForEval, protectionsApplied } = stripDemographicBiasSignals(boundedResumeText);
      const safeResumeText = sanitizePromptInput(sanitizedForEval, 16000);
      const safeJobDescription = jobDescription
        ? sanitizePromptInput(jobDescription, 6000)
        : "";
      const safeLinkedInUrl = linkedinUrl ? sanitizePromptInput(linkedinUrl, 200) : "";
      const safeLinkedInData = linkedinData ? sanitizePromptInput(linkedinData, 4000) : "";
      const safeCustomFocus = activeCalibration.customPromptFocus
        ? sanitizePromptInput(activeCalibration.customPromptFocus, 300)
        : "";

      // Infer target role hint for live 2026 web search grounding
      const inferredRoleHint = inferTargetRoleHint(safeJobDescription || safeResumeText);

      // Gather real-world multi-source grounding in parallel (live 2026 search + optional GitHub/portfolio)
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

      // Merge & enrich AI output with calibrated deterministic deep reasoning, itemized score ledger, and real-source citations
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
      const safeJd = typeof jobDescription === "string" ? jobDescription.slice(0, 30_000) : "";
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

      // Blended ATS Score calculation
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
