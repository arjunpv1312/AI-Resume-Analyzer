export const ROLE_PRESETS: { label: string; jd: string }[] = [
  {
    label: "Staff Engineer",
    jd: "Staff / Lead Software Engineer\nRequirements: 7+ years with TypeScript, React, Node.js, distributed microservices, AWS, PostgreSQL, CI/CD automation, system design, and mentoring engineers to improve reliability and p99 latency.",
  },
  {
    label: "AI / Data Lead",
    jd: "Lead AI & Data Engineer\nRequirements: Production experience with Python, SQL, PyTorch or TensorFlow, LLM orchestration, RAG pipelines, Airflow/Spark ETL, Snowflake or BigQuery, A/B experimentation, and MLOps observability.",
  },
  {
    label: "Product Manager",
    jd: "Senior Product Manager\nRequirements: 5+ years leading cross-functional B2B/SaaS product roadmaps, OKRs, PRDs, user research, funnel analytics, SQL/experimentation, stakeholder alignment, and go-to-market launches.",
  },
];

export const SAMPLE_RESUME_CONTENT = `Alex Mercer
Senior Staff Software Engineer & Cloud Architect
Email: alex.mercer@techlead.dev | Phone: +1 (555) 234-5678 | LinkedIn: linkedin.com/in/alexmercer-tech

PROFESSIONAL SUMMARY
Senior Staff Engineer with 8+ years of experience architecting distributed cloud systems, modern web applications, and high-throughput microservices. Proven track record leading engineering teams of 12+ developers, scaling infrastructure to 5M+ daily active users, and reducing AWS latency by 42%.

TECHNICAL SKILLS
Languages & Frameworks: TypeScript, JavaScript (ES6+), React 18, Next.js, Node.js, Express, Python, GraphQL, REST APIs
Cloud & DevOps: AWS (EC2, Lambda, S3, ECS, CloudFront), Docker, Kubernetes, Terraform, CI/CD (GitHub Actions)
Databases & Storage: PostgreSQL, Redis, MongoDB, DynamoDB
Architecture: Microservices, Event-Driven Architecture, System Design, High Availability, Web Security

WORK EXPERIENCE
Lead Systems Architect | CloudScale Tech (2021 - Present)
• Spearheaded redesign of core transaction processing engine using Node.js and Redis, reducing p99 latency from 450ms to 85ms across 10M daily transactions.
• Directed team of 10 engineers in migrating legacy monolith to AWS containerized microservices (ECS/Docker), cutting infrastructure cloud expenditure by $180,000 annually.
• Implemented automated CI/CD deployment pipelines with GitHub Actions and Terraform, accelerating release velocity from bi-weekly to 5+ daily deployments with zero downtime.

Senior Full Stack Engineer | Apex Financial Software (2018 - 2021)
• Engineered real-time financial analytics dashboard in React, TypeScript, and WebSockets, handling live data streams for 200,000+ active enterprise users.
• Designed OAuth2 authentication framework and role-based access controls (RBAC) ensuring SOC2 Type II compliance.
• Mentored 6 junior/mid-level developers, establishing engineering best practices, unit testing coverage standards (Jest 90%+), and code review guidelines.

EDUCATION & CERTIFICATIONS
B.S. in Computer Science | University of California, Berkeley (2018)
AWS Certified Solutions Architect – Associate (2022)`;

export const SAMPLE_JOB_DESCRIPTION =
  "We are seeking a Lead / Senior Staff Software Engineer to lead the architecture of our cloud-native web platform. Requirements: 7+ years of experience with React, TypeScript, Node.js, distributed microservices, AWS cloud architecture, and PostgreSQL. Must have experience mentoring developers, driving CI/CD automation, and improving system scalability and latency.";

export const SAMPLE_LINKEDIN_URL = "https://linkedin.com/in/alexmercer-tech";

export const SAMPLE_LINKEDIN_DATA =
  "Headline: Senior Staff Software Engineer & Cloud Architect | Distributed Systems & AWS\nAbout: 8+ years architecting microservices and leading platform teams. Scaled systems to 5M+ daily active users.";

export function createSampleResumeFile(): File {
  return new File(
    [SAMPLE_RESUME_CONTENT],
    "Alex_Mercer_Senior_Software_Engineer_Resume.txt",
    { type: "text/plain" }
  );
}
