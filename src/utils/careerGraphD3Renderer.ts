import * as d3 from "d3";

export interface AlternativeRole {
  role: string;
  match: number;
  reasoning?: string;
}

export interface CareerTimelineItem {
  role: string;
  company: string;
  duration: string;
  highlights: string[];
}

export interface CareerTrajectoryItem {
  title: string;
  timeline: string;
  requiredSkills: string[];
  requiredCertifications: string[];
}

export interface CareerGraphNode {
  id: string;
  name: string;
  type: "past" | "current" | "primary" | "pivot" | "future";
  subtitle?: string;
  match?: number;
  skills?: string[];
  duration?: string;
  x?: number;
  y?: number;
}

export interface CareerGraphLink {
  source: string;
  target: string;
  label?: string;
}

export interface CareerGraphDataInput {
  currentRole?: string;
  topRole: string;
  confidence: number;
  alternatives?: AlternativeRole[];
  careerTimeline?: CareerTimelineItem[];
  careerTrajectories?: CareerTrajectoryItem[];
}

/**
 * Normalizes a decimal (0..1) or percentage (0..100) score into a bounded 0..100 integer.
 */
export function normalizeMatchPercent(raw: unknown): number {
  const numeric = typeof raw === "number" ? raw : Number(raw);
  if (!Number.isFinite(numeric)) return 0;
  const scaled = numeric > 1 ? numeric : numeric * 100;
  return Math.max(0, Math.min(100, Math.round(scaled)));
}

function truncateLabel(text: string, maxLength: number, slicedLength: number): string {
  const safe = String(text ?? "");
  return safe.length > maxLength ? `${safe.substring(0, slicedLength)}...` : safe;
}

export function buildCareerGraphData({
  currentRole,
  topRole,
  confidence,
  alternatives = [],
  careerTimeline = [],
  careerTrajectories = [],
}: CareerGraphDataInput): { nodes: CareerGraphNode[]; links: CareerGraphLink[] } {
  const nodes: CareerGraphNode[] = [];
  const links: CareerGraphLink[] = [];
  const safeTimeline = Array.isArray(careerTimeline) ? careerTimeline : [];
  const safeAlternatives = Array.isArray(alternatives) ? alternatives : [];
  const safeTrajectories = Array.isArray(careerTrajectories) ? careerTrajectories : [];

  safeTimeline.forEach((item, idx) => {
    if (!item) return;
    const nodeId = `past_${idx}`;
    nodes.push({
      id: nodeId,
      name: item.role || "Previous Role",
      type: "past",
      subtitle: item.company,
      duration: item.duration,
      skills: Array.isArray(item.highlights) ? item.highlights.slice(0, 3) : undefined,
    });

    if (idx > 0) {
      links.push({
        source: `past_${idx - 1}`,
        target: nodeId,
        label: "Advanced to",
      });
    }
  });

  const currentId = "node_current";
  const lastPastId =
    safeTimeline.length > 0 ? `past_${safeTimeline.length - 1}` : null;

  nodes.push({
    id: currentId,
    name: currentRole || safeTimeline[0]?.role || "Current Candidate Profile",
    type: "current",
    subtitle: "Current Career Stage",
    match: 100,
  });

  if (lastPastId) {
    links.push({
      source: lastPastId,
      target: currentId,
      label: "Current Level",
    });
  }

  const primaryId = "node_primary";
  const primaryMatch = normalizeMatchPercent(confidence);
  nodes.push({
    id: primaryId,
    name: topRole || "Recommended Role",
    type: "primary",
    subtitle: "Recommended Primary Trajectory",
    match: primaryMatch,
  });

  links.push({
    source: currentId,
    target: primaryId,
    label: `${primaryMatch}% Match`,
  });

  safeAlternatives.forEach((alt, idx) => {
    if (!alt) return;
    const altId = `pivot_${idx}`;
    const altMatch = normalizeMatchPercent(alt.match);
    nodes.push({
      id: altId,
      name: alt.role || "Alternative Role",
      type: "pivot",
      subtitle: alt.reasoning || "Strategic Career Pivot",
      match: altMatch,
    });

    links.push({
      source: currentId,
      target: altId,
      label: `${altMatch}% Match`,
    });
  });

  safeTrajectories.forEach((traj, idx) => {
    if (!traj) return;
    const futureId = `future_${idx}`;
    nodes.push({
      id: futureId,
      name: traj.title || "Future Role",
      type: "future",
      subtitle: traj.timeline || "Next Horizon",
      skills: Array.isArray(traj.requiredSkills) ? traj.requiredSkills : undefined,
    });

    links.push({
      source: primaryId,
      target: futureId,
      label: traj.timeline || "Next Horizon",
    });
  });

  return { nodes, links };
}

