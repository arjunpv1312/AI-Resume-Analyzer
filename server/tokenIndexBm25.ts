export interface TokenIndex {
  tokenCount: number;
  unigrams: Map<string, number>;
  bigrams: Set<string>;
  trigrams: Set<string>;
}

/**
 * Single-pass O(N) tokenizer creating unigram frequency map plus bigram & trigram inverted sets.
 * Eliminates repeated brute-force O(K * N) regex scanning over full resume strings.
 */
export function buildTokenIndex(text: string): TokenIndex {
  const unigrams = new Map<string, number>();
  const bigrams = new Set<string>();
  const trigrams = new Set<string>();

  if (typeof text !== "string" || !text.trim()) {
    return { tokenCount: 0, unigrams, bigrams, trigrams };
  }

  const rawTokens =
    text
      .toLowerCase()
      .replace(/c\+\+/g, "cplusplus")
      .replace(/c#/g, "csharp")
      .replace(/ci\/cd/g, "cicd")
      .replace(/node\.js/g, "nodejs")
      .replace(/next\.js/g, "nextjs")
      .replace(/react\.js/g, "reactjs")
      .match(/[a-z0-9][a-z0-9._-]{0,32}/g) || [];

  const cleanTokens: string[] = [];
  for (let i = 0; i < rawTokens.length; i++) {
    const tok = rawTokens[i].replace(/^[._-]+|[._-]+$/g, "");
    if (!tok) continue;
    cleanTokens.push(tok);
    unigrams.set(tok, (unigrams.get(tok) || 0) + 1);

    if (cleanTokens.length >= 2) {
      const prev = cleanTokens[cleanTokens.length - 2];
      bigrams.add(`${prev} ${tok}`);
    }
    if (cleanTokens.length >= 3) {
      const prev2 = cleanTokens[cleanTokens.length - 3];
      const prev1 = cleanTokens[cleanTokens.length - 2];
      trigrams.add(`${prev2} ${prev1} ${tok}`);
    }
  }

  return {
    tokenCount: cleanTokens.length,
    unigrams,
    bigrams,
    trigrams,
  };
}

/**
 * Computes normalized BM25 (Okapi BM25: k1=1.2, b=0.75) semantic keyword saturation score (0-100)
 * in O(|queryTerms|) time using the pre-built TokenIndex.
 */
export function computeBm25Alignment(
  resumeIndex: TokenIndex,
  queryTerms: string[],
  avgDocTokens = 420
): number {
  if (!resumeIndex || !Array.isArray(queryTerms) || !queryTerms.length || resumeIndex.tokenCount === 0) {
    return 68;
  }

  const safeAvgDoc =
    typeof avgDocTokens === "number" && Number.isFinite(avgDocTokens) && avgDocTokens > 0
      ? avgDocTokens
      : 420;
  const k1 = 1.2;
  const b = 0.75;
  const dl = resumeIndex.tokenCount;
  let scoreSum = 0;
  let maxPossible = 0;

  for (const rawTerm of queryTerms) {
    if (typeof rawTerm !== "string") continue;
    const normalized = rawTerm
      .toLowerCase()
      .replace(/c\+\+/g, "cplusplus")
      .replace(/ci\/cd/g, "cicd")
      .replace(/[^a-z0-9\s._-]/g, " ")
      .trim();

    const parts = normalized.split(/\s+/).filter(Boolean);
    if (parts.length === 0) continue;

    // Estimated IDF weight favors multi-word or specialized competencies
    const idf = parts.length > 1 ? 1.85 : 1.35;
    maxPossible += idf * (k1 + 1);

    let tf = 0;
    if (parts.length === 1) {
      tf = resumeIndex.unigrams.get(parts[0]) || 0;
    } else if (parts.length === 2) {
      const phrase = `${parts[0]} ${parts[1]}`;
      if (resumeIndex.bigrams.has(phrase)) {
        tf = 2;
      } else {
        const tf1 = resumeIndex.unigrams.get(parts[0]) || 0;
        const tf2 = resumeIndex.unigrams.get(parts[1]) || 0;
        tf = tf1 > 0 && tf2 > 0 ? 0.7 : 0;
      }
    } else {
      const trigram = `${parts[0]} ${parts[1]} ${parts[2]}`;
      if (resumeIndex.trigrams.has(trigram)) {
        tf = 2.5;
      } else {
        let matched = 0;
        for (const p of parts) {
          if ((resumeIndex.unigrams.get(p) || 0) > 0) matched++;
        }
        tf = matched >= Math.ceil(parts.length * 0.66) ? 1.0 : 0;
      }
    }

    if (tf > 0) {
      const numerator = tf * (k1 + 1);
      const denominator = tf + k1 * (1 - b + b * (dl / safeAvgDoc));
      scoreSum += idf * (numerator / denominator);
    }
  }

  if (maxPossible <= 0) return 72;
  const ratio = scoreSum / maxPossible;
  if (!Number.isFinite(ratio)) return 68;
  return Math.min(99, Math.max(36, Math.round(36 + ratio * 63)));
}
