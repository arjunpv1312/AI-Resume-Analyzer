import crypto from "node:crypto";
import express from "express";
import dotenv from "dotenv";

dotenv.config();

import { createServer as createViteServer } from "vite";
import path from "path";
import multer from "multer";
import helmet from "helmet";
import { createTokenBucketMiddleware } from "./server/tokenBucket";
import {
  redactSecrets,
  getAvailableGeminiApiKeys,
} from "./server/geminiClient";
import {
  buildHelmetConfig,
  createApiOriginGuardMiddleware,
  normalizeApiErrorEnvelope,
  sanitizeRequestLogPath,
} from "./server/securityMiddleware";
import { resolveUploadKind } from "./server/uploadValidator";
import { OcrConcurrencyLimiter } from "./server/ocrResourceGuard";
import { createLinkedinRouter } from "./server/routes/linkedinRoutes";
import { createAnalysisRouter } from "./server/routes/analysisRoutes";
import { createCoachRouter } from "./server/routes/coachRoutes";

// Guard against prototype pollution keys, query-operator injection ($gt/$where), and deep nesting DoS
function hasDangerousObjectStructure(value: unknown, depth = 0): boolean {
  if (depth > 15) return true;
  if (value === null || typeof value !== "object") return false;
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) {
      if (hasDangerousObjectStructure(value[i], depth + 1)) return true;
    }
    return false;
  }
  const record = value as Record<string, unknown>;
  for (const key of Object.getOwnPropertyNames(record)) {
    if (
      key === "__proto__" ||
      key === "constructor" ||
      key === "prototype" ||
      key.startsWith("$")
    ) {
      return true;
    }
    if (hasDangerousObjectStructure(record[key], depth + 1)) return true;
  }
  return false;
}

