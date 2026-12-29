import * as d3 from "d3";
import {
  CATEGORY_CONFIG,
  classifySkill,
  TECH_RELATIONSHIPS,
  type SkillCategory,
} from "./skillGraphTaxonomy";

export { CATEGORY_CONFIG, classifySkill, TECH_RELATIONSHIPS };
export type { SkillCategory };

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

export function buildSkillNetworkGraph(params: {
  foundSkills: string[];
  missingSkills: string[];
  skillGapReport: SkillGapEntry[];
}): {
  nodes: SkillNode[];
  links: SkillLink[];
  categoryCounts: Record<SkillCategory, number>;
} {
  const foundSkills = Array.isArray(params.foundSkills) ? params.foundSkills : [];
  const missingSkills = Array.isArray(params.missingSkills) ? params.missingSkills : [];
  const skillGapReport = Array.isArray(params.skillGapReport) ? params.skillGapReport : [];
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
