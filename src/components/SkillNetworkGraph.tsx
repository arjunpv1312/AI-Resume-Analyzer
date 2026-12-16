import React, { useEffect, useRef, useState, useMemo } from "react";
import * as d3 from "d3";
import {
  buildSkillNetworkGraph,
  CATEGORY_CONFIG,
  computeActiveSkillNodeIds,
  SkillCategory,
  SkillGapEntry,
  SkillLink,
  SkillNode,
} from "../utils/skillGraphBuilder";
import {
  SkillNetworkHeaderAndFilters,
  SkillNetworkLegend,
  SkillNetworkTooltip,
  SkillNodeInspectorDrawer,
} from "./SkillNetworkOverlays";

export type { SkillCategory, SkillNode, SkillLink };
export { CATEGORY_CONFIG };

export interface SkillNetworkGraphProps {
  foundSkills: string[];
  missingSkills?: string[];
  skillGapReport?: SkillGapEntry[];
  onSkillClick?: (skillName: string) => void;
  className?: string;
  height?: number;
  standalone?: boolean;
}

export const SkillNetworkGraph: React.FC<SkillNetworkGraphProps> = ({
  foundSkills,
  missingSkills = [],
  skillGapReport = [],
  onSkillClick,
  className = "",
  height = 560,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const [selectedCategory, setSelectedCategory] = useState<
    SkillCategory | "all"
  >("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState<"all" | "found" | "missing">(
    "all"
  );
  const [selectedNode, setSelectedNode] = useState<SkillNode | null>(null);
  const [isPhysicsActive, setIsPhysicsActive] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [isDark, setIsDark] = useState(() => {
    if (typeof document === "undefined") return false;
    const t = document.documentElement.getAttribute("data-theme");
    return (
      t === "figma-dark" ||
      t === "quantum-5026" ||
      document.documentElement.classList.contains("dark")
    );
  });

  useEffect(() => {
    const syncTheme = () => {
      const t = document.documentElement.getAttribute("data-theme");
      setIsDark(
        t === "figma-dark" ||
          t === "quantum-5026" ||
          document.documentElement.classList.contains("dark")
      );
    };
    syncTheme();
    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme", "class"],
    });
    return () => observer.disconnect();
  }, []);

  const [tooltipData, setTooltipData] = useState<{
    node: SkillNode;
    x: number;
    y: number;
  } | null>(null);

  const { nodes, links, categoryCounts } = useMemo(
    () =>
      buildSkillNetworkGraph({
        foundSkills,
        missingSkills,
        skillGapReport,
      }),
    [foundSkills, missingSkills, skillGapReport]
  );

  const activeNodeIds = useMemo(
    () =>
      computeActiveSkillNodeIds({
        nodes,
        selectedCategory,
        filterType,
        searchQuery,
      }),
    [nodes, selectedCategory, filterType, searchQuery]
  );

  const simulationRef = useRef<d3.Simulation<SkillNode, SkillLink> | null>(
    null
  );
  const zoomBehaviorRef = useRef<d3.ZoomBehavior<
    SVGSVGElement,
    unknown
  > | null>(null);

  useEffect(() => {
    if (!svgRef.current || !containerRef.current || nodes.length === 0) return;

    const svg = d3.select(svgRef.current);
    const rect = containerRef.current.getBoundingClientRect();
    const width = rect.width || 800;
    const graphHeight = isFullscreen ? window.innerHeight - 180 : height;

    svg.attr("viewBox", `0 0 ${width} ${graphHeight}`);
    svg.selectAll("*").remove();

    const g = svg.append("g").attr("class", "graph-root");

    const zoom = d3
      .zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.3, 3])
      .on("zoom", (event) => {
        g.attr("transform", event.transform);
      });

    svg.call(zoom);
    zoomBehaviorRef.current = zoom;

    const simNodes: SkillNode[] = nodes.map((d) => ({ ...d }));
    const simLinks: SkillLink[] = links.map((d) => ({ ...d }));

    const simulation = d3
      .forceSimulation<SkillNode, SkillLink>(simNodes)
      .force(
        "link",
        d3
          .forceLink<SkillNode, SkillLink>(simLinks)
          .id((d) => d.id)
          .distance((d) => {
            if (d.type === "category") return 80;
            if (d.type === "gap-bridge") return 95;
            return 75;
          })
          .strength(0.4)
      )
      .force(
        "charge",
        d3
          .forceManyBody<SkillNode>()
          .strength((d) => (d.isCategoryHub ? -420 : -160))
          .distanceMax(380)
      )
      .force("center", d3.forceCenter(width / 2, graphHeight / 2))
      .force(
        "collide",
        d3
          .forceCollide<SkillNode>()
          .radius((d) => d.radius + 14)
          .iterations(2)
      )
      .force("x", d3.forceX(width / 2).strength(0.045))
      .force("y", d3.forceY(graphHeight / 2).strength(0.045));

    simulationRef.current = simulation;

    const linkGroup = g.append("g").attr("class", "links-layer");

    const link = linkGroup
      .selectAll<SVGLineElement, SkillLink>("line")
      .data(simLinks)
      .join("line")
      .attr("stroke", (d) => {
        if (d.type === "gap-bridge") return isDark ? "#fb7185" : "#e11d48";
        if (d.type === "category")
          return isDark
            ? "rgba(161, 161, 170, 0.22)"
            : "rgba(113, 113, 122, 0.25)";
        return isDark ? "rgba(168, 85, 247, 0.45)" : "rgba(109, 40, 217, 0.4)";
      })
      .attr("stroke-width", (d) =>
        d.type === "gap-bridge" ? 2 : d.type === "category" ? 1.2 : 1.8
      )
      .attr("stroke-dasharray", (d) => (d.type === "gap-bridge" ? "4,4" : "none"))
      .attr("stroke-opacity", 0.7)
      .attr("class", "transition-all duration-200");

    const nodeGroup = g.append("g").attr("class", "nodes-layer");

    const node = nodeGroup
      .selectAll<SVGGElement, SkillNode>("g")
      .data(simNodes)
      .join("g")
      .attr("class", "cursor-pointer select-none")
      .call(
        d3
          .drag<SVGGElement, SkillNode>()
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

    node
      .filter((d) => d.isCategoryHub || d.isMissing)
      .append("circle")
      .attr("r", (d) => d.radius + 5)
      .attr("fill", "none")
      .attr("stroke", (d) =>
        d.isMissing
          ? isDark
            ? "#fb7185"
            : "#e11d48"
          : CATEGORY_CONFIG[d.category]?.color || "#7e22ce"
      )
      .attr("stroke-width", 1.4)
      .attr("stroke-opacity", 0.5)
      .attr("stroke-dasharray", (d) => (d.isMissing ? "3,3" : "none"));

    node
      .append("circle")
      .attr("r", (d) => d.radius)
      .attr("fill", (d) => {
        if (d.isCategoryHub) return isDark ? "#09090b" : "#18181b";
        if (d.isMissing) return isDark ? "#3f101d" : "#fff1f2";
        return isDark ? "#2e1065" : "#f5f3ff";
      })
      .attr("stroke", (d) => {
        if (d.isCategoryHub) {
          return CATEGORY_CONFIG[d.category]?.color || "#a855f7";
        }
        if (d.isMissing) return isDark ? "#fb7185" : "#e11d48";
        return isDark ? "#a855f7" : "#4c1d95";
      })
      .attr("stroke-width", (d) =>
        d.isCategoryHub ? 2.4 : d.isMissing ? 2 : 1.8
      );

    node
      .append("circle")
      .attr("r", (d) => (d.isCategoryHub ? 4.5 : d.isMissing ? 3.5 : 3))
      .attr("fill", (d) => {
        if (d.isCategoryHub) {
          return CATEGORY_CONFIG[d.category]?.color || "#a855f7";
        }
        if (d.isMissing) return isDark ? "#fb7185" : "#e11d48";
        return isDark ? "#c084fc" : "#7e22ce";
      });

    node
      .append("text")
      .attr("dy", (d) => (d.isCategoryHub ? d.radius + 14 : d.radius + 12))
      .attr("text-anchor", "middle")
      .text((d) => d.name)
      .attr("fill", (d) => {
        if (d.isMissing) return isDark ? "#fda4af" : "#be123c";
        if (d.isCategoryHub) return isDark ? "#f4f4f5" : "#09090b";
        return isDark ? "#e4e4e7" : "#27272a";
      })
      .attr("font-size", (d) => (d.isCategoryHub ? "11px" : "9.5px"))
      .attr("font-weight", (d) => (d.isCategoryHub ? "800" : "600"))
      .style(
        "text-shadow",
        isDark
          ? "0 2px 6px rgba(0,0,0,0.9)"
          : "0 1px 3px rgba(255,255,255,0.95)"
      )
      .style("pointer-events", "none");

    node
      .on("mouseenter", (event, d) => {
        const currentRect = containerRef.current?.getBoundingClientRect();
        if (currentRect) {
          setTooltipData({
            node: d,
            x: event.clientX - currentRect.left,
            y: event.clientY - currentRect.top,
          });
        }

        const connectedIds = new Set(d.connections);
        connectedIds.add(d.id);

        node.attr("opacity", (n) => (connectedIds.has(n.id) ? 1 : 0.16));
        link.attr("stroke-opacity", (l) => {
          const s = (l.source as SkillNode).id;
          const t = (l.target as SkillNode).id;
          return s === d.id || t === d.id ? 1 : 0.08;
        });
        link.attr("stroke-width", (l) => {
          const s = (l.source as SkillNode).id;
          const t = (l.target as SkillNode).id;
          return s === d.id || t === d.id ? 2.8 : 1;
        });
      })
      .on("mousemove", (event) => {
        const currentRect = containerRef.current?.getBoundingClientRect();
        if (currentRect) {
          setTooltipData((prev) =>
            prev
              ? {
                  ...prev,
                  x: event.clientX - currentRect.left,
                  y: event.clientY - currentRect.top,
                }
              : null
          );
        }
      })
      .on("mouseleave", () => {
        setTooltipData(null);
        node.attr("opacity", 1);
        link
          .attr("stroke-opacity", 0.7)
          .attr("stroke-width", (d) =>
            d.type === "gap-bridge" ? 2 : d.type === "category" ? 1.2 : 1.8
          );
      })
      .on("click", (event, d) => {
        event.stopPropagation();
        setSelectedNode(d);
      });

    svg.on("click", () => {
      setSelectedNode(null);
    });

    simulation.on("tick", () => {
      link
        .attr("x1", (d) => (d.source as SkillNode).x || 0)
        .attr("y1", (d) => (d.source as SkillNode).y || 0)
        .attr("x2", (d) => (d.target as SkillNode).x || 0)
        .attr("y2", (d) => (d.target as SkillNode).y || 0);

      node.attr("transform", (d) => `translate(${d.x || 0},${d.y || 0})`);
    });

    return () => {
      simulation.stop();
    };
  }, [nodes, links, height, isFullscreen, isDark]);

  useEffect(() => {
    if (!svgRef.current) return;
    const svg = d3.select(svgRef.current);

    svg
      .selectAll<SVGGElement, SkillNode>(".nodes-layer g")
      .transition()
      .duration(200)
      .style("opacity", (d) => {
        if (activeNodeIds.size === 0) return 1;
        return activeNodeIds.has(d.id) ? 1 : 0.14;
      });

    svg
      .selectAll<SVGLineElement, SkillLink>(".links-layer line")
      .transition()
      .duration(200)
      .style("opacity", (l) => {
        const s = typeof l.source === "string" ? l.source : l.source.id;
        const t = typeof l.target === "string" ? l.target : l.target.id;
        return activeNodeIds.has(s) && activeNodeIds.has(t) ? 0.7 : 0.06;
      });
  }, [activeNodeIds]);

  const handleZoom = (factor: number) => {
    if (!svgRef.current || !zoomBehaviorRef.current) return;
    d3.select(svgRef.current)
      .transition()
      .duration(250)
      .call(zoomBehaviorRef.current.scaleBy, factor);
  };

  const handleResetZoom = () => {
    if (!svgRef.current || !zoomBehaviorRef.current) return;
    d3.select(svgRef.current)
      .transition()
      .duration(350)
      .call(zoomBehaviorRef.current.transform, d3.zoomIdentity);
  };

  const togglePhysics = () => {
    if (!simulationRef.current) return;
    if (isPhysicsActive) {
      simulationRef.current.stop();
      setIsPhysicsActive(false);
    } else {
      simulationRef.current.alpha(0.3).restart();
      setIsPhysicsActive(true);
    }
  };

  const foundCount = nodes.filter((n) => n.isFound).length;
  const missingCount = nodes.filter((n) => n.isMissing).length;
  const totalSkillCount = nodes.filter((n) => !n.isCategoryHub).length;

  return (
    <div
      ref={containerRef}
      className={`relative rounded-2xl bg-white dark:bg-[#111116] border border-zinc-200 dark:border-zinc-800 shadow-sm overflow-hidden flex flex-col ${
        isFullscreen
          ? "fixed inset-0 z-[150] rounded-none border-none bg-white dark:bg-[#09090b] p-6"
          : className
      }`}
    >
      <SkillNetworkHeaderAndFilters
        foundCount={foundCount}
        missingCount={missingCount}
        totalSkillCount={totalSkillCount}
        categoryCounts={categoryCounts}
        selectedCategory={selectedCategory}
        filterType={filterType}
        searchQuery={searchQuery}
        isPhysicsActive={isPhysicsActive}
        isFullscreen={isFullscreen}
        onSelectCategory={setSelectedCategory}
        onToggleFilterType={(type) =>
          setFilterType(filterType === type ? "all" : type)
        }
        onSearchChange={setSearchQuery}
        onZoomIn={() => handleZoom(1.2)}
        onZoomOut={() => handleZoom(0.8)}
        onResetZoom={handleResetZoom}
        onTogglePhysics={togglePhysics}
        onToggleFullscreen={() => setIsFullscreen((prev) => !prev)}
      />

      {/* SVG Force Canvas */}
      <div className="relative flex-1 w-full overflow-hidden bg-zinc-50 dark:bg-[#09090b]">
        <svg
          ref={svgRef}
          className="w-full h-full block"
          style={{
            minHeight: isFullscreen ? "calc(100vh - 200px)" : `${height}px`,
          }}
        />

        <SkillNetworkLegend />

        {tooltipData && !selectedNode && (
          <SkillNetworkTooltip
            node={tooltipData.node}
            x={tooltipData.x}
            y={tooltipData.y}
          />
        )}

        {selectedNode && (
          <SkillNodeInspectorDrawer
            selectedNode={selectedNode}
            nodes={nodes}
            onSelectNode={setSelectedNode}
            onClose={() => setSelectedNode(null)}
            onSkillClick={onSkillClick}
          />
        )}
      </div>
    </div>
  );
};