async function startServer() {
  try {
    const app = express();
    app.set("trust proxy", 1);

    const PORT = 3000;

    // Token Bucket rate limiters across /api endpoints
    const limiter = createTokenBucketMiddleware({
      name: "api-global",
      capacity: 150,
      refillPerSecond: 150 / 900,
      message: "Too many requests, please try again later.",
    });

    const uploadLimiter = createTokenBucketMiddleware({
      name: "api-upload",
      capacity: 45,
      refillPerSecond: 45 / 900,
      message: "Too many file upload requests, please try again shortly.",
    });

    const aiLimiter = createTokenBucketMiddleware({
      name: "api-ai",
      capacity: 60,
      refillPerSecond: 60 / 900,
      message: "AI analysis quota limit reached for this window. Please wait a few minutes.",
    });

    const linkedinLimiter = createTokenBucketMiddleware({
      name: "api-linkedin-auth",
      capacity: 30,
      refillPerSecond: 30 / 900,
      message: "Too many profile verification attempts. Please wait a moment before retrying.",
    });

    // Global Security Headers
    const isProduction = process.env.NODE_ENV === "production";
    app.use(helmet(buildHelmetConfig(isProduction)));
    app.use((_req, res, next) => {
      res.setHeader(
        "Permissions-Policy",
        "camera=(), microphone=(), geolocation=(), payment=(), usb=()"
      );
      next();
    });

    // Correlation ID & Anonymized API Request Logger (must run BEFORE parsers/guards so 400/403/413/429 responses get X-Request-Id)
    app.use((req: any, res, next) => {
      const timestamp = new Date().toISOString();
      const incomingId =
        typeof req.headers["x-request-id"] === "string"
          ? req.headers["x-request-id"].trim()
          : "";
      const requestId = /^[a-zA-Z0-9._-]{8,64}$/.test(incomingId)
        ? incomingId
        : crypto.randomUUID();
      req.requestId = requestId;
      res.setHeader("X-Request-Id", requestId);

      const safePath = sanitizeRequestLogPath(req.originalUrl || req.url);
      if (safePath.startsWith("/api")) {
        console.log(`[REQUEST] ${timestamp} [${requestId}] - ${req.method} ${safePath}`);
      }
      res.set("X-Server-Timestamp", timestamp);
      next();
    });

    // Intercept all JSON responses to enforce secret redaction + consistent { error, code, requestId } error envelopes
    app.use((req: any, res, next) => {
      const originalJson = res.json.bind(res);
      res.json = (body: any) => {
        const redacted = redactSecrets(body);
        const statusCode = res.statusCode || 200;
        const normalized =
          statusCode >= 400
            ? normalizeApiErrorEnvelope(redacted, statusCode, req.requestId)
            : redacted;
        return originalJson(normalized);
      };
      next();
    });

    // Body Parsers
    app.use(express.json({ limit: "2mb" }));
    app.use(express.urlencoded({ extended: true, limit: "2mb" }));

    // Origin Guard, Global Token Bucket & Prototype Pollution / Query Operator Filter
    const apiOriginGuard = createApiOriginGuardMiddleware(process.env.APP_URL);
    app.use("/api/", (req, res, next) => {
      return apiOriginGuard(req, res, () => {
        return limiter(req, res, () => {
          if (
            req.method !== "GET" &&
            req.method !== "HEAD" &&
            req.is("application/json") &&
            req.body !== undefined &&
            (req.body === null || typeof req.body !== "object" || Array.isArray(req.body))
          ) {
            return res.status(400).json({
              error: "Request body must be a JSON object.",
              code: "INVALID_JSON_OBJECT",
            });
          }
          if (
            hasDangerousObjectStructure(req.body) ||
            hasDangerousObjectStructure(req.query)
          ) {
            return res.status(400).json({
              error: "Invalid payload structure detected.",
              code: "INVALID_PAYLOAD_STRUCTURE",
            });
          }
          return next();
        });
      });
    });

    const ocrLimiter = new OcrConcurrencyLimiter();

    // Multer setup with strict allowlist and size caps
    const upload = multer({
      storage: multer.memoryStorage(),
      limits: { fileSize: 15 * 1024 * 1024, files: 1, fields: 12 },
      fileFilter: (_req, file, cb) => {
        if (resolveUploadKind(file.mimetype, file.originalname)) {
          cb(null, true);
        } else {
          cb(new Error("Unsupported or mismatched file format. Please upload PDF, DOCX, TXT, MD, or standard image formats."));
        }
      },
    });

    // Health Check Route (non-sensitive availability status only)
    app.get("/api/health", (_req, res) => {
      const keys = getAvailableGeminiApiKeys();
      res.json({
        status: "ok",
        geminiConfigured: keys.length > 0,
        timestamp: new Date().toISOString(),
      });
    });

    // Modular Domain Routers
    app.use(createLinkedinRouter({ linkedinLimiter }));
    app.use(createAnalysisRouter({ uploadLimiter, aiLimiter, upload, ocrLimiter }));
    app.use(createCoachRouter({ aiLimiter }));

    // Global Error Handler (never expose raw error messages/stacks to client)
    app.use((err: any, req: any, res: any, _next: any) => {
      const reqTag = typeof req?.requestId === "string" ? `[${req.requestId}] ` : "";
      if (err?.type === "entity.too.large" || err?.status === 413) {
        return res.status(413).json({
          error: "Request payload exceeds the maximum allowed size (2MB).",
          code: "PAYLOAD_TOO_LARGE",
        });
      }
      if (err?.type === "entity.parse.failed" || err?.status === 400) {
        return res.status(400).json({
          error: "Malformed request payload.",
          code: "MALFORMED_JSON",
        });
      }
      console.error(`${reqTag}Unhandled internal error:`, redactSecrets(err?.message || err));
      return res.status(500).json({
        error: "An unexpected internal error occurred.",
        code: "INTERNAL_ERROR",
      });
    });

    // Return JSON 404 for unknown /api/* paths instead of falling through to SPA HTML
    app.all("/api/*", (_req, res) => {
      return res.status(404).json({
        error: "API endpoint not found.",
        code: "ENDPOINT_NOT_FOUND",
      });
    });

    // Vite middleware for development
    let viteServer: Awaited<ReturnType<typeof createViteServer>> | null = null;
    if (process.env.NODE_ENV !== "production") {
      viteServer = await createViteServer({
        server: { middlewareMode: true },
        appType: "spa",
      });
      app.use(viteServer.middlewares);
    } else {
      const distPath = path.join(process.cwd(), "dist");
      app.use(express.static(distPath));
      app.get("*", (_req, res) => {
        res.sendFile(path.join(distPath, "index.html"));
      });
    }

    const httpServer = app.listen(PORT, "0.0.0.0", () => {
      console.log(`[OK] Server listening on http://0.0.0.0:${PORT}`);
    });

    let isShuttingDown = false;
    const shutdown = (signal: NodeJS.Signals) => {
      if (isShuttingDown) return;
      isShuttingDown = true;
      console.log(`[SHUTDOWN] Received ${signal}. Closing HTTP server gracefully...`);
      const forceExitTimer = setTimeout(() => {
        console.warn("[SHUTDOWN] Forced exit after graceful timeout.");
        process.exit(1);
      }, 8000);
      forceExitTimer.unref();

      httpServer.close(async () => {
        try {
          if (viteServer) {
            await viteServer.close();
          }
        } catch (viteErr: any) {
          console.warn("[SHUTDOWN] Vite close warning:", redactSecrets(viteErr?.message || viteErr));
        } finally {
          clearTimeout(forceExitTimer);
          process.exit(0);
        }
      });
    };

    process.once("SIGTERM", () => shutdown("SIGTERM"));
    process.once("SIGINT", () => shutdown("SIGINT"));
  } catch (initErr: any) {
    console.error("[CRITICAL] Server initialization failed:", redactSecrets(initErr?.message || initErr));
  }
}

startServer();
