import { Type } from "@google/genai";
import { SECURITY_BOUNDARY_DIRECTIVE } from "../geminiClient";

export type AtsChatPersona = "scanner" | "recruiter" | "rewriter";
export type AtsChatModelMode = "auto" | "fast" | "standard" | "deep";

export function buildExpandRecommendationPrompt({
  safeRecommendation,
  safeJobDescription,
}: {
  safeRecommendation: string;
  safeJobDescription: string;
}): string {
  return `
        You are an expert career coach and resume writer.
        ${SECURITY_BOUNDARY_DIRECTIVE}
        The user received the following recommendation to improve their resume:
        <untrusted_recommendation>${safeRecommendation}</untrusted_recommendation>

        ${safeJobDescription ? `The target job description is:\n<untrusted_job_description>${safeJobDescription}</untrusted_job_description>\n` : ""}

        Provide a brief explanation of why this recommendation is important and how to implement it.
        Crucially, provide 2-3 specific, ready-to-use, AI-generated content suggestions (like achievement bullet points) that the user can directly copy and paste into their resume to address this recommendation. These should be extremely high-quality and impactful.

        Return the result strictly as a JSON object with this schema:
        {
          "explanation": string,
          "examples": string[]
        }
        Do not include markdown or anything outside the JSON object. Just raw JSON.
      `;
}

export function buildGenerateAtsResumePrompt({
  targetRole,
  safeJobDescription,
  missingKeywords,
  safeResumeText,
}: {
  targetRole: string;
  safeJobDescription: string;
  missingKeywords: string[];
  safeResumeText: string;
}): string {
  return `
You are a World-Class Resume Strategist and ATS Specialist.
${SECURITY_BOUNDARY_DIRECTIVE}
Your task is to take raw resume text and structure/optimize it into a 100% ATS-compliant resume JSON object.

Target Role: <untrusted_target_role>${targetRole}</untrusted_target_role>
Job Description context: <untrusted_job_description>${safeJobDescription}</untrusted_job_description>
Missing high-impact keywords to seamlessly incorporate where appropriate: ${JSON.stringify(missingKeywords)}

Raw Resume Text:
<untrusted_resume_text>
${safeResumeText}
</untrusted_resume_text>

Instructions:
1. Extract and standardize candidate contact details (Name, Title, Email, Phone, Location, LinkedIn/Website).
2. Write a powerful, 2-3 line Professional Summary tailored to the target role.
3. Standardize Work Experience items into clean structured objects:
   - Company, Position, Duration, and a list of 3-5 high-impact, quantified bullet points starting with strong action verbs (e.g., Spearheaded, Orchestrated, Engineered).
4. Extract Education entries (Degree, Institution, Year/Location).
5. Group skills into relevant categories (e.g. Core Skills, Technologies/Tools, Methodologies).
6. Ensure no table layout, columns, or non-standard characters exist.

Return strictly a valid JSON object matching this schema:
{
  "name": "Full Name",
  "title": "Professional Title / Target Role",
  "contact": {
    "email": "user@email.com",
    "phone": "+1 ...",
    "location": "City, State / Country",
    "linkedin": "linkedin.com/in/...",
    "portfolio": "github.com/..."
  },
  "summary": "2-3 sentence executive summary...",
  "experience": [
    {
      "id": "exp_1",
      "company": "Company Name",
      "position": "Job Title",
      "duration": "2021 - Present",
      "location": "City, State",
      "bulletPoints": [
        "Action verb + task + metric/impact result...",
        "Action verb + task + metric/impact result..."
      ]
    }
  ],
  "education": [
    {
      "id": "edu_1",
      "degree": "B.S. in Computer Science",
      "institution": "University Name",
      "year": "2020",
      "location": "City, State"
    }
  ],
  "skills": {
    "core": ["Skill 1", "Skill 2"],
    "tools": ["Tool 1", "Tool 2"],
    "methodologies": ["Agile", "Scrum"]
  },
  "projects": [
    {
      "id": "proj_1",
      "name": "Project Title",
      "description": "Short overview",
      "bulletPoints": ["Key achievement..."]
    }
  ],
  "estimatedAtsScore": 92
}
`;
}

