import crypto from "node:crypto";
import type { RequestHandler, Router } from "express";
import multer from "multer";
import mammoth from "mammoth";
import { createWorker } from "tesseract.js";
// @ts-ignore
import pdf from "pdf-parse/lib/pdf-parse.js";
import {
  runAtsSimulation,
  getModelCalibration,
} from "../atsEngine";
import { redactSecrets } from "../geminiClient";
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
import { buildAtsMetadataPayload } from "./analysisRouteHelpers";

export function registerAnalyzeUploadRoute(
  router: Router,
  {
    uploadLimiter,
    upload,
    ocrLimiter,
  }: {
    uploadLimiter: RequestHandler;
    upload: multer.Multer;
    ocrLimiter: OcrConcurrencyLimiter;
  }
): void {
  router.post(
    "/api/analyze",
    uploadLimiter,
    (req, res, next) => {
      upload.single("resume")(req, res, (err) => {
        if (err instanceof multer.MulterError) {
          console.error(`[MulterError] ${err.code}: ${redactSecrets(err.message)}`);
          return res.status(400).json({
            error: `File upload error: ${err.message}`,
            code: `UPLOAD_${err.code}`,
          });
        } else if (err) {
          console.warn("[UploadValidation]", redactSecrets(err?.message || err));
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
          return res
            .status(400)
            .json({ error: "No file uploaded", code: "MISSING_FILE" });
        }

        const validation = validateUploadedFileBuffer(
          file.buffer,
          file.mimetype,
          file.originalname
        );
        if (!validation.valid || !validation.kind) {
          console.warn(
            `[${requestId}] Upload validation failed (${validation.reason || "invalid"}) for ${validation.safeFileName} (${file.mimetype})`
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
          `[${requestId}] Extracting ${uploadKind.toUpperCase()} text from: ${safeFileName} (${file.mimetype})`
        );

        let text = "";
        let pageCount = 0;
        let ocrUsed = false;
        let isScannedPdf = false;

        try {
          if (uploadKind === "image") {
            checkImageResourceLimits(file.buffer);
            console.log(
              `[${requestId}] Image file detected (${file.mimetype}). Queuing bounded Tesseract OCR engine...`
            );
            const ocrResult = await ocrLimiter.runOcrWorker(
              () => createWorker("eng"),
              (worker) => worker.recognize(file.buffer)
            );
            text = ocrResult?.data?.text || "";
            pageCount = 1;
            ocrUsed = true;
            isScannedPdf = true;
            console.log(
              `[${requestId}] Image OCR complete. Extracted ${text.length} characters.`
            );
          } else if (uploadKind === "pdf") {
            console.log(`[${requestId}] Parsing PDF (max ${MAX_PDF_PAGES} pages)...`);
            const pdfParser =
              typeof pdf === "function" ? pdf : pdf.default || pdf;
            const data = await withTimeout<any>(
              pdfParser(Uint8Array.from(file.buffer), { max: MAX_PDF_PAGES + 1 }),
              MAX_DOC_PARSE_TIMEOUT_MS,
              () =>
                new DocumentParseTimeoutError(
                  "PDF parsing exceeded the allowed time limit."
                )
            );
            pageCount = data.numpages || 1;
            if (pageCount > MAX_PDF_PAGES) {
              throw new DocumentResourceLimitError(
                `PDF exceeds maximum allowed resume length of ${MAX_PDF_PAGES} pages (uploaded document has ${pageCount} pages).`
              );
            }
            text = data.text || "";

            if (!text || text.trim().length < 60) {
              console.log(
                `[${requestId}] PDF contains sparse text (${text.trim().length} chars). Scanned PDF detected! Running bounded Tesseract OCR fallback...`
              );
              try {
                const ocrResult = await ocrLimiter.runOcrWorker(
                  () => createWorker("eng"),
                  (worker) => worker.recognize(file.buffer)
                );
                if (
                  ocrResult?.data?.text &&
                  ocrResult.data.text.trim().length > text.trim().length
                ) {
                  text = ocrResult.data.text;
                  ocrUsed = true;
                  isScannedPdf = true;
                  console.log(
                    `[${requestId}] Tesseract OCR fallback extracted ${text.length} characters from scanned PDF.`
                  );
                }
              } catch (ocrErr: any) {
                console.warn(
                  `[${requestId}] Tesseract OCR fallback skipped/failed:`,
                  redactSecrets(ocrErr?.message || ocrErr)
                );
              }
            }
          } else if (uploadKind === "docx") {
            checkDocxResourceLimits(file.buffer);
            console.log(`[${requestId}] Parsing DOCX...`);
            const data = await withTimeout(
              mammoth.extractRawText({ buffer: file.buffer }),
              MAX_DOC_PARSE_TIMEOUT_MS,
              () =>
                new DocumentParseTimeoutError(
                  "DOCX parsing exceeded the allowed time limit."
                )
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
            console.warn(
              `[${requestId}] Document resource guard triggered: ${redactSecrets(err.message)}`
            );
            return res.status(400).json({
              error: err.message,
              code: "RESOURCE_LIMIT_EXCEEDED",
            });
          }
          if (err instanceof OcrBusyError) {
            console.warn(`[${requestId}] OCR limiter busy: ${redactSecrets(err.message)}`);
            res.set("Retry-After", String(err.retryAfterSec));
            return res.status(503).json({
              error: err.message,
              code: "OCR_BUSY",
            });
          }
          if (
            err instanceof OcrTimeoutError ||
            err instanceof DocumentParseTimeoutError
          ) {
            console.warn(`[${requestId}] Extraction timeout: ${redactSecrets(err.message)}`);
            return res.status(504).json({
              error: err.message,
              code: "EXTRACTION_TIMEOUT",
            });
          }
          console.error(
            `[${requestId}] Text extraction error:`,
            redactSecrets(err?.message || err)
          );
          return res.status(500).json({
            error:
              "Failed to extract text from file. Please verify the file is not corrupted or password-protected.",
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
          `[${requestId}] Extraction complete. Length: ${text.length} chars (OCR used: ${ocrUsed})`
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
          isScannedPdf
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
    }
  );
}
