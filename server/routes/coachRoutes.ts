import { Router, type RequestHandler } from "express";
import {
  GROUNDING_BOUNDARY_SYSTEM_INSTRUCTION,
  redactSecrets,
  sanitizePromptInput,
  extractSafeJson,
  getAvailableGeminiApiKeys,
  extractGroundingSources,
  extractGroundingQueries,
  executeGeminiPrompt,
  executeGeminiChatTurn,
} from "../geminiClient";
import {
  clampAiScore,
  toBoundedPlainText,
  toBoundedStringList,
  normalizeAtsResumePayload,
  normalizeRecommendationExpansion,
  normalizeBulletImprovement,
  normalizeResumeCoachResponse,
  normalizeAtsChatAiResponse,
  buildDeterministicAtsChatFallback,
  collectCoreSkillsForYoY,
  normalizeYoYGrowthItems,
} from "../coachNormalizers";
import {
  ATS_CHAT_RESPONSE_SCHEMA,
  buildAtsChatSystemInstruction,
  buildYoYGrowthPrompt,
  selectAtsChatModelAndThinking,
  type AtsChatModelMode,
  type AtsChatPersona,
} from "./coachPrompts";
import { registerCoachEditorRoutes } from "./coachEditorRoutes";

export {
  clampAiScore,
  toBoundedPlainText,
  toBoundedStringList,
  normalizeAtsResumePayload,
  normalizeRecommendationExpansion,
  normalizeBulletImprovement,
  normalizeResumeCoachResponse,
  normalizeAtsChatAiResponse,
  normalizeYoYGrowthItems,
  selectAtsChatModelAndThinking,
};
export type { NormalizedResumePayload } from "../coachNormalizers";