function getNodeVisualStyle(type: CareerGraphNode["type"], isDark: boolean) {
  switch (type) {
    case "primary":
      return {
        radius: 32,
        strokeColor: isDark ? "#a855f7" : "#4c1d95",
        fillColor: "#4c1d95",
        textColor: "#ffffff",
      };
    case "pivot":
      return {
        radius: 26,
        strokeColor: isDark ? "#c084fc" : "#7e22ce",
        fillColor: isDark ? "#2e1065" : "#f3e8ff",
        textColor: isDark ? "#f3e8ff" : "#581c87",
      };
    case "current":
      return {
        radius: 28,
        strokeColor: isDark ? "#f4f4f5" : "#09090b",
        fillColor: "#09090b",
        textColor: "#ffffff",
      };
    case "future":
      return {
        radius: 24,
        strokeColor: isDark ? "#d8b4fe" : "#7e22ce",
        fillColor: isDark ? "#1e1b2e" : "#faf5ff",
        textColor: isDark ? "#f4f4f5" : "#581c87",
      };
    case "past":
    default:
      return {
        radius: 24,
        strokeColor: isDark ? "#a855f7" : "#4c1d95",
        fillColor: isDark ? "#18181b" : "#f4f4f5",
        textColor: isDark ? "#ffffff" : "#09090b",
      };
  }
}

export interface RenderCareerGraphOptions {
  svgEl: SVGSVGElement;
  containerEl: HTMLDivElement;
  data: CareerGraphDataInput;
  isDark: boolean;
  gradientId: string;
  onSelectNode: (node: CareerGraphNode) => void;
}

