export type SkillCategory =
  | "cloud-infra"
  | "frontend"
  | "backend"
  | "data-ai"
  | "architecture"
  | "leadership"
  | "general";

export const CATEGORY_CONFIG: Record<
  SkillCategory,
  {
    label: string;
    color: string;
    glowColor: string;
    hubRadius: number;
    description: string;
  }
> = {
  "cloud-infra": {
    label: "Cloud & Infrastructure",
    color: "#7e22ce",
    glowColor: "rgba(126, 34, 206, 0.35)",
    hubRadius: 28,
    description: "Cloud platforms, container orchestration & scalable infrastructure",
  },
  backend: {
    label: "Backend & Systems",
    color: "#a855f7",
    glowColor: "rgba(168, 85, 247, 0.35)",
    hubRadius: 28,
    description: "Server runtimes, APIs, microservices & backend frameworks",
  },
  frontend: {
    label: "Frontend & UI",
    color: "#a855f7",
    glowColor: "rgba(168, 85, 247, 0.35)",
    hubRadius: 28,
    description: "Client architecture, reactive UI, state & performance",
  },
  "data-ai": {
    label: "Data, Databases & AI",
    color: "#4c1d95",
    glowColor: "rgba(76, 29, 149, 0.35)",
    hubRadius: 28,
    description: "Relational/NoSQL databases, messaging, pipelines & ML/AI",
  },
  architecture: {
    label: "Systems Architecture",
    color: "#7e22ce",
    glowColor: "rgba(126, 34, 206, 0.35)",
    hubRadius: 26,
    description: "Distributed systems, design patterns, high-throughput & reliability",
  },
  leadership: {
    label: "Leadership & Strategy",
    color: "#4c1d95",
    glowColor: "rgba(76, 29, 149, 0.35)",
    hubRadius: 26,
    description: "Executive engineering stewardship, team mentorship & roadmap",
  },
  general: {
    label: "Core Competencies",
    color: "#71717a",
    glowColor: "rgba(113, 113, 122, 0.3)",
    hubRadius: 24,
    description: "Foundational software engineering methodologies",
  },
};

export const TECH_RELATIONSHIPS: Array<[string, string, string]> = [
  ["AWS", "Kubernetes", "Cloud Orchestration"],
  ["AWS", "Docker", "Containerization"],
  ["AWS", "Terraform", "Infrastructure as Code"],
  ["AWS", "Serverless", "Event Architecture"],
  ["Kubernetes", "Docker", "Runtime Container"],
  ["Kubernetes", "Microservices", "Service Mesh"],
  ["Kubernetes", "CI/CD", "Automated Deployments"],
  ["Docker", "CI/CD", "Build Pipeline"],
  ["GCP", "Kubernetes", "GKE Ecosystem"],
  ["Terraform", "Cloud Architecture", "Provisioning"],
  ["Linux", "Docker", "Host Environment"],
  ["Node.js", "TypeScript", "Typed Backend"],
  ["Node.js", "Express", "REST Framework"],
  ["Node.js", "FastAPI", "API Microservices"],
  ["Node.js", "PostgreSQL", "Data Persistence"],
  ["Node.js", "Redis", "Distributed Cache"],
  ["Python", "Machine Learning", "AI Pipeline"],
  ["Python", "FastAPI", "Async APIs"],
  ["Python", "Spark", "Data Processing"],
  ["Go", "Microservices", "Concurrent Services"],
  ["Go", "Kubernetes", "Cloud Native Tooling"],
  ["Java", "Spring Boot", "Enterprise Backend"],
  ["REST APIs", "gRPC", "API Protocols"],
  ["Microservices", "Distributed Systems", "Architecture Pattern"],
  ["Microservices", "Event-Driven", "Asynchronous Messaging"],
  ["Distributed Systems", "High-Throughput", "Performance Scaling"],
  ["TypeScript", "React", "Typed Components"],
  ["React", "Next.js", "Full-Stack React"],
  ["React", "Tailwind", "Design Systems"],
  ["React", "Redux", "Global State"],
  ["React", "GraphQL", "Data Querying"],
  ["TypeScript", "Node.js", "Full-Stack TS"],
  ["UI/UX", "React", "Component Systems"],
  ["PostgreSQL", "Redis", "Persistence & Caching"],
  ["Kafka", "Event-Driven", "Message Streaming"],
  ["Kafka", "Microservices", "Event Bus"],
  ["Kafka", "Distributed Systems", "Stream Processing"],
  ["MongoDB", "Node.js", "Document Store"],
  ["Elasticsearch", "Distributed Systems", "Search Engine"],
  ["Snowflake", "Data Engineering", "Data Warehouse"],
  ["Machine Learning", "Python", "Model Training"],
  ["Vector DB", "LLM", "Embedding Search"],
  ["LLM", "Generative AI", "Language Models"],
  ["Agile/Scrum", "Team Stewardship", "Sprint Cadence"],
  ["Technical Strategy", "System Design", "Architecture Roadmap"],
  ["Mentorship", "Team Stewardship", "Engineering Culture"],
  ["Cross-Functional Leadership", "Technical Strategy", "Stakeholder Alignment"],
  ["Budget Management", "Technical Strategy", "Resource Allocation"],
];