export function createCoachRouter({
  aiLimiter,
}: {
  aiLimiter: RequestHandler;
}): Router {
  const router = Router();

  registerCoachEditorRoutes(router, aiLimiter);

  // Multi-Turn Gemini ATS Gap-Finder & Resume Builder Copilot Endpoint
  router.post("/api/ats-chat", aiLimiter, async (req, res) => {
    try {
      const {
        message,
        chatHistory = [],
        persona: rawPersona = "scanner",
        modelMode: rawModelMode = "auto",
        resumeText = "",
        jobDescription = "",
        analysisResult = null,
        currentResumeData = null,
      } = req.body || {};

      if (typeof message !== "string" || !message.trim()) {
        return res.status(400).json({ error: "message is required" });
      }

      const persona: AtsChatPersona =
        rawPersona === "recruiter" || rawPersona === "rewriter" ? rawPersona : "scanner";
      const modelMode: AtsChatModelMode =
        rawModelMode === "fast" || rawModelMode === "standard" || rawModelMode === "deep"
          ? rawModelMode
          : "auto";
      const boundedMessage = message.slice(0, 4000);
      const boundedResumeText = typeof resumeText === "string" ? resumeText.slice(0, 12_000) : "";
      const boundedJd = typeof jobDescription === "string" ? jobDescription.slice(0, 6000) : "";
      const boundedCurrentResume =
        currentResumeData && typeof currentResumeData === "object" && !Array.isArray(currentResumeData)
          ? normalizeAtsResumePayload(currentResumeData)
          : null;

      const rawMissing = analysisResult?.atsAnalysis?.jobKeywordsMissing;
      const missingKeywords: string[] = Array.isArray(rawMissing)
        ? rawMissing.filter((k: unknown): k is string => typeof k === "string").slice(0, 30)
        : [];
      const rawFound = analysisResult?.atsAnalysis?.jobKeywordsFound || analysisResult?.foundSkills;
      const foundKeywords: string[] = Array.isArray(rawFound)
        ? rawFound.filter((k: unknown): k is string => typeof k === "string").slice(0, 30)
        : [];
      const rawScore = Number(analysisResult?.overallScore ?? boundedCurrentResume?.estimatedAtsScore ?? 75);
      const overallScore = Number.isFinite(rawScore) ? Math.min(100, Math.max(0, Math.round(rawScore))) : 75;
      const targetRole = sanitizePromptInput(
        analysisResult?.careerPath?.topRole ||
          analysisResult?.targetRole ||
          boundedCurrentResume?.title ||
          "Target Role",
        120
      );

      const { selectedModel, thinkingPreset } = selectAtsChatModelAndThinking({
        boundedMessage,
        modelMode,
        persona,
      });

      const systemInstruction = buildAtsChatSystemInstruction({
        persona,
        safeChatRole: sanitizePromptInput(targetRole, 150),
        overallScore,
        missingKeywordsCount: missingKeywords.length,
        safeMissingJson: sanitizePromptInput(JSON.stringify(missingKeywords.slice(0, 15)), 500),
        safeFoundJson: sanitizePromptInput(JSON.stringify(foundKeywords.slice(0, 15)), 500),
        formattingScore: analysisResult?.atsAnalysis?.formattingScore ?? 85,
        safeChatJd: boundedJd ? sanitizePromptInput(boundedJd, 1400) : "Not provided",
        safeChatResume: boundedCurrentResume
          ? sanitizePromptInput(JSON.stringify(boundedCurrentResume, null, 2), 5000)
          : `Raw Text Only: ${sanitizePromptInput(boundedResumeText, 2500)}`,
      });

      if (getAvailableGeminiApiKeys().length > 0) {
        const formattedHistory: Array<{ role: "user" | "model"; parts: Array<{ text: string }> }> = (
          Array.isArray(chatHistory) ? chatHistory : []
        )
          .filter((h: any) => h && typeof h.text === "string" && h.text.trim())
          .slice(-12)
          .map((h: any) => ({
            role: h.role === "user" ? ("user" as const) : ("model" as const),
            parts: [{ text: sanitizePromptInput(h.text, 2000) }],
          }));

        try {
          const safeUserMessage = `<untrusted_user_message>${sanitizePromptInput(message, 2500)}</untrusted_user_message>`;
          const { parsed, modelUsed, keySource } = await executeGeminiChatTurn({
            model: selectedModel,
            history: formattedHistory,
            systemInstruction,
            responseSchema: ATS_CHAT_RESPONSE_SCHEMA,
            message: safeUserMessage,
            thinkingPreset,
          });

          console.log(
            `[ATS-CHAT] Multi-turn response succeeded via ${keySource} (${modelUsed}, persona=${persona})`
          );

          return res.json(normalizeAtsChatAiResponse({ parsed, modelUsed, persona }));
        } catch (chatErr: any) {
          console.warn(
            "[ATS-CHAT] Falling back to deterministic ATS gap engine:",
            redactSecrets(chatErr?.message || chatErr)
          );
        }
      }

      return res.json(
        buildDeterministicAtsChatFallback({
          missingKeywords,
          boundedCurrentResume,
          targetRole,
          overallScore,
          selectedModel,
          persona,
        })
      );
    } catch (err: any) {
      console.error("Error in /api/ats-chat:", redactSecrets(err?.message || err));
      return res.status(500).json({ error: "Failed to process ATS chat turn" });
    }
  });

  // Live Google Search Grounded Year-over-Year (YoY) Skill Growth Calculator
  router.post("/api/skills/yoy-growth", aiLimiter, async (req, res) => {
    try {
      const rawBody = req.body || {};
      const jobDescription =
        typeof rawBody.jobDescription === "string"
          ? rawBody.jobDescription.slice(0, 30_000)
          : "";
      const targetRole = sanitizePromptInput(
        typeof rawBody.targetRole === "string" && rawBody.targetRole.trim()
          ? rawBody.targetRole
          : "Software Engineer",
        120
      );
      const inputSkills = Array.isArray(rawBody.skills)
        ? rawBody.skills
            .slice(0, 40)
            .filter((s: unknown): s is string => typeof s === "string" && s.trim().length > 0)
            .map((s: string) => sanitizePromptInput(s, 60))
            .filter(Boolean)
        : [];
      const matchedSet = new Set<string>(
        Array.isArray(rawBody.matchedSkills)
          ? rawBody.matchedSkills
              .slice(0, 80)
              .filter((s: unknown): s is string => typeof s === "string")
              .map((s: string) => s.trim().slice(0, 80).toLowerCase())
          : []
      );

      const { skillSource, coreSkills } = collectCoreSkillsForYoY(jobDescription, inputSkills);
      if (coreSkills.length === 0) {
        return res.status(400).json({
          error: "No core skills found. Paste a job description or analyze a resume first.",
        });
      }

      const safeJdSnippet = jobDescription.trim()
        ? sanitizePromptInput(jobDescription, 2500)
        : "";

      const prompt = buildYoYGrowthPrompt({
        targetRole,
        coreSkills,
        safeJdSnippet,
      });

      const aiResponse = await executeGeminiPrompt(
        {
          model: "gemini-4-hydrogen",
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          config: {
            systemInstruction: GROUNDING_BOUNDARY_SYSTEM_INSTRUCTION,
            tools: [{ googleSearch: {} }],
          },
        },
        1
      );

      const rawText = (aiResponse?.text || "").trim();
      if (!rawText) {
        return res.status(502).json({
          error: "Google Search grounding returned an empty response. Please retry.",
        });
      }

      let parsed: any = null;
      try {
        parsed = extractSafeJson(rawText);
      } catch {
        return res.status(502).json({
          error: "Could not parse grounded Year-over-Year growth metrics. Please retry.",
        });
      }

      const rawItems = Array.isArray(parsed?.items) ? parsed.items : [];
      if (rawItems.length === 0) {
        return res.status(502).json({
          error: "Google Search grounding did not return skill growth entries. Please retry.",
        });
      }

      const items = normalizeYoYGrowthItems(coreSkills, rawItems, matchedSet);
      if (items.length === 0) {
        return res.status(502).json({
          error: "Grounded skill growth percentages could not be verified. Please retry.",
        });
      }

      const groundingSources = extractGroundingSources(aiResponse, 6);
      const searchQueries = extractGroundingQueries(aiResponse, 5);

      const avgRaw =
        items.reduce((acc, item) => acc + item.yoyGrowthPct, 0) / items.length;
      const averageYoYGrowthPct = Number(avgRaw.toFixed(1));
      const topGrowingSkill = items[0]?.skill || coreSkills[0];

      return res.json({
        targetRole,
        skillSource,
        summary:
          typeof parsed?.summary === "string" && parsed.summary.trim()
            ? sanitizePromptInput(parsed.summary, 500)
            : `Grounded 2025–2026 hiring market growth calculated across ${items.length} core ${skillSource === "job_description" ? "job description" : "target role"} skills.`,
        averageYoYGrowthPct,
        topGrowingSkill,
        items,
        groundingSources,
        searchQueries,
        groundedAt: new Date().toISOString(),
      });
    } catch (err: any) {
      const status = typeof err?.statusCode === "number" ? err.statusCode : 500;
      console.error("Error in /api/skills/yoy-growth:", redactSecrets(err?.message || err));
      return res.status(status).json({
        error:
          typeof err?.message === "string" && status !== 500
            ? redactSecrets(err.message)
            : "Failed to calculate Year-over-Year skill growth via Google Search grounding.",
        ...(typeof err?.code === "string" && status !== 500 ? { code: err.code } : {}),
      });
    }
  });

  return router;
}