export function renderCareerTrajectoryGraph({
  svgEl,
  containerEl,
  data,
  isDark,
  gradientId,
  onSelectNode,
}: RenderCareerGraphOptions): () => void {
  const width = containerEl.clientWidth || 900;
  const height = 460;

  const svgRoot = d3.select(svgEl);
  svgRoot.selectAll("*").remove();

  const { nodes, links } = buildCareerGraphData(data);

  const layers: Record<string, CareerGraphNode[]> = {
    past: nodes.filter((n) => n.type === "past"),
    current: nodes.filter((n) => n.type === "current"),
    target: nodes.filter((n) => n.type === "primary" || n.type === "pivot"),
    future: nodes.filter((n) => n.type === "future"),
  };

  const layerKeys = ["past", "current", "target", "future"].filter(
    (k) => layers[k].length > 0
  );

  const xStep = width / (layerKeys.length + 1);
  layerKeys.forEach((key, lIdx) => {
    const layerNodes = layers[key];
    const x = xStep * (lIdx + 1);
    const yStep = height / (layerNodes.length + 1);
    layerNodes.forEach((node, nIdx) => {
      node.x = x;
      node.y = yStep * (nIdx + 1);
    });
  });

  const svg = svgRoot
    .attr("viewBox", `0 0 ${width} ${height}`)
    .attr("width", "100%")
    .attr("height", height);

  const g = svg.append("g");

  const zoom = d3
    .zoom<SVGSVGElement, unknown>()
    .scaleExtent([0.5, 2.5])
    .on("zoom", (event) => {
      g.attr("transform", event.transform);
    });

  svg.call(zoom);

  const defs = svg.append("defs");
  const linkGradient = defs
    .append("linearGradient")
    .attr("id", gradientId)
    .attr("gradientUnits", "userSpaceOnUse");

  linkGradient
    .append("stop")
    .attr("offset", "0%")
    .attr("stop-color", isDark ? "#7e22ce" : "#4c1d95");
  linkGradient
    .append("stop")
    .attr("offset", "100%")
    .attr("stop-color", isDark ? "#c084fc" : "#7e22ce");

  const nodeMap = new Map<string, CareerGraphNode>();
  nodes.forEach((n) => nodeMap.set(n.id, n));

  const linkGroup = g.append("g").attr("class", "links");
  links.forEach((link) => {
    const sourceNode = nodeMap.get(link.source);
    const targetNode = nodeMap.get(link.target);

    if (
      !sourceNode ||
      !targetNode ||
      sourceNode.x === undefined ||
      sourceNode.y === undefined ||
      targetNode.x === undefined ||
      targetNode.y === undefined
    ) {
      return;
    }

    const pathData = d3.path();
    pathData.moveTo(sourceNode.x, sourceNode.y);
    const dx = targetNode.x - sourceNode.x;
    pathData.bezierCurveTo(
      sourceNode.x + dx * 0.5,
      sourceNode.y,
      sourceNode.x + dx * 0.5,
      targetNode.y,
      targetNode.x,
      targetNode.y
    );

    linkGroup
      .append("path")
      .attr("d", pathData.toString())
      .attr("fill", "none")
      .attr("stroke", `url(#${gradientId})`)
      .attr("stroke-width", 2.2)
      .attr("stroke-opacity", isDark ? 0.55 : 0.45)
      .attr("stroke-dasharray", targetNode.type === "pivot" ? "4,4" : "none");

    if (link.label) {
      const midX = (sourceNode.x + targetNode.x) / 2;
      const midY = (sourceNode.y + targetNode.y) / 2 - 8;

      const badge = linkGroup
        .append("g")
        .attr("transform", `translate(${midX}, ${midY})`);

      badge
        .append("rect")
        .attr("x", -34)
        .attr("y", -9)
        .attr("width", 68)
        .attr("height", 16)
        .attr("rx", 6)
        .attr("fill", isDark ? "#111116" : "#ffffff")
        .attr("stroke", isDark ? "#27272a" : "#e4e4e7")
        .attr("stroke-width", 1);

      badge
        .append("text")
        .attr("text-anchor", "middle")
        .attr("dy", "3")
        .attr("fill", isDark ? "#a1a1aa" : "#52525b")
        .attr("font-size", "9px")
        .attr("font-weight", "700")
        .text(link.label);
    }
  });

  const nodeGroup = g
    .append("g")
    .attr("class", "nodes")
    .selectAll("g")
    .data(nodes)
    .enter()
    .append("g")
    .attr("transform", (d) => `translate(${d.x || 0}, ${d.y || 0})`)
    .attr("class", "cursor-pointer focus:outline-none")
    .attr("role", "button")
    .attr("tabindex", "0")
    .attr("aria-label", (d) =>
      d.match !== undefined ? `${d.name}, ${d.match}% match` : d.name
    )
    .on("click", (_event, d) => onSelectNode(d))
    .on("keydown", (event: KeyboardEvent, d) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        onSelectNode(d);
      }
    });

  nodeGroup.each(function (d) {
    const nodeElem = d3.select(this);
    const { radius, strokeColor, fillColor, textColor } = getNodeVisualStyle(
      d.type,
      isDark
    );

    nodeElem
      .append("circle")
      .attr("r", radius)
      .attr("fill", fillColor)
      .attr("stroke", strokeColor)
      .attr("stroke-width", 2.2);

    if (d.match !== undefined) {
      nodeElem
        .append("text")
        .attr("text-anchor", "middle")
        .attr("dy", "4")
        .attr("fill", textColor)
        .attr("font-size", d.type === "primary" ? "12px" : "10px")
        .attr("font-weight", "800")
        .text(`${d.match}%`);
    } else {
      nodeElem.append("circle").attr("r", 4.5).attr("fill", strokeColor);
    }

    const labelGroup = nodeElem
      .append("g")
      .attr("transform", `translate(0, ${radius + 18})`);

    labelGroup
      .append("text")
      .attr("text-anchor", "middle")
      .attr("fill", isDark ? "#f4f4f5" : "#09090b")
      .attr("font-size", d.type === "primary" ? "12px" : "11px")
      .attr("font-weight", "700")
      .text(truncateLabel(d.name, 22, 20));

    if (d.subtitle) {
      labelGroup
        .append("text")
        .attr("text-anchor", "middle")
        .attr("dy", "14")
        .attr("fill", isDark ? "#a1a1aa" : "#52525b")
        .attr("font-size", "9.5px")
        .attr("font-weight", "500")
        .text(truncateLabel(d.subtitle, 26, 24));
    }
  });

  return () => {
    svg.on(".zoom", null);
  };
}
