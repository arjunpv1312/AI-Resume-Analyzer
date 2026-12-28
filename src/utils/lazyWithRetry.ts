import React, { lazy } from "react";

const DYNAMIC_IMPORT_ERROR_PATTERNS = [
  /failed to fetch dynamically imported module/i,
  /importing a module script failed/i,
  /error loading dynamically imported module/i,
  /loading chunk \d+ failed/i,
  /loading css chunk \d+ failed/i,
  /unable to preload css/i,
];

export function isDynamicImportError(errorOrMessage: unknown): boolean {
  const message =
    typeof errorOrMessage === "string"
      ? errorOrMessage
      : errorOrMessage instanceof Error
        ? errorOrMessage.message
        : String(errorOrMessage ?? "");
  return DYNAMIC_IMPORT_ERROR_PATTERNS.some((pattern) => pattern.test(message));
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

/**
 * Wraps React.lazy with bounded retries for transient dev-server restarts or
 * network hiccups when fetching dynamically imported modules.
 */
export function lazyWithRetry<T extends React.ComponentType<any>>(
  factory: () => Promise<{ default: T }>,
  maxRetries = 2,
  baseDelayMs = 300
): React.LazyExoticComponent<T> {
  return lazy(async () => {
    let lastError: unknown;
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        return await factory();
      } catch (err) {
        lastError = err;
        if (attempt < maxRetries && isDynamicImportError(err)) {
          await wait(baseDelayMs * (attempt + 1));
          continue;
        }
        throw err;
      }
    }
    throw lastError;
  });
}