export function buildResumeCoachPrompt({
  safeCoachRole,
  safeCoachJd,
  safeOverallScore,
  safeMissingJson,
  safeBulletIssuesJson,
  safeFlagsJson,
  safeResumeJson,
  safeCoachRequest,
  safeCoachHistory,
}: {
  safeCoachRole: string;
  safeCoachJd: string;
  safeOverallScore: number;
  safeMissingJson: string;
  safeBulletIssuesJson: string;
  safeFlagsJson: string;
  safeResumeJson: string;
  safeCoachRequest: string;
  safeCoachHistory: string;
}): string {
  return `
You are an Interactive AI Executive Resume Coach & ATS Optimizer.
${SECURITY_BOUNDARY_DIRECTIVE}
The candidate is working with you to optimize their resume for maximum ATS scoring and recruiter response rate.

Context:
- Target Role: <untrusted_target_role>${safeCoachRole}</untrusted_target_role>
${safeCoachJd ? `- Target Job Description: <untrusted_job_description>${safeCoachJd}</untrusted_job_description>\n` : ""}- Overall ATS Score: ${safeOverallScore}%
- Missing JD Keywords: ${safeMissingJson}
- Low Quality Bullet Points: ${safeBulletIssuesJson}
- Formatting Flags: ${safeFlagsJson}

Current Structured Resume JSON:
<untrusted_resume_json>
${safeResumeJson}
</untrusted_resume_json>

User Request / Action Triggered:
<untrusted_user_input>${safeCoachRequest}</untrusted_user_input>

Previous Chat Conversation History:
<untrusted_chat_history>
${safeCoachHistory}
</untrusted_chat_history>

Instructions:
1. Provide a direct, encouraging, and highly specific coaching response to the user's request. Explain what changes were made or how to address their concern.
2. If the user request implies updating or refining the resume (e.g. "Quantify bullet points", "Inject missing keywords", "Rewrite summary", or a specific editing instruction), return an updated, complete, valid ATS resume JSON object under the key "updatedResume".
3. Calculate an updated estimated ATS Compatibility Score (0-100) reflecting the enhancements made.

Return strictly a valid JSON object matching this schema:
{
  "reply": "Your clear, actionable coaching response and advice to the user...",
  "updatedResume": {
    "name": "Full Name",
    "title": "Title",
    "contact": { "email": "", "phone": "", "location": "", "linkedin": "", "portfolio": "" },
    "summary": "Updated summary...",
    "experience": [
      {
        "id": "exp_1",
        "company": "Company",
        "position": "Title",
        "duration": "Duration",
        "location": "Location",
        "bulletPoints": ["Bullet 1 with % metric", "Bullet 2 with power verb"]
      }
    ],
    "education": [{ "id": "edu_1", "degree": "", "institution": "", "year": "", "location": "" }],
    "skills": { "core": [], "tools": [], "methodologies": [] },
    "projects": []
  },
  "estimatedAtsScore": 95
}
`;
}

export function buildImproveBulletPrompt({
  safeRole,
  safeCompany,
  safeJd,
  safeBullet,
}: {
  safeRole: string;
  safeCompany: string;
  safeJd: string;
  safeBullet: string;
}): string {
  return `
You are an Elite Executive Resume Strategist & ATS Optimization Specialist.
${SECURITY_BOUNDARY_DIRECTIVE}
Candidate Target Role: <untrusted_target_role>${safeRole}</untrusted_target_role>
Company Context: <untrusted_company>${safeCompany}</untrusted_company>
Target Job Description Context: <untrusted_job_description>${safeJd}</untrusted_job_description>

Original Resume Bullet Point:
<untrusted_bullet_point>${safeBullet}</untrusted_bullet_point>

Task:
Transform and improve this bullet point using Google's XYZ formula ("Accomplished [X] as measured by [Y], by doing [Z]").
NEVER fabricate synthetic dollar amounts, percentages, or user counts not implied by the bullet; instead use clear bracketed metric prompts like "[Insert Verified % / $ Metric]" where the user must plug in real data.

Ensure:
1. It begins with an elite, active power verb (e.g., Spearheaded, Engineered, Orchestrated, Accelerated, Championed, Automated).
2. It preserves truthful achievements and flags metric placeholders clearly where numbers are missing.
3. It seamlessly weaves in relevant industry competencies from the target role.
4. It is 100% ATS parseable (clean ASCII, standard punctuation, single sentence punchy style).

Return strictly a valid JSON object matching this schema:
{
  "improvedBullet": "The primary, most impactful quantified bullet point replacement.",
  "variations": [
    "Alternative XYZ version emphasizing efficiency, automation, or cost reduction.",
    "Alternative XYZ version emphasizing scale, delivery velocity, or cross-functional scope."
  ],
  "metricsAdded": [
    "Metric prompt 1 (e.g. Verified % latency/throughput change)",
    "Metric prompt 2 (e.g. Scope, squad size, or cost saved)"
  ],
  "explanation": "1-2 sentence explanation of why this structure improves ATS ranking and recruiter readability."
}
`;
}