export function classifySkill(name: string): SkillCategory {
  const lower = (typeof name === "string" ? name : "").toLowerCase();

  if (
    lower.includes("aws") ||
    lower.includes("cloud") ||
    lower.includes("kubernetes") ||
    lower.includes("docker") ||
    lower.includes("terraform") ||
    lower.includes("ci/cd") ||
    lower.includes("azure") ||
    lower.includes("gcp") ||
    lower.includes("devops") ||
    lower.includes("serverless") ||
    lower.includes("helm") ||
    lower.includes("prometheus") ||
    lower.includes("linux")
  ) {
    return "cloud-infra";
  }

  if (
    lower.includes("react") ||
    lower.includes("frontend") ||
    lower.includes("vue") ||
    lower.includes("angular") ||
    lower.includes("next.js") ||
    lower.includes("tailwind") ||
    lower.includes("css") ||
    lower.includes("html") ||
    lower.includes("ui/ux") ||
    lower.includes("redux") ||
    lower.includes("web")
  ) {
    return "frontend";
  }

  if (
    lower.includes("sql") ||
    lower.includes("postgres") ||
    lower.includes("redis") ||
    lower.includes("database") ||
    lower.includes("kafka") ||
    lower.includes("mongo") ||
    lower.includes("spark") ||
    lower.includes("data") ||
    lower.includes("ai") ||
    lower.includes("machine learning") ||
    lower.includes("snowflake") ||
    lower.includes("vector") ||
    lower.includes("llm") ||
    lower.includes("python")
  ) {
    return "data-ai";
  }

  if (
    lower.includes("distributed") ||
    lower.includes("microservice") ||
    lower.includes("event-driven") ||
    lower.includes("system design") ||
    lower.includes("architecture") ||
    lower.includes("scale") ||
    lower.includes("high-throughput") ||
    lower.includes("rest") ||
    lower.includes("grpc") ||
    lower.includes("performance")
  ) {
    return "architecture";
  }

  if (
    lower.includes("leadership") ||
    lower.includes("mentorship") ||
    lower.includes("agile") ||
    lower.includes("scrum") ||
    lower.includes("budget") ||
    lower.includes("management") ||
    lower.includes("strategy") ||
    lower.includes("stewardship") ||
    lower.includes("stakeholder") ||
    lower.includes("cross-functional")
  ) {
    return "leadership";
  }

  if (
    lower.includes("node") ||
    lower.includes("typescript") ||
    lower.includes("javascript") ||
    lower.includes("golang") ||
    lower.includes("go") ||
    lower.includes("java") ||
    lower.includes("rust") ||
    lower.includes("c++") ||
    lower.includes("api")
  ) {
    return "backend";
  }

  return "general";
}
