export type GranularStepKey = "fetching" | "syncing" | "validating";

export interface GranularStep {
  key: GranularStepKey;
  label: string;
  description: string;
}

export const GRANULAR_STEPS: GranularStep[] = [
  {
    key: "fetching",
    label: "Fetching profile data",
    description: "Extracting headline, bio & public profile payload",
  },
  {
    key: "syncing",
    label: "Syncing metrics",
    description: "Aligning skill endorsements & keyword density",
  },
  {
    key: "validating",
    label: "Validating experience",
    description: "Verifying timeline consistency & seniority level",
  },
];

export const DEMO_LINKEDIN_URL = "https://www.linkedin.com/in/alexmercer-tech";

export const DEMO_LINKEDIN_PROFILE_TEXT =
  "Headline: Senior Staff Software Engineer & Cloud Architect | Distributed Systems, Node.js, AWS\n\nAbout: 8+ years architecting high-throughput cloud infrastructure and mentoring engineering teams. Built event-driven architectures supporting 5M+ DAUs.\n\nKey Skills: Distributed Systems, Cloud Architecture, Node.js, AWS, Kubernetes, Microservices";

export function clampPct(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, value));
}

export function normalizeLinkedInUrl(raw: string): string {
  const trimmed = raw.trim().replace(/^@/, "");
  if (!trimmed) return "";

  const [base] = trimmed.split(/[?#]/);
  let cleanBase = base.replace(/\/+$/, "");

  if (/^(https?:\/\/)?(www\.)?linkedin\.com\//i.test(cleanBase)) {
    if (!/^https?:\/\//i.test(cleanBase)) {
      cleanBase = "https://" + cleanBase;
    }
    return cleanBase;
  }

  if (/^in\/[a-zA-Z0-9\-_%]+/i.test(cleanBase)) {
    return `https://www.linkedin.com/${cleanBase}`;
  }

  if (/^[a-zA-Z0-9\-_%]+$/.test(cleanBase)) {
    return `https://www.linkedin.com/in/${cleanBase}`;
  }

  if (!/^https?:\/\//i.test(cleanBase)) {
    return "https://" + cleanBase;
  }

  return cleanBase;
}

export function isValidLinkedInProfileUrl(normalizedUrl: string): boolean {
  if (!normalizedUrl) return false;
  try {
    const parsed = new URL(normalizedUrl);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return false;
    const host = parsed.hostname.toLowerCase();
    const isLinkedInHost = host === "linkedin.com" || host.endsWith(".linkedin.com");
    if (!isLinkedInHost) return false;
    return /^\/in\/[a-zA-Z0-9\-_%]+/i.test(parsed.pathname);
  } catch {
    return false;
  }
}

export function extractLinkedInHandle(fullUrl: string): string {
  try {
    const parsed = new URL(fullUrl);
    const match = parsed.pathname.match(/^\/in\/([a-zA-Z0-9\-_%]+)/i);
    if (match) return match[1];
  } catch {
    // Fall back to regex extraction for incomplete typing states
  }
  const match = fullUrl.match(/linkedin\.com\/in\/([a-zA-Z0-9\-_%]+)/i);
  return match ? match[1] : fullUrl.replace(/^https?:\/\//i, "");
}
