import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import {
  type GeminiKeyRecord,
  type GroundingSource,
  type GeminiThinkingPreset,
  type ClassifiedGeminiError,
  SECURITY_BOUNDARY_DIRECTIVE,
  GROUNDING_BOUNDARY_SYSTEM_INSTRUCTION,
  URL_CONTEXT_BOUNDARY_SYSTEM_INSTRUCTION,
  redactSecrets,
  sanitizePromptInput,
  extractSafeJson,
  getAvailableGeminiApiKeys,
  isAuthOrKeyError,
  isQuotaOrRateLimitError,
  isTemporaryUpstreamError,
  isTimeoutUpstreamError,
  normalizeGeminiModel,
  buildModelFallbackChain,
  stripUnsupportedSamplingParams,
  classifyGeminiError,
  extractGroundingSources,
  extractGroundingQueries,
} from "./geminiHelpers";

export {
  type GeminiKeyRecord,
  type GroundingSource,
  type GeminiThinkingPreset,
  type ClassifiedGeminiError,
  SECURITY_BOUNDARY_DIRECTIVE,
  GROUNDING_BOUNDARY_SYSTEM_INSTRUCTION,
  URL_CONTEXT_BOUNDARY_SYSTEM_INSTRUCTION,
  redactSecrets,
  sanitizePromptInput,
  extractSafeJson,
  getAvailableGeminiApiKeys,
  isAuthOrKeyError,
  isQuotaOrRateLimitError,
  isTemporaryUpstreamError,
  isTimeoutUpstreamError,
  normalizeGeminiModel,
  buildModelFallbackChain,
  stripUnsupportedSamplingParams,
  classifyGeminiError,
  extractGroundingSources,
  extractGroundingQueries,
};

export const DEFAULT_GEMINI_TIMEOUT_MS = 28_000;
export const DEFAULT_GEMINI_TOTAL_BUDGET_MS = 55_000;

function toPositiveTimeoutMs(value: unknown, fallback: number): number {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) && n > 0 ? Math.max(1, Math.floor(n)) : fallback;
}

export function createGeminiClient(
  apiKey: string,
  timeoutMs: number = DEFAULT_GEMINI_TIMEOUT_MS
): GoogleGenAI {
  const safeTimeoutMs = toPositiveTimeoutMs(timeoutMs, DEFAULT_GEMINI_TIMEOUT_MS);
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      timeout: safeTimeoutMs,
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

export async function runWithAttemptTimeout<T>(
  timeoutMs: number,
  fn: (signal: AbortSignal) => Promise<T>
): Promise<T> {
  const effectiveTimeoutMs = toPositiveTimeoutMs(timeoutMs, DEFAULT_GEMINI_TIMEOUT_MS);
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;

  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      const timeoutErr = Object.assign(
        new Error(`AI upstream request timed out after ${effectiveTimeoutMs}ms`),
        {
          statusCode: 504,
          code: "UPSTREAM_TIMEOUT",
          isTimeoutError: true,
        }
      ) as ClassifiedGeminiError;
      controller.abort(timeoutErr);
      reject(timeoutErr);
    }, effectiveTimeoutMs);
  });

  const workPromise = Promise.resolve().then(() => fn(controller.signal));
  // Prevent delayed post-timeout rejections from crashing the process as unhandled rejections.
  workPromise.catch(() => {});

  try {
    return await Promise.race([workPromise, timeoutPromise]);
  } finally {
    if (timer !== undefined) {
      clearTimeout(timer);
    }
  }
}

export interface ExecuteGeminiWithFailoverOptions {
  requestedModel?: string;
  maxRetriesPerKey?: number;
  fallbackModels?: string[];
  retryBaseDelayMs?: number;
  attemptTimeoutMs?: number;
  totalBudgetMs?: number;
  logLabel?: string;
}