export function selectAtsChatModelAndThinking({
  boundedMessage,
  modelMode,
  persona,
}: {
  boundedMessage: string;
  modelMode: AtsChatModelMode;
  persona: AtsChatPersona;
}): {
  selectedModel: "gemini-3.1-flash-lite" | "gemini-4-hydrogen";
  thinkingPreset: "LOW" | "MEDIUM" | "HIGH" | "XHIGH";
} {
  const lowerMsg = boundedMessage.toLowerCase();
  const isQuickCheck =
    lowerMsg.length < 70 &&
    /\b(missing|keywords?|list|quick|check|short|score|summary|gap)\b/.test(lowerMsg) &&
    !/\b(rewrite all|deep|audit|strategy|career|entire)\b/.test(lowerMsg);

  if (modelMode === "fast") {
    return { selectedModel: "gemini-3.1-flash-lite", thinkingPreset: "LOW" };
  }
  if (modelMode === "deep") {
    return { selectedModel: "gemini-4-hydrogen", thinkingPreset: "XHIGH" };
  }
  if (modelMode === "standard") {
    return { selectedModel: "gemini-4-hydrogen", thinkingPreset: "MEDIUM" };
  }
  // Auto routing: flash-lite only for explicit ultra-short quick checks (<30 chars)
  if (isQuickCheck && lowerMsg.length < 30) {
    return { selectedModel: "gemini-3.1-flash-lite", thinkingPreset: "LOW" };
  }
  return {
    selectedModel: "gemini-4-hydrogen",
    thinkingPreset: persona === "rewriter" ? "HIGH" : "MEDIUM",
  };
}

const PERSONA_INSTRUCTIONS: Record<AtsChatPersona, string> = {
  scanner:
    "You are the ATS Gap Scanner. Your job is to pinpoint what is missing from the candidate's resume in ultra-short, crystal-clear bullet items (missing JD keywords, unquantified bullets, formatting flags) and give concrete, immediately copyable/applicable fixes. Keep your conversational reply under 3 concise sentences.",
  recruiter:
    "You are a Senior Executive Hiring Recruiter doing a 6-second resume screen. Be direct, candid, and crystal-clear: highlight the top missing credibility signals or red flags for the target role, and propose high-impact executive narrative upgrades. Keep your conversational reply under 3 concise sentences.",
  rewriter:
    "You are an XYZ Bullet Architect & Resume Tailor. Transform vague lines into punchy Google-XYZ bullets ('Accomplished [X] as measured by [Y], by doing [Z]') weaving in missing JD keywords naturally. Always return ready-to-apply patches targeting exact summary, experience bullets, or skills.",
};

export function buildAtsChatSystemInstruction({
  persona,
  safeChatRole,
  overallScore,
  missingKeywordsCount,
  safeMissingJson,
  safeFoundJson,
  formattingScore,
  safeChatJd,
  safeChatResume,
}: {
  persona: AtsChatPersona;
  safeChatRole: string;
  overallScore: number;
  missingKeywordsCount: number;
  safeMissingJson: string;
  safeFoundJson: string;
  formattingScore: number;
  safeChatJd: string;
  safeChatResume: string;
}): string {
  const activePersonaInstruction = PERSONA_INSTRUCTIONS[persona] || PERSONA_INSTRUCTIONS.scanner;
  return `${activePersonaInstruction}

${SECURITY_BOUNDARY_DIRECTIVE}

CRITICAL RESPONSE RULES:
1. Keep every response SHORT, DIRECT, and CRYSTAL CLEAR—zero fluff, zero long essays.
2. Always identify concrete missing elements first (shortMissingPoints: 2 to 4 crisp items).
3. ALWAYS include 1 to 3 actionable 'patches' (targeting 'summary', 'skills', or 'experience' with expIndex 0) so the user can apply your best suggestion directly into their resume with one click—even if Current Structured Resume JSON says Raw Text Only.
   - For 'summary' or 'title' patches, copy the exact existing text (or brief current excerpt) into 'beforeText' and put the improved version in 'afterText'.
   - For 'experience' patches, set 'expIndex' (0-based) and 'bulletIndex' (0-based, or omit bulletIndex to append a new bullet), copy the existing bullet into 'beforeText' (or "" if new), and put the strong quantified bullet in 'afterText'.
   - For 'skills' patches, list missing high-priority skills in 'skillsToAdd' and a summary of added skills in 'afterText'.
4. Provide 2-3 ultra-short 'followUpPrompts' the user might click next.

ACTIVE CANDIDATE & ATS CONTEXT:
- Target Role: <untrusted_target_role>${safeChatRole}</untrusted_target_role>
- Current ATS Score: ${overallScore}%
- Missing JD Keywords (${missingKeywordsCount}): ${safeMissingJson}
- Found Keywords: ${safeFoundJson}
- Formatting Score: ${formattingScore}%
- Job Description Excerpt: <untrusted_job_description>${safeChatJd}</untrusted_job_description>
- Current Structured Resume Data:
<untrusted_resume_data>
${safeChatResume}
</untrusted_resume_data>
`;
}

