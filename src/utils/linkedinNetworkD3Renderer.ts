import * as d3 from "d3";
import {
  CIRCLE_CONFIG,
  ContactNode,
  NetworkLink,
} from "./linkedinNetworkBuilder";

export interface MountLinkedInNetworkGraphOptions {
  svgEl: SVGSVGElement;
  containerEl: HTMLDivElement;
  nodes: ContactNode[];
  links: NetworkLink[];
  height: number;
  isFullscreen: boolean;
  targetRole: string;
  isDark: boolean;
  onTooltipChange: (
    tooltip: { contact: ContactNode; x: number; y: number } | null
  ) => void;
  onSelectContact: (contact: ContactNode | null) => void;
}

export interface MountedNetworkGraphHandle {
  simulation: d3.Simulation<ContactNode, NetworkLink>;
  zoom: d3.ZoomBehavior<SVGSVGElement, unknown>;
  cleanup: () => void;
}

function getLinkStrokeWidth(d: NetworkLink): number {
  if (d.type === "candidate-circle") return 2;
  if (d.type === "mutual-referral") return 1.8;
  return 1.2;
}

function getLinkStrokeColor(d: NetworkLink, isDark: boolean): string {
  if (d.type === "candidate-circle") {
    return isDark ? "rgba(139, 92, 246, 0.45)" : "rgba(109, 40, 217, 0.4)";
  }
  if (d.type === "mutual-referral") {
    return isDark ? "rgba(192, 132, 252, 0.35)" : "rgba(147, 51, 234, 0.35)";
  }
  return isDark ? "rgba(161, 161, 170, 0.25)" : "rgba(113, 113, 122, 0.25)";
}

