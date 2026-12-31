import {
  apiFetchWithTimeout,
  ApiRequestError,
  extractApiErrorMessage,
  parseApiErrorResponse,
} from "../utils/apiError";
import {
  isValidLinkedInProfileUrl,
  normalizeLinkedInUrl,
} from "../utils/linkedinConnectHelpers";

export function validateLinkedInInputUrl(
  rawUrl: string,
  options: { requiredMessage?: string; invalidMessage: string }
): { ok: true; normalized: string } | { ok: false; error: string } {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    if (options.requiredMessage) {
      return { ok: false, error: options.requiredMessage };
    }
    return { ok: true, normalized: "" };
  }
  const normalized = normalizeLinkedInUrl(trimmed);
  if (!isValidLinkedInProfileUrl(normalized)) {
    return { ok: false, error: options.invalidMessage };
  }
  return { ok: true, normalized };
}

export async function requestLinkedInProfileRetrieval({
  normalizedUrl,
  accessToken,
  resumeContext,
}: {
  normalizedUrl: string;
  accessToken: string;
  resumeContext: string;
}): Promise<
  | { ok: true; formattedData: string; statusMessage: string }
  | { ok: true; formattedData: null; statusMessage: null }
  | { ok: false; errorMessage: string }
> {
  try {
    const trimmedToken = accessToken.trim();
    const response = await apiFetchWithTimeout("/api/linkedin/retrieve", {
      method: "POST",
      timeoutMs: 30_000,
      headers: {
        "Content-Type": "application/json",
        ...(trimmedToken ? { Authorization: `Bearer ${trimmedToken}` } : {}),
      },
      body: JSON.stringify({
        url: normalizedUrl,
        accessToken: trimmedToken || undefined,
        resumeContext: resumeContext || undefined,
      }),
    });

    if (!response.ok) {
      const parsedError = await parseApiErrorResponse(
        response,
        "Failed to retrieve profile data from LinkedIn."
      );
      if (response.status === 401 || parsedError.isAuthError) {
        if (parsedError.requiresAuth) {
          const refTag = parsedError.requestId
            ? ` (Ref: ${parsedError.requestId.slice(0, 12)})`
            : "";
          return {
            ok: false,
            errorMessage: `LinkedIn OAuth token is invalid or expired. Please check your token or continue with handle synchronization.${refTag}`,
          };
        }
        return { ok: false, errorMessage: parsedError.userMessage };
      }
      throw new ApiRequestError(parsedError);
    }

    const data = await response.json();
    if (data?.success && data?.formattedData) {
      return {
        ok: true,
        formattedData: data.formattedData,
        statusMessage:
          data.source === "oauth_authenticated"
            ? "Profile verified & retrieved via LinkedIn OAuth API."
            : "Profile data retrieved and synthesized for ATS alignment.",
      };
    }
    return { ok: true, formattedData: null, statusMessage: null };
  } catch (err: any) {
    console.error("Profile retrieval error:", err);
    return {
      ok: false,
      errorMessage: extractApiErrorMessage(
        err,
        "Could not retrieve LinkedIn profile data. You can manually enter your headline below."
      ),
    };
  }
}

export async function requestLinkedInTrustVerification({
  normalizedUrl,
  profileText,
  resumeContext,
  resumeData,
}: {
  normalizedUrl: string;
  profileText: string;
  resumeContext: string;
  resumeData: any;
}): Promise<{ ok: true; data: any } | { ok: false; errorMessage: string }> {
  try {
    const response = await apiFetchWithTimeout("/api/linkedin/verify-trust", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      timeoutMs: 15_000,
      body: JSON.stringify({
        linkedinUrl: normalizedUrl,
        linkedinData: profileText.trim(),
        resumeText: resumeContext,
        resumeData,
      }),
    });
    if (!response.ok) {
      const parsedError = await parseApiErrorResponse(
        response,
        "Failed to compute LinkedIn Trust Score."
      );
      throw new ApiRequestError(parsedError);
    }
    const data = await response.json();
    return { ok: true, data };
  } catch (err: any) {
    console.error("Trust score verification error:", err);
    return {
      ok: false,
      errorMessage: extractApiErrorMessage(
        err,
        "Could not verify LinkedIn Trust Score."
      ),
    };
  }
}
