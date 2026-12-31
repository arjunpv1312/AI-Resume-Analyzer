export interface PayloadValidationOptions {
  maxDepth: number;
  maxArrayLength: number;
  maxObjectKeys: number;
  maxKeyLength: number;
  maxStringLength: number;
  maxTotalNodes: number;
  blockPrototypeKeys: boolean;
}

export const DEFAULT_PAYLOAD_LIMITS: PayloadValidationOptions = {
  maxDepth: 15,
  maxArrayLength: 400,
  maxObjectKeys: 200,
  maxKeyLength: 256,
  maxStringLength: 400_000,
  maxTotalNodes: 8_000,
  blockPrototypeKeys: true,
};

export type PayloadValidationFailureReason =
  | "max_depth"
  | "dangerous_key"
  | "key_too_long"
  | "max_object_keys"
  | "max_array_length"
  | "string_too_long"
  | "max_total_nodes";

export type PayloadValidationResult =
  | { ok: true; nodeCount: number }
  | {
      ok: false;
      code: "INVALID_PAYLOAD_STRUCTURE" | "PAYLOAD_BOUNDS_EXCEEDED";
      reason: PayloadValidationFailureReason;
      message: string;
    };

/**
 * Recursively validates parsed request payloads (req.body / req.query) against prototype pollution,
 * Mongo-style operator injection ($*), deep nesting DoS, and unbounded string/array/key cardinality.
 */
export function validatePayloadBounds(
  value: unknown,
  overrides: Partial<PayloadValidationOptions> = {}
): PayloadValidationResult {
  const limits: PayloadValidationOptions = {
    maxDepth:
      typeof overrides.maxDepth === "number" && overrides.maxDepth >= 1
        ? Math.floor(overrides.maxDepth)
        : DEFAULT_PAYLOAD_LIMITS.maxDepth,
    maxArrayLength:
      typeof overrides.maxArrayLength === "number" && overrides.maxArrayLength >= 0
        ? Math.floor(overrides.maxArrayLength)
        : DEFAULT_PAYLOAD_LIMITS.maxArrayLength,
    maxObjectKeys:
      typeof overrides.maxObjectKeys === "number" && overrides.maxObjectKeys >= 0
        ? Math.floor(overrides.maxObjectKeys)
        : DEFAULT_PAYLOAD_LIMITS.maxObjectKeys,
    maxKeyLength:
      typeof overrides.maxKeyLength === "number" && overrides.maxKeyLength >= 1
        ? Math.floor(overrides.maxKeyLength)
        : DEFAULT_PAYLOAD_LIMITS.maxKeyLength,
    maxStringLength:
      typeof overrides.maxStringLength === "number" && overrides.maxStringLength >= 0
        ? Math.floor(overrides.maxStringLength)
        : DEFAULT_PAYLOAD_LIMITS.maxStringLength,
    maxTotalNodes:
      typeof overrides.maxTotalNodes === "number" && overrides.maxTotalNodes >= 1
        ? Math.floor(overrides.maxTotalNodes)
        : DEFAULT_PAYLOAD_LIMITS.maxTotalNodes,
    blockPrototypeKeys:
      typeof overrides.blockPrototypeKeys === "boolean"
        ? overrides.blockPrototypeKeys
        : DEFAULT_PAYLOAD_LIMITS.blockPrototypeKeys,
  };

  let nodeCount = 0;

  const inspect = (
    node: unknown,
    depth: number
  ): PayloadValidationResult | null => {
    if (depth > limits.maxDepth) {
      return {
        ok: false,
        code: "INVALID_PAYLOAD_STRUCTURE",
        reason: "max_depth",
        message: "Invalid payload structure detected.",
      };
    }

    nodeCount += 1;
    if (nodeCount > limits.maxTotalNodes) {
      return {
        ok: false,
        code: "PAYLOAD_BOUNDS_EXCEEDED",
        reason: "max_total_nodes",
        message: "Request payload complexity exceeds permitted limits.",
      };
    }

    if (typeof node === "string") {
      if (node.length > limits.maxStringLength) {
        return {
          ok: false,
          code: "PAYLOAD_BOUNDS_EXCEEDED",
          reason: "string_too_long",
          message: `Request string field exceeds the ${limits.maxStringLength.toLocaleString("en-US")}-character limit.`,
        };
      }
      return null;
    }

    if (node === null || typeof node !== "object") {
      return null;
    }

    if (Array.isArray(node)) {
      if (node.length > limits.maxArrayLength) {
        return {
          ok: false,
          code: "PAYLOAD_BOUNDS_EXCEEDED",
          reason: "max_array_length",
          message: `Request array exceeds the maximum length of ${limits.maxArrayLength} items.`,
        };
      }
      for (let i = 0; i < node.length; i++) {
        const err = inspect(node[i], depth + 1);
        if (err) return err;
      }
      return null;
    }

    const record = node as Record<string, unknown>;
    const keys = Object.getOwnPropertyNames(record);
    if (keys.length > limits.maxObjectKeys) {
      return {
        ok: false,
        code: "PAYLOAD_BOUNDS_EXCEEDED",
        reason: "max_object_keys",
        message: `Request object exceeds the maximum of ${limits.maxObjectKeys} fields.`,
      };
    }

    for (const key of keys) {
      if (
        limits.blockPrototypeKeys &&
        (key === "__proto__" ||
          key === "constructor" ||
          key === "prototype" ||
          key.startsWith("$"))
      ) {
        return {
          ok: false,
          code: "INVALID_PAYLOAD_STRUCTURE",
          reason: "dangerous_key",
          message: "Invalid payload structure detected.",
        };
      }
      if (key.length > limits.maxKeyLength) {
        return {
          ok: false,
          code: "PAYLOAD_BOUNDS_EXCEEDED",
          reason: "key_too_long",
          message: `Request field name exceeds the ${limits.maxKeyLength}-character limit.`,
        };
      }
      const err = inspect(record[key], depth + 1);
      if (err) return err;
    }

    return null;
  };

  const failure = inspect(value, 0);
  if (failure) return failure;
  return { ok: true, nodeCount };
}