export async function executeGeminiWithFailover<T>(
  options: ExecuteGeminiWithFailoverOptions,
  run: (ctx: {
    ai: GoogleGenAI;
    keyRecord: GeminiKeyRecord;
    model: string;
    signal: AbortSignal;
  }) => Promise<T>
): Promise<{ result: T; keyRecord: GeminiKeyRecord; model: string }> {
  const keys = getAvailableGeminiApiKeys();
  if (keys.length === 0) {
    const err = Object.assign(
      new Error(
        "AI analysis service is temporarily unavailable. Please try again shortly."
      ),
      {
        isAuthError: true,
        code: "SERVICE_UNAVAILABLE",
        statusCode: 503,
      }
    ) as ClassifiedGeminiError;
    throw err;
  }

  const maxRetriesPerKey = options.maxRetriesPerKey ?? 1;
  const retryBaseDelayMs = options.retryBaseDelayMs ?? 1000;
  const attemptTimeoutMs = toPositiveTimeoutMs(
    options.attemptTimeoutMs,
    DEFAULT_GEMINI_TIMEOUT_MS
  );
  const totalBudgetMs = Math.max(
    attemptTimeoutMs,
    toPositiveTimeoutMs(options.totalBudgetMs, DEFAULT_GEMINI_TOTAL_BUDGET_MS)
  );
  const minBudgetThresholdMs = Math.min(500, attemptTimeoutMs);
  const startedAt = Date.now();

  const modelFallbackChain =
    options.fallbackModels !== undefined
      ? buildModelFallbackChain(options.requestedModel, options.fallbackModels)
      : buildModelFallbackChain(options.requestedModel);

  let lastError: any = null;
  let budgetExhausted = false;
  const attemptedSources: string[] = [];

  for (let keyIdx = 0; keyIdx < keys.length && !budgetExhausted; keyIdx++) {
    const keyRecord = keys[keyIdx];
    attemptedSources.push(keyRecord.source);
    const ai = createGeminiClient(keyRecord.key, attemptTimeoutMs);

    for (const modelToUse of modelFallbackChain) {
      let retries = maxRetriesPerKey;
      let waitTime = retryBaseDelayMs;

      while (retries >= 0) {
        const remainingBudgetMs = totalBudgetMs - (Date.now() - startedAt);
        if (remainingBudgetMs < minBudgetThresholdMs) {
          budgetExhausted = true;
          if (!lastError) {
            lastError = Object.assign(
              new Error(`AI failover budget exceeded after ${totalBudgetMs}ms`),
              {
                statusCode: 504,
                code: "UPSTREAM_TIMEOUT",
                isTimeoutError: true,
              }
            );
          }
          break;
        }

        const currentAttemptTimeoutMs = Math.min(attemptTimeoutMs, remainingBudgetMs);

        try {
          const result = await runWithAttemptTimeout(currentAttemptTimeoutMs, (signal) =>
            run({ ai, keyRecord, model: modelToUse, signal })
          );
          return { result, keyRecord, model: modelToUse };
        } catch (err: any) {
          lastError = err;
          const safeErrMsg = String(redactSecrets(err?.message || ""));
          const isAuthIssue = isAuthOrKeyError(err);
          const isTimeout = isTimeoutUpstreamError(err);
          const isTemporary = isTemporaryUpstreamError(err);

          if (isAuthIssue) {
            if (keyIdx < keys.length - 1) {
              console.warn(
                `[GEMINI FAILOVER] Key ${keyRecord.source} auth error (${safeErrMsg.substring(0, 100)}). Failing over to next key...`
              );
            }
            break;
          }

          // Fail fast on timeouts rather than sleeping and retrying the same stalled model/key.
          if (isTimeout) {
            console.warn(
              `[GEMINI TIMEOUT] ${keyRecord.source} (${modelToUse}) timed out after ${currentAttemptTimeoutMs}ms; skipping retry.`
            );
            break;
          }

          if (retries > 0 && isTemporary) {
            const postErrorRemainingMs = totalBudgetMs - (Date.now() - startedAt);
            const boundedSleepMs = Math.min(
              waitTime,
              Math.max(0, postErrorRemainingMs - minBudgetThresholdMs)
            );
            if (boundedSleepMs <= 0) {
              budgetExhausted = true;
              break;
            }
            retries--;
            console.warn(
              `[GEMINI RETRY] Temporary limit on ${keyRecord.source} (${modelToUse}), retrying in ${boundedSleepMs}ms...`
            );
            await new Promise((resolve) => setTimeout(resolve, boundedSleepMs));
            waitTime *= 2;
            continue;
          }

          break;
        }
      }

      if (budgetExhausted || isAuthOrKeyError(lastError)) {
        break;
      }
    }
  }

  console.error(
    `[${options.logLabel || "GEMINI ERROR"}] All configured API keys (${attemptedSources.join(", ")}) failed to complete request. Last error:`,
    redactSecrets(lastError?.message || lastError)
  );

  throw classifyGeminiError(lastError, attemptedSources);
}

