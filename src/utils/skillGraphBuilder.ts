import * as d3 from "d3";

export type SkillCategory =
  | "cloud-infra"
  | "frontend"
  | "backend"
  | "data-ai"
  | "architecture"
  | "leadership"
  | "general";

export interface SkillNode extends d3.SimulationNodeDatum {
  id: string;
  name: string;
  category: SkillCategory;
  categoryLabel: string;
  isFound: boolean;
  isMissing: boolean;
  isCategoryHub: boolean;
  importance?: "critical" | "high" | "medium" | "standard";
  radius: number;
  connections: string[];
  description?: string;
  x?: number;
  y?: number;
  fx?: number | null;
  fy?: number | null;
}

export interface SkillLink extends d3.SimulationLinkDatum<SkillNode> {
  source: string | SkillNode;
  target: string | SkillNode;
  value: number;
  type: "category" | "ecosystem" | "gap-bridge";
  label?: string;
}

export interface SkillGapEntry {
  skill: string;
  importance: string;
  reason?: string;
}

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
  const lower = name.toLowerCase();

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

export function buildSkillNetworkGraph(params: {
  foundSkills: string[];
  missingSkills: string[];
  skillGapReport: SkillGapEntry[];
}): {
  nodes: SkillNode[];
  links: SkillLink[];
  categoryCounts: Record<SkillCategory, number>;
} {
  const { foundSkills, missingSkills, skillGapReport } = params;
  const rawNodesMap = new Map<string, SkillNode>();
  const nodeIds = new Set<string>();

  const safeFound = Array.from(new Set(foundSkills.filter(Boolean)));
  const safeMissing = Array.from(new Set(missingSkills.filter(Boolean)));

  const counts: Record<SkillCategory, number> = {
    "cloud-infra": 0,
    backend: 0,
    frontend: 0,
    "data-ai": 0,
    architecture: 0,
    leadership: 0,
    general: 0,
  };

  safeFound.forEach((name) => {
    const category = classifySkill(name);
    counts[category]++;
    const id = name.trim();
    nodeIds.add(id);

    rawNodesMap.set(id, {
      id,
      name,
      category,
      categoryLabel: CATEGORY_CONFIG[category].label,
      isFound: true,
      isMissing: false,
      isCategoryHub: false,
      radius: 16,
      connections: [],
    });
  });

  safeMissing.forEach((name) => {
    const id = name.trim();
    if (nodeIds.has(id)) return;
    nodeIds.add(id);

    const category = classifySkill(name);
    counts[category]++;

    const rep = skillGapReport.find(
      (r) => r.skill.toLowerCase() === name.toLowerCase()
    );
    const imp = rep?.importance?.toLowerCase() || "high";
    const importanceLevel = imp.includes("critical")
      ? "critical"
      : imp.includes("high")
      ? "high"
      : "medium";

    rawNodesMap.set(id, {
      id,
      name,
      category,
      categoryLabel: CATEGORY_CONFIG[category].label,
      isFound: false,
      isMissing: true,
      isCategoryHub: false,
      importance: importanceLevel,
      radius: importanceLevel === "critical" ? 18 : 14,
      connections: [],
      description: rep?.reason,
    });
  });

  Object.entries(counts).forEach(([catKey, count]) => {
    if (count > 0) {
      const cat = catKey as SkillCategory;
      const hubId = `hub-${cat}`;
      nodeIds.add(hubId);

      rawNodesMap.set(hubId, {
        id: hubId,
        name: CATEGORY_CONFIG[cat].label,
        category: cat,
        categoryLabel: CATEGORY_CONFIG[cat].label,
        isFound: false,
        isMissing: false,
        isCategoryHub: true,
        radius: CATEGORY_CONFIG[cat].hubRadius,
        connections: [],
      });
    }
  });

  const linksList: SkillLink[] = [];
  const linkKeys = new Set<string>();

  const addLink = (
    sourceId: string,
    targetId: string,
    value: number,
    type: SkillLink["type"],
    label?: string
  ) => {
    if (!rawNodesMap.has(sourceId) || !rawNodesMap.has(targetId)) return;
    if (sourceId === targetId) return;

    const key1 = `${sourceId}___${targetId}`;
    const key2 = `${targetId}___${sourceId}`;
    if (linkKeys.has(key1) || linkKeys.has(key2)) return;

    linkKeys.add(key1);
    linksList.push({
      source: sourceId,
      target: targetId,
      value,
      type,
      label,
    });

    rawNodesMap.get(sourceId)?.connections.push(targetId);
    rawNodesMap.get(targetId)?.connections.push(sourceId);
  };

  rawNodesMap.forEach((node) => {
    if (!node.isCategoryHub) {
      const hubId = `hub-${node.category}`;
      addLink(hubId, node.id, 1, "category");
    }
  });

  TECH_RELATIONSHIPS.forEach(([techA, techB, relLabel]) => {
    const matchingA = Array.from(rawNodesMap.values()).find(
      (n) => !n.isCategoryHub && n.name.toLowerCase().includes(techA.toLowerCase())
    );
    const matchingB = Array.from(rawNodesMap.values()).find(
      (n) => !n.isCategoryHub && n.name.toLowerCase().includes(techB.toLowerCase())
    );

    if (matchingA && matchingB) {
      const isBridge =
        (matchingA.isFound && matchingB.isMissing) ||
        (matchingA.isMissing && matchingB.isFound);

      addLink(
        matchingA.id,
        matchingB.id,
        2.5,
        isBridge ? "gap-bridge" : "ecosystem",
        relLabel
      );
    }
  });

  const hubs = Array.from(rawNodesMap.values()).filter((n) => n.isCategoryHub);
  for (let i = 0; i < hubs.length; i++) {
    for (let j = i + 1; j < hubs.length; j++) {
      const cat1 = hubs[i].category;
      const cat2 = hubs[j].category;
      const related =
        (cat1 === "backend" && cat2 === "data-ai") ||
        (cat1 === "backend" && cat2 === "architecture") ||
        (cat1 === "cloud-infra" && cat2 === "architecture") ||
        (cat1 === "frontend" && cat2 === "backend") ||
        (cat1 === "leadership" && cat2 === "architecture");

      if (related) {
        addLink(hubs[i].id, hubs[j].id, 1, "category", "Domain Affinity");
      }
    }
  }

  return {
    nodes: Array.from(rawNodesMap.values()),
    links: linksList,
    categoryCounts: counts,
  };
}

export function computeActiveSkillNodeIds(params: {
  nodes: SkillNode[];
  selectedCategory: SkillCategory | "all";
  filterType: "all" | "found" | "missing";
  searchQuery: string;
}): Set<string> {
  const { nodes, selectedCategory, filterType, searchQuery } = params;
  const ids = new Set<string>();

  nodes.forEach((n) => {
    if (n.isCategoryHub) {
      if (selectedCategory === "all" || n.category === selectedCategory) {
        ids.add(n.id);
      }
      return;
    }

    if (selectedCategory !== "all" && n.category !== selectedCategory) return;
    if (filterType === "found" && !n.isFound) return;
    if (filterType === "missing" && !n.isMissing) return;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      if (!n.name.toLowerCase().includes(q)) return;
    }

    ids.add(n.id);
  });

  return ids;
}
