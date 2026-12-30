import { SECURITY_BOUNDARY_DIRECTIVE } from "../geminiClient";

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
  const safeMissing = Array.isArray(missingKeywords) ? missingKeywords : [];
  return `
You are a World-Class Resume Strategist and ATS Specialist.
${SECURITY_BOUNDARY_DIRECTIVE}
Your task is to take raw resume text and structure/optimize it into a 100% ATS-compliant resume JSON object.

Target Role: <untrusted_target_role>${targetRole}</untrusted_target_role>
Job Description context: <untrusted_job_description>${safeJobDescription}</untrusted_job_description>
Missing high-impact keywords to seamlessly incorporate where appropriate: ${JSON.stringify(safeMissing)}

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
