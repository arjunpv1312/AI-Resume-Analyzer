import type {
  CandidateVerificationInfo,
  TrustFactor,
} from "./linkedinTrustTypesAndStorage";

const FALLBACK_TECH_TERMS = [
  "typescript",
  "react",
  "node",
  "aws",
  "kubernetes",
  "docker",
  "python",
  "distributed",
  "architecture",
  "sql",
  "cloud",
  "leadership",
];

const EDUCATION_SIGNAL_REGEX =
  /\b(b\.?s\.?|m\.?s\.?|ph\.?d\.?|mba|bachelor|master|university|institute|college|computer science|engineering|certified|aws certified|certification|stanford|mit|berkeley)\b/i;

const TENURE_SIGNAL_REGEX =
  /\b(years|\+|senior|staff|lead|principal|architect|director|engineered|led|built|scaled)\b/i;

export function resolveFactorStatus(score: number): TrustFactor["status"] {
  if (score >= 80) return "verified";
  if (score >= 65) return "warning";
  return "unverified";
}

function clampBoundedScore(value: number, min: number, max = 100): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function scoreIdentityAndRole(params: {
  urlProvided: boolean;
  textProvided: boolean;
  normUrl: string;
  normText: string;
  candidateInfo: CandidateVerificationInfo;
}): number {
  const { urlProvided, textProvided, normUrl, normText, candidateInfo } = params;

  let identityScore = 54;
  if (urlProvided) {
    identityScore += 28;
    if (normUrl.includes("linkedin.com/in/")) identityScore += 12;
    const firstName = String(candidateInfo.candidateName || "")
      .toLowerCase()
      .split(" ")[0];
    if (firstName && normUrl.includes(firstName)) {
      identityScore += 6;
    }
  }
  identityScore = clampBoundedScore(identityScore, 35);

  let roleScore = 62;
  if (textProvided) {
    const targetRoleTerms = String(candidateInfo.targetRole || "")
      .toLowerCase()
      .split(/[\s,/|&-]+/)
      .filter((w: string) => w.length > 2);
    const matches = targetRoleTerms.filter((term: string) =>
      normText.includes(term)
    );
    roleScore = Math.round(
      60 + (matches.length / (targetRoleTerms.length || 1)) * 38
    );
  } else if (urlProvided) {
    roleScore = 80;
  }
  roleScore = clampBoundedScore(roleScore, 45);

  return Math.round((identityScore + roleScore) / 2);
}

export function scoreWorkHistory(params: {
  urlProvided: boolean;
  textProvided: boolean;
  profileText: string;
  normText: string;
  candidateInfo: CandidateVerificationInfo;
}): number {
  const { urlProvided, textProvided, profileText, normText, candidateInfo } = params;
  const timeline = Array.isArray(candidateInfo.timeline) ? candidateInfo.timeline : [];

  let workHistoryScore = 68;
  if (textProvided) {
    const timelineMatches = timeline.filter(
      (t) =>
        (t.company && normText.includes(t.company.toLowerCase())) ||
        (t.role && normText.includes(t.role.toLowerCase()))
    );
    if (timeline.length > 0) {
      workHistoryScore = Math.round(
        68 + (timelineMatches.length / timeline.length) * 30
      );
    } else {
      workHistoryScore = TENURE_SIGNAL_REGEX.test(profileText) ? 91 : 80;
    }
  } else if (urlProvided) {
    workHistoryScore = 82;
  }
  return clampBoundedScore(workHistoryScore, 50);
}

export function scoreEndorsements(params: {
  urlProvided: boolean;
  textProvided: boolean;
  normText: string;
  candidateInfo: CandidateVerificationInfo;
}): number {
  const { urlProvided, textProvided, normText, candidateInfo } = params;
  const skills = Array.isArray(candidateInfo.skills) ? candidateInfo.skills : [];

  let endorsementsScore = 66;
  if (textProvided && skills.length > 0) {
    const matchedSkills = skills.filter((s: string) =>
      normText.includes(s.toLowerCase())
    );
    endorsementsScore = Math.round(
      58 + (matchedSkills.length / Math.min(skills.length, 8)) * 40
    );
  } else if (textProvided) {
    const matched = FALLBACK_TECH_TERMS.filter((t) => normText.includes(t));
    endorsementsScore = Math.min(96, 68 + matched.length * 5);
  } else if (urlProvided) {
    endorsementsScore = 84;
  }
  return clampBoundedScore(endorsementsScore, 48);
}

export function scoreEducation(params: {
  urlProvided: boolean;
  textProvided: boolean;
  profileText: string;
  normResume: string;
}): number {
  const { urlProvided, textProvided, profileText, normResume } = params;

  let educationScore = 74;
  if (textProvided && EDUCATION_SIGNAL_REGEX.test(profileText)) {
    educationScore = 93;
  } else if (normResume && EDUCATION_SIGNAL_REGEX.test(normResume) && urlProvided) {
    educationScore = 86;
  } else if (urlProvided) {
    educationScore = 81;
  }
  return clampBoundedScore(educationScore, 52);
}
