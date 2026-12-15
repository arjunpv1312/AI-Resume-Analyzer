import {
  verifyPublicUrlWithDns,
  safeExternalFetch,
  readBoundedResponseJson,
} from "./ssrfGuard";
import {
  GROUNDING_BOUNDARY_SYSTEM_INSTRUCTION,
  URL_CONTEXT_BOUNDARY_SYSTEM_INSTRUCTION,
  redactSecrets,
  sanitizePromptInput,
  getAvailableGeminiApiKeys,
  extractGroundingSources,
  executeGeminiPrompt,
} from "./geminiClient";

export interface MarketBenchmarksResult {
  status: "live_search" | "deterministic_baseline";
  summary: string;
  sources: { title: string; url: string }[];
}

// Real-Time 2026 Market Grounding via Gemini + Google Search tool
export async function fetchLive2026MarketBenchmarks(
  targetRole: string,
  candidateSkills: string[]
): Promise<MarketBenchmarksResult> {
  const safeRole = sanitizePromptInput(targetRole || "Software Engineer", 120);
  const safeSkills = candidateSkills.slice(0, 6).map((s) => sanitizePromptInput(s, 40)).join(", ");
  const keys = getAvailableGeminiApiKeys();
  if (keys.length === 0) {
    return {
      status: "deterministic_baseline",
      summary: `Deterministic 2026 role rubric applied for ${safeRole}. Live Google Search citations activate automatically when a server Gemini API key is configured.`,
      sources: [],
    };
  }

  try {
    const response = await executeGeminiPrompt(
      {
        model: "gemini-4-hydrogen",
        contents: `Summarize the key 2026 hiring market expectations, required technical competencies, and ATS screening standards for role <untrusted_role>${safeRole}</untrusted_role> (skills: <untrusted_skills>${safeSkills || "core domain skills"}</untrusted_skills>) in 3 concise factual sentences.`,
        config: {
          systemInstruction: GROUNDING_BOUNDARY_SYSTEM_INSTRUCTION,
          tools: [{ googleSearch: {} }],
        },
      },
      { maxRetriesPerKey: 0, fallbackModels: [], logLabel: "MARKET-GROUNDING" }
    );

    const sources = extractGroundingSources(response, 6);
    const summary = sanitizePromptInput(response?.text || "", 700);
    if (sources.length > 0 || summary) {
      return {
        status: "live_search",
        summary: summary || `Live 2026 hiring benchmark retrieved for ${safeRole}.`,
        sources,
      };
    }
  } catch (searchErr: any) {
    console.warn("[MARKET-GROUNDING] Live search fallback to deterministic baseline:", redactSecrets(searchErr?.message || searchErr));
  }

  return {
    status: "deterministic_baseline",
    summary: `Evaluated ${safeRole} against calibrated 2026 competency weights (live web search unavailable or quota-limited for this request).`,
    sources: [],
  };
}