export function mountLinkedInNetworkGraph({
  svgEl,
  containerEl,
  nodes,
  links,
  height,
  isFullscreen,
  targetRole,
  isDark,
  onTooltipChange,
  onSelectContact,
}: MountLinkedInNetworkGraphOptions): MountedNetworkGraphHandle {
  const svg = d3.select(svgEl);
  const rect = containerEl.getBoundingClientRect();
  const width = Math.max(320, rect.width || 800);
  const graphHeight = Math.max(
    320,
    isFullscreen ? window.innerHeight - 200 : height
  );

  svg.attr("viewBox", `0 0 ${width} ${graphHeight}`);
  svg.selectAll("*").remove();

  const g = svg.append("g").attr("class", "network-root");

  const zoom = d3
    .zoom<SVGSVGElement, unknown>()
    .scaleExtent([0.3, 3])
    .on("zoom", (event) => {
      g.attr("transform", event.transform);
    });

  svg.call(zoom);

  const simNodes: ContactNode[] = nodes.map((d) => ({ ...d }));
  const simLinks: NetworkLink[] = links.map((d) => ({ ...d }));

  const simulation = d3
    .forceSimulation<ContactNode, NetworkLink>(simNodes)
    .force(
      "link",
      d3
        .forceLink<ContactNode, NetworkLink>(simLinks)
        .id((d) => d.id)
        .distance((d) => {
          if (d.type === "candidate-circle") return 110;
          if (d.type === "circle-contact") return 75;
          return 85;
        })
        .strength(0.45)
    )
    .force(
      "charge",
      d3
        .forceManyBody<ContactNode>()
        .strength((d) => (d.isCandidate ? -550 : d.isCircleHub ? -380 : -140))
        .distanceMax(380)
    )
    .force("center", d3.forceCenter(width / 2, graphHeight / 2))
    .force(
      "collide",
      d3
        .forceCollide<ContactNode>()
        .radius((d) => d.radius + 15)
        .iterations(2)
    )
    .force("x", d3.forceX(width / 2).strength(0.045))
    .force("y", d3.forceY(graphHeight / 2).strength(0.045));

  const linkGroup = g.append("g").attr("class", "net-links");
  const link = linkGroup
    .selectAll<SVGLineElement, NetworkLink>("line")
    .data(simLinks)
    .join("line")
    .attr("stroke", (d) => getLinkStrokeColor(d, isDark))
    .attr("stroke-width", getLinkStrokeWidth)
    .attr("stroke-dasharray", (d) =>
      d.type === "mutual-referral" ? "3,3" : "none"
    )
    .attr("stroke-opacity", 0.7);

  const nodeGroup = g.append("g").attr("class", "net-nodes");
  const node = nodeGroup
    .selectAll<SVGGElement, ContactNode>("g")
    .data(simNodes)
    .join("g")
    .attr("class", "cursor-pointer select-none")
    .call(
      d3
        .drag<SVGGElement, ContactNode>()
        .on("start", (event, d) => {
          if (!event.active) simulation.alphaTarget(0.3).restart();
          d.fx = d.x;
          d.fy = d.y;
        })
        .on("drag", (event, d) => {
          d.fx = event.x;
          d.fy = event.y;
        })
        .on("end", (event, d) => {
          if (!event.active) simulation.alphaTarget(0);
          d.fx = null;
          d.fy = null;
        })
    );

  // Outer halo ring
  node
    .append("circle")
    .attr("r", (d) => d.radius + 4)
    .attr("fill", "none")
    .attr("stroke", (d) => {
      if (d.isCandidate) return isDark ? "#c084fc" : "#4c1d95";
      if (d.isCircleHub) return CIRCLE_CONFIG[d.circle]?.color || "#7e22ce";
      return d.degree === "1st"
        ? isDark
          ? "#a855f7"
          : "#4c1d95"
        : isDark
        ? "#d8b4fe"
        : "#a855f7";
    })
    .attr("stroke-width", 1.4)
    .attr("stroke-opacity", 0.5)
    .attr("stroke-dasharray", (d) => (d.degree === "2nd" ? "2,2" : "none"));

  // Core node circle
  node
    .append("circle")
    .attr("r", (d) => d.radius)
    .attr("fill", (d) => {
      if (d.isCandidate) return "#4c1d95";
      if (d.isCircleHub) return isDark ? "#09090b" : "#18181b";
      return isDark ? "#18181b" : "#ffffff";
    })
    .attr("stroke", (d) => {
      if (d.isCandidate) return isDark ? "#e9d5ff" : "#4c1d95";
      if (d.isCircleHub) return CIRCLE_CONFIG[d.circle]?.color || "#7e22ce";
      return d.degree === "1st"
        ? isDark
          ? "#a855f7"
          : "#4c1d95"
        : isDark
        ? "#c084fc"
        : "#7e22ce";
    })
    .attr("stroke-width", (d) =>
      d.isCandidate ? 2.8 : d.isCircleHub ? 2.2 : 1.8
    );

  // Initials / glyph
  node
    .append("text")
    .attr("dy", "0.35em")
    .attr("text-anchor", "middle")
    .text((d) => {
      if (d.isCandidate) return "YOU";
      if (d.isCircleHub) return "●";
      return d.name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .slice(0, 2);
    })
    .attr("fill", (d) => {
      if (d.isCandidate) return "#ffffff";
      if (d.isCircleHub) return CIRCLE_CONFIG[d.circle]?.color || "#a855f7";
      return isDark ? "#f4f4f5" : "#18181b";
    })
    .attr("font-size", (d) =>
      d.isCandidate ? "9px" : d.isCircleHub ? "12px" : "8px"
    )
    .attr("font-weight", "800")
    .attr("font-family", "monospace");

  // Primary label
  node
    .append("text")
    .attr("dy", (d) => d.radius + 12)
    .attr("text-anchor", "middle")
    .text((d) => (d.isCandidate ? "Candidate (You)" : d.name))
    .attr("fill", (d) => {
      if (d.isCandidate) return isDark ? "#c084fc" : "#4c1d95";
      if (d.isCircleHub) return isDark ? "#d4d4d8" : "#27272a";
      return isDark ? "#f4f4f5" : "#09090b";
    })
    .attr("font-size", (d) =>
      d.isCandidate ? "11px" : d.isCircleHub ? "10px" : "9px"
    )
    .attr("font-weight", (d) =>
      d.isCandidate || d.isCircleHub ? "700" : "600"
    )
    .style(
      "text-shadow",
      isDark
        ? "0 2px 6px rgba(0,0,0,0.9)"
        : "0 1px 3px rgba(255,255,255,0.95)"
    )
    .style("pointer-events", "none");

  // Subtitle label
  node
    .filter((d) => !d.isCircleHub)
    .append("text")
    .attr("dy", (d) => d.radius + 22)
    .attr("text-anchor", "middle")
    .text((d) => (d.isCandidate ? targetRole : d.company))
    .attr("fill", isDark ? "#a1a1aa" : "#52525b")
    .attr("font-size", "8px")
    .attr("font-weight", "500")
    .style("pointer-events", "none");

  node
    .on("mouseenter", (event, d) => {
      const currentRect = containerEl.getBoundingClientRect();
      if (!d.isCircleHub) {
        onTooltipChange({
          contact: d,
          x: event.clientX - currentRect.left,
          y: event.clientY - currentRect.top,
        });
      }

      const connSet = new Set(d.connections);
      connSet.add(d.id);

      node.attr("opacity", (n) => (connSet.has(n.id) ? 1 : 0.16));
      link.attr("stroke-opacity", (l) => {
        const s = (l.source as ContactNode).id;
        const t = (l.target as ContactNode).id;
        return s === d.id || t === d.id ? 1 : 0.06;
      });
      link.attr("stroke-width", (l) => {
        const s = (l.source as ContactNode).id;
        const t = (l.target as ContactNode).id;
        return s === d.id || t === d.id ? 2.5 : 1;
      });
    })
    .on("mousemove", (event, d) => {
      if (d.isCircleHub) return;
      const currentRect = containerEl.getBoundingClientRect();
      onTooltipChange({
        contact: d,
        x: event.clientX - currentRect.left,
        y: event.clientY - currentRect.top,
      });
    })
    .on("mouseleave", () => {
      onTooltipChange(null);
      node.attr("opacity", 1);
      link
        .attr("stroke-opacity", 0.7)
        .attr("stroke-width", getLinkStrokeWidth);
    })
    .on("click", (event, d) => {
      event.stopPropagation();
      if (!d.isCircleHub) {
        onSelectContact(d);
      }
    });

  svg.on("click", () => {
    onSelectContact(null);
  });

  simulation.on("tick", () => {
    link
      .attr("x1", (d) => (d.source as ContactNode).x || 0)
      .attr("y1", (d) => (d.source as ContactNode).y || 0)
      .attr("x2", (d) => (d.target as ContactNode).x || 0)
      .attr("y2", (d) => (d.target as ContactNode).y || 0);

    node.attr("transform", (d) => `translate(${d.x || 0},${d.y || 0})`);
  });

  return {
    simulation,
    zoom,
    cleanup: () => {
      simulation.stop();
    },
  };
}

export function updateNetworkFilterOpacity(
  svgEl: SVGSVGElement,
  activeNodeIds: Set<string>
): void {
  const svg = d3.select(svgEl);

  svg
    .selectAll<SVGGElement, ContactNode>(".net-nodes g")
    .transition()
    .duration(200)
    .style("opacity", (d) => {
      if (activeNodeIds.size === 0) return 1;
      return activeNodeIds.has(d.id) ? 1 : 0.14;
    });

  svg
    .selectAll<SVGLineElement, NetworkLink>(".net-links line")
    .transition()
    .duration(200)
    .style("opacity", (l) => {
      const s = typeof l.source === "string" ? l.source : l.source.id;
      const t = typeof l.target === "string" ? l.target : l.target.id;
      return activeNodeIds.has(s) && activeNodeIds.has(t) ? 0.7 : 0.06;
    });
}