export async function executeGeminiPrompt(
  promptConfig: {
    model?: string;
    contents: any;
    config?: any;
  },
  maxRetriesOrOptions:
    | number
    | {
        maxRetriesPerKey?: number;
        fallbackModels?: string[];
        attemptTimeoutMs?: number;
        totalBudgetMs?: number;
        logLabel?: string;
      } = 1
): Promise<any> {
  const opts =
    typeof maxRetriesOrOptions === "number"
      ? { maxRetriesPerKey: maxRetriesOrOptions }
      : maxRetriesOrOptions;

  const { result, keyRecord, model } = await executeGeminiWithFailover(
    {
      requestedModel: promptConfig.model,
      maxRetriesPerKey: opts.maxRetriesPerKey ?? 1,
      fallbackModels: opts.fallbackModels,
      attemptTimeoutMs: opts.attemptTimeoutMs,
      totalBudgetMs: opts.totalBudgetMs,
      logLabel: opts.logLabel,
    },
    async ({ ai, model: modelToUse, signal }) => {
      const cleanConfig = stripUnsupportedSamplingParams(
        modelToUse,
        promptConfig.config
      );
      return ai.models.generateContent({
        model: modelToUse,
        contents: promptConfig.contents,
        config: {
          ...(cleanConfig || {}),
          abortSignal: signal,
        },
      });
    }
  );

  console.log(
    `[GEMINI API] Generation succeeded using ${keyRecord.source} with model ${model}`
  );
  return result;
}

const THINKING_LEVEL_MAP: Record<GeminiThinkingPreset, ThinkingLevel> = {
  LOW: ThinkingLevel.LOW,
  MEDIUM: ThinkingLevel.MEDIUM,
  HIGH: ThinkingLevel.HIGH,
  XHIGH: ThinkingLevel.XHIGH,
};

export async function executeGeminiChatTurn(options: {
  model?: string;
  history: Array<{ role: "user" | "model"; parts: Array<{ text: string }> }>;
  systemInstruction: string;
  responseSchema: any;
  message: string;
  thinkingPreset?: GeminiThinkingPreset;
  attemptTimeoutMs?: number;
  totalBudgetMs?: number;
}): Promise<{
  parsed: any;
  rawText: string;
  modelUsed: string;
  keySource: string;
}> {
  const { result, keyRecord, model } = await executeGeminiWithFailover(
    {
      requestedModel: options.model,
      maxRetriesPerKey: 0,
      attemptTimeoutMs: options.attemptTimeoutMs,
      totalBudgetMs: options.totalBudgetMs,
      logLabel: "ATS-CHAT",
    },
    async ({ ai, model: modelName, signal }) => {
      const chatConfig: Record<string, any> = {
        systemInstruction: options.systemInstruction,
        responseMimeType: "application/json",
        responseSchema: options.responseSchema,
        abortSignal: signal,
      };
      if (
        modelName === "gemini-4-hydrogen" ||
        modelName === "gemini-3.1-flash-lite"
      ) {
        const chosenThinking =
          modelName === "gemini-3.1-flash-lite"
            ? ThinkingLevel.LOW
            : THINKING_LEVEL_MAP[options.thinkingPreset || "MEDIUM"] ||
              ThinkingLevel.MEDIUM;
        chatConfig.thinkingConfig = { thinkingLevel: chosenThinking };
      }

      const chat = ai.chats.create({
        model: modelName,
        history: options.history,
        config: chatConfig,
      });

      const chatResponse = await chat.sendMessage({
        message: options.message,
        config: { abortSignal: signal },
      });
      const rawText = (chatResponse?.text || "{}").trim();
      const parsed = extractSafeJson<any>(rawText);
      return { parsed, rawText };
    }
  );

  return {
    parsed: result.parsed,
    rawText: result.rawText,
    modelUsed: model,
    keySource: keyRecord.source,
  };
}
