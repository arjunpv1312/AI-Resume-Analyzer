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
  applySkillNetworkFilterOpacity,
  renderSkillNetworkForceGraph,
  type SkillNetworkTooltipState,
} from "../utils/skillNetworkD3Renderer";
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

  useEffect(() => {
    if (!selectedNode && !isFullscreen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (selectedNode) setSelectedNode(null);
        else if (isFullscreen) setIsFullscreen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedNode, isFullscreen]);

  const [tooltipData, setTooltipData] =
    useState<SkillNetworkTooltipState | null>(null);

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

    const handle = renderSkillNetworkForceGraph({
      svgEl: svgRef.current,
      containerEl: containerRef.current,
      nodes,
      links,
      height,
      isFullscreen,
      isDark,
      onSelectNode: setSelectedNode,
      onTooltipChange: setTooltipData,
    });

    simulationRef.current = handle.simulation;
    zoomBehaviorRef.current = handle.zoom;

    return () => {
      handle.cleanup();
      simulationRef.current = null;
    };
  }, [nodes, links, height, isFullscreen, isDark]);

  useEffect(() => {
    if (!svgRef.current) return;
    applySkillNetworkFilterOpacity(svgRef.current, activeNodeIds);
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
          role="img"
          aria-label={`Interactive skill network graph showing ${foundCount} found skills and ${missingCount} missing skill gaps`}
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