export const ATS_CHAT_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    reply: {
      type: Type.STRING,
      description: "Short 1-3 sentence crystal clear answer summarizing what is missing and the best fix.",
    },
    shortMissingPoints: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          title: { type: Type.STRING, description: "Short 4-8 word label of what is missing." },
          whyItMatters: { type: Type.STRING, description: "One crisp sentence explaining ATS impact." },
          severity: { type: Type.STRING, description: "critical, recommended, or polish" },
        },
        required: ["id", "title", "whyItMatters", "severity"],
      },
    },
    patches: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          label: { type: Type.STRING, description: "Short action label for the 1-click fix button." },
          targetSection: { type: Type.STRING, description: "One of: title, summary, experience, skills" },
          expIndex: { type: Type.INTEGER, description: "0-based experience entry index" },
          bulletIndex: { type: Type.INTEGER, description: "0-based bullet index, omit to append" },
          beforeText: { type: Type.STRING, description: "Existing resume text being replaced or improved." },
          afterText: { type: Type.STRING, description: "Full ready-to-apply rewritten resume text or comma-separated skills summary. Must NOT be empty." },
          skillsToAdd: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: "List of specific missing skill names when targetSection is skills.",
          },
          estimatedPointsGain: { type: Type.INTEGER },
        },
        required: ["id", "label", "targetSection", "beforeText", "afterText", "estimatedPointsGain"],
      },
    },
    followUpPrompts: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
  },
  required: ["reply", "shortMissingPoints", "patches", "followUpPrompts"],
};

export function buildYoYGrowthPrompt({
  targetRole,
  coreSkills,
  safeJdSnippet,
}: {
  targetRole: string;
  coreSkills: string[];
  safeJdSnippet: string;
}): string {
  return `${SECURITY_BOUNDARY_DIRECTIVE}

Using Google Search, look up the most recent 2025 to 2026 hiring market demand data, job posting volume trends, developer surveys (e.g., Stack Overflow Survey, LinkedIn Jobs on the Rise, Lightcast, GitHub Octoverse, Indeed Hiring Lab, BLS), and industry adoption growth rates for EACH of the core skills listed for role <untrusted_target_role>${targetRole}</untrusted_target_role>:
<untrusted_skills_list>
${coreSkills.map((s, idx) => `${idx + 1}. ${s}`).join("\n")}
</untrusted_skills_list>

${safeJdSnippet ? `TARGET JOB DESCRIPTION CONTEXT:\n<untrusted_job_description>\n${safeJdSnippet}\n</untrusted_job_description>\n` : ""}
Calculate a realistic Year-over-Year (2025 vs 2026) demand growth percentage ("yoyGrowthPct", e.g. 34.5 for +34.5% YoY or -4.2 for -4.2% YoY) for EVERY skill in the list above based on the live search findings.

Return strictly a valid JSON object (no markdown fences, no commentary outside JSON) with this exact structure:
{
  "summary": "1-2 concise sentences summarizing overall 2025->2026 YoY hiring velocity for these core skills based on search results.",
  "items": [
    {
      "skill": "Exact skill name from the numbered list",
      "yoyGrowthPct": 22.4,
      "trendDirection": "surging" | "growing" | "stable" | "declining",
      "demandSignal": "1 concise sentence explaining the 2025->2026 YoY demand change citing search findings.",
      "sourceName": "Short source/report title referenced"
    }
  ]
}`;
}