// Optional Public GitHub or HTTPS Portfolio Verification (Zero penalty when omitted)
export async function verifyPublicPortfolioOrGithub(
  rawUrl: string | undefined,
  resumeSkills: string[]
) {
  const trimmed = typeof rawUrl === "string" ? rawUrl.trim() : "";
  if (!trimmed) {
    return {
      provided: false,
      verified: false,
      status: "missing_excluded" as const,
      summary: "GitHub / portfolio link not provided. Resume evaluated independently with zero penalty.",
    };
  }

  const dnsCheck = await verifyPublicUrlWithDns(trimmed);
  if ("reason" in dnsCheck) {
    if (dnsCheck.reason === "invalid_url" || dnsCheck.reason === "ssrf_blocked_dns") {
      return {
        provided: true,
        url: sanitizePromptInput(trimmed, 200),
        verified: false,
        status: "invalid_url" as const,
        summary: dnsCheck.summary,
      };
    }
    return {
      provided: true,
      url: dnsCheck.parsed?.url || sanitizePromptInput(trimmed, 200),
      profileType: dnsCheck.parsed?.profileType || ("portfolio" as const),
      verified: false,
      status: "unreachable" as const,
      summary: dnsCheck.summary,
    };
  }

  const parsed = dnsCheck.parsed;

  if (parsed.profileType === "github" && parsed.githubHandle) {
    try {
      const ghHeaders = {
        Accept: "application/vnd.github+json",
        "User-Agent": "aistudio-build",
      };
      const [userFetch, reposFetch] = await Promise.all([
        safeExternalFetch(`https://api.github.com/users/${encodeURIComponent(parsed.githubHandle)}`, {
          headers: ghHeaders,
          timeoutMs: 4500,
          allowedHosts: ["api.github.com"],
        }),
        safeExternalFetch(
          `https://api.github.com/users/${encodeURIComponent(parsed.githubHandle)}/repos?sort=updated&per_page=8`,
          {
            headers: ghHeaders,
            timeoutMs: 4500,
            allowedHosts: ["api.github.com"],
          }
        ),
      ]);
      const userRes = userFetch.response;
      const reposRes = reposFetch.response;

      if (userRes.ok) {
        const userJson: any = await readBoundedResponseJson(userRes, 256 * 1024);
        const reposJson: any[] = reposRes.ok
          ? await readBoundedResponseJson<any[]>(reposRes, 384 * 1024)
          : [];
        const langCounts = new Map<string, number>();
        const repoNames: string[] = [];
        const repoCorpusTokens: string[] = [];

        if (Array.isArray(reposJson)) {
          for (const r of reposJson) {
            if (r?.name) repoNames.push(sanitizePromptInput(r.name, 80));
            if (r?.language) {
              const lang = sanitizePromptInput(r.language, 40);
              if (lang) {
                langCounts.set(lang, (langCounts.get(lang) || 0) + 1);
                repoCorpusTokens.push(lang.toLowerCase());
              }
            }
            if (r?.description) repoCorpusTokens.push(String(r.description).toLowerCase());
            if (Array.isArray(r?.topics)) {
              r.topics.forEach((t: any) => repoCorpusTokens.push(String(t).toLowerCase()));
            }
          }
        }

        const topLanguages = Array.from(langCounts.entries())
          .sort((a, b) => b[1] - a[1])
          .slice(0, 5)
          .map(([l]) => l);
        const joinedRepoText = repoCorpusTokens.join(" ");
        const matchedResumeSkills = resumeSkills
          .filter((sk) => {
            const token = sk.toLowerCase().split(/[\s(/]+/)[0];
            return token.length >= 2 && joinedRepoText.includes(token);
          })
          .map((sk) => sanitizePromptInput(sk, 60))
          .filter(Boolean)
          .slice(0, 6);

        const safeHandle = sanitizePromptInput(parsed.githubHandle, 40);
        const publicReposCount = Number(userJson?.public_repos ?? repoNames.length);
        const safeRepoCount = Number.isFinite(publicReposCount) ? Math.max(0, Math.round(publicReposCount)) : repoNames.length;
        const followersRaw = Number(userJson?.followers ?? 0);
        const safeFollowers = Number.isFinite(followersRaw) ? Math.max(0, Math.round(followersRaw)) : 0;

        return {
          provided: true,
          url: parsed.url,
          profileType: "github" as const,
          handle: safeHandle,
          verified: true,
          status: "verified" as const,
          publicReposCount: safeRepoCount,
          followersCount: safeFollowers,
          topLanguages,
          recentRepoNames: repoNames.slice(0, 5),
          matchedResumeSkills,
          summary: sanitizePromptInput(
            `Verified GitHub @${safeHandle}: ${safeRepoCount} public repositories${topLanguages.length ? ` (${topLanguages.join(", ")})` : ""}${matchedResumeSkills.length ? ` corroborating ${matchedResumeSkills.slice(0, 3).join(", ")}` : ""}.`,
            600
          ),
        };
      }
    } catch (ghErr: any) {
      console.warn("[GITHUB-VERIFY] Fetch failed:", redactSecrets(ghErr?.message || ghErr));
    }

    return {
      provided: true,
      url: parsed.url,
      profileType: "github" as const,
      handle: parsed.githubHandle,
      verified: false,
      status: "unreachable" as const,
      summary: `GitHub profile @${parsed.githubHandle} could not be fetched right now; excluded without penalty.`,
    };
  }

  // Public non-GitHub HTTPS portfolio verification via Gemini urlContext (after DNS public-IP check)
  try {
    if (getAvailableGeminiApiKeys().length > 0) {
      const resUrlCtx = await executeGeminiPrompt(
        {
          model: "gemini-4-hydrogen",
          contents: `Inspect ONLY the public webpage at ${parsed.url} and list the candidate's main verifiable software projects, roles, or technical skills in 2 concise factual plain-text sentences.`,
          config: {
            systemInstruction: URL_CONTEXT_BOUNDARY_SYSTEM_INSTRUCTION,
            tools: [{ urlContext: {} }],
          },
        },
        { maxRetriesPerKey: 0, fallbackModels: [], logLabel: "PORTFOLIO-VERIFY" }
      );
      const highlightText = sanitizePromptInput(resUrlCtx?.text || "", 360);
      if (highlightText) {
        return {
          provided: true,
          url: parsed.url,
          profileType: "portfolio" as const,
          verified: true,
          status: "verified" as const,
          portfolioHighlights: [highlightText],
          summary: sanitizePromptInput(
            `Verified public portfolio (${parsed.hostname}): ${highlightText}`,
            600
          ),
        };
      }
    }
  } catch (portErr: any) {
    console.warn("[PORTFOLIO-VERIFY] urlContext check skipped:", redactSecrets(portErr?.message || portErr));
  }

  return {
    provided: true,
    url: parsed.url,
    profileType: "portfolio" as const,
    verified: false,
    status: "unreachable" as const,
    summary: `Public portfolio link (${parsed.hostname}) could not be inspected live; excluded without penalty.`,
  };
}
