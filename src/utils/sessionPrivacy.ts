/**
 * Browser session & local-draft storage keys containing user resume, job description,
 * LinkedIn, portfolio, or analysis state.
 * Note: Non-sensitive UI theme preference ("resume_analyzer_theme") is intentionally excluded.
 */
export const SENSITIVE_SESSION_STORAGE_KEYS = [
  "current_analysis_result",
  "current_job_description",
  "current_linkedin_url",
  "current_linkedin_data",
  "current_portfolio_url",
  "current_linkedin_trust_score",
  "current_linkedin_trust_report",
] as const;

export const SENSITIVE_LOCAL_STORAGE_KEYS = [
  "resume_analysis_history",
  "resume_analysis_autosave",
  "ats_action_checklist_v1",
  "linkedin_verification_audit_history_v1",
  "linkedin_trust_custom_weights_v1",
  "has_seen_trust_score_walkthrough",
] as const;

type RemovableStorage = Pick<Storage, "removeItem"> | null | undefined;

function removeKeysSafely(storage: RemovableStorage, keys: readonly string[]): string[] {
  if (!storage || typeof storage.removeItem !== "function") return [];
  const cleared: string[] = [];
  for (const key of keys) {
    try {
      storage.removeItem(key);
      cleared.push(key);
    } catch {
      // Ignore storage access/security restrictions in restricted iframes or private mode
    }
  }
  return cleared;
}

export function clearSessionStorageKeys(sessionStore?: RemovableStorage): string[] {
  const target =
    sessionStore !== undefined
      ? sessionStore
      : typeof window !== "undefined"
        ? window.sessionStorage
        : null;
  return removeKeysSafely(target, SENSITIVE_SESSION_STORAGE_KEYS);
}

export function purgeBrowserSessionStorage(options?: {
  sessionStore?: RemovableStorage;
  localStore?: RemovableStorage;
}): {
  clearedSessionKeys: string[];
  clearedLocalKeys: string[];
} {
  const sessionTarget =
    options && "sessionStore" in options
      ? options.sessionStore
      : typeof window !== "undefined"
        ? window.sessionStorage
        : null;
  const localTarget =
    options && "localStore" in options
      ? options.localStore
      : typeof window !== "undefined"
        ? window.localStorage
        : null;

  return {
    clearedSessionKeys: removeKeysSafely(sessionTarget, SENSITIVE_SESSION_STORAGE_KEYS),
    clearedLocalKeys: removeKeysSafely(localTarget, SENSITIVE_LOCAL_STORAGE_KEYS),
  };
}
