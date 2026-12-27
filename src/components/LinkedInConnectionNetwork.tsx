import React, { useEffect, useRef, useState, useMemo } from "react";
import * as d3 from "d3";
import {
  buildLinkedInNetworkGraph,
  CIRCLE_CONFIG,
  CircleCategory,
  computeActiveContactNodeIds,
  ContactNode,
  EXECUTIVE_NETWORK_CONTACTS,
  NetworkLink,
} from "../utils/linkedinNetworkBuilder";
import {
  mountLinkedInNetworkGraph,
  updateNetworkFilterOpacity,
} from "../utils/linkedinNetworkD3Renderer";
import {
  LinkedInContactInspectorDrawer,
  LinkedInNetworkHeaderAndFilters,
  LinkedInNetworkLegend,
  LinkedInNetworkTooltip,
} from "./LinkedInNetworkOverlays";

export type { CircleCategory, ContactNode, NetworkLink };
export { CIRCLE_CONFIG, EXECUTIVE_NETWORK_CONTACTS };

export interface LinkedInConnectionNetworkProps {
  candidateName?: string;
  targetRole?: string;
  linkedinUrl?: string;
  trustScore?: number | null;
  className?: string;
  height?: number;
  onOpenLinkedInModal?: () => void;
}

function detectDarkTheme(): boolean {
  if (typeof document === "undefined") return false;
  const t = document.documentElement.getAttribute("data-theme");
  return (
    t === "figma-dark" ||
    t === "quantum-5026" ||
    document.documentElement.classList.contains("dark")
  );
}

export const LinkedInConnectionNetwork: React.FC<
  LinkedInConnectionNetworkProps
> = ({
  candidateName = "Candidate",
  targetRole = "Senior Technology Leader",
  linkedinUrl = "",
  trustScore = null,
  className = "",
  height = 540,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const copyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMountedRef = useRef(true);
  const simulationRef = useRef<d3.Simulation<ContactNode, NetworkLink> | null>(
    null
  );
  const zoomBehaviorRef = useRef<d3.ZoomBehavior<
    SVGSVGElement,
    unknown
  > | null>(null);

  const [selectedCircle, setSelectedCircle] = useState<CircleCategory | "all">(
    "all"
  );
  const [degreeFilter, setDegreeFilter] = useState<"all" | "1st" | "2nd">(
    "all"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedContact, setSelectedContact] = useState<ContactNode | null>(
    null
  );
  const [isPhysicsActive, setIsPhysicsActive] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [copiedNote, setCopiedNote] = useState(false);
  const [isDark, setIsDark] = useState<boolean>(detectDarkTheme);
  const [tooltipData, setTooltipData] = useState<{
    contact: ContactNode;
    x: number;
    y: number;
  } | null>(null);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (copyTimeoutRef.current) clearTimeout(copyTimeoutRef.current);
    };
  }, []);

  useEffect(() => {
    const syncTheme = () => setIsDark(detectDarkTheme());
    syncTheme();
    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme", "class"],
    });
    return () => observer.disconnect();
  }, []);

  const { nodes, links, circleCounts } = useMemo(
    () =>
      buildLinkedInNetworkGraph({
        candidateName,
        targetRole,
        trustScore,
      }),
    [candidateName, targetRole, trustScore]
  );

  const activeNodeIds = useMemo(
    () =>
      computeActiveContactNodeIds({
        nodes,
        selectedCircle,
        degreeFilter,
        searchQuery,
      }),
    [nodes, selectedCircle, degreeFilter, searchQuery]
  );

  useEffect(() => {
    if (!svgRef.current || !containerRef.current || nodes.length === 0) return;

    const handle = mountLinkedInNetworkGraph({
      svgEl: svgRef.current,
      containerEl: containerRef.current,
      nodes,
      links,
      height,
      isFullscreen,
      targetRole,
      isDark,
      onTooltipChange: setTooltipData,
      onSelectContact: (contact) => {
        setSelectedContact(contact);
        if (contact) setCopiedNote(false);
      },
    });

    simulationRef.current = handle.simulation;
    zoomBehaviorRef.current = handle.zoom;

    return handle.cleanup;
  }, [nodes, links, height, isFullscreen, targetRole, isDark]);

  useEffect(() => {
    if (!svgRef.current) return;
    updateNetworkFilterOpacity(svgRef.current, activeNodeIds);
  }, [activeNodeIds]);

  const handleCopyNote = (text: string) => {
    navigator.clipboard?.writeText?.(text).catch(() => {});
    setCopiedNote(true);
    if (copyTimeoutRef.current) clearTimeout(copyTimeoutRef.current);
    copyTimeoutRef.current = setTimeout(() => {
      if (isMountedRef.current) setCopiedNote(false);
    }, 2500);
  };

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

  const firstDegreeCount = EXECUTIVE_NETWORK_CONTACTS.filter(
    (c) => c.degree === "1st"
  ).length;
  const secondDegreeCount = EXECUTIVE_NETWORK_CONTACTS.filter(
    (c) => c.degree === "2nd"
  ).length;

  return (
    <div
      ref={containerRef}
      className={`relative rounded-2xl bg-white dark:bg-[#111116] border border-zinc-200 dark:border-zinc-800 shadow-sm overflow-hidden flex flex-col ${
        isFullscreen
          ? "fixed inset-0 z-[150] rounded-none border-none bg-white dark:bg-[#09090b] p-6"
          : className
      }`}
    >
      <LinkedInNetworkHeaderAndFilters
        firstDegreeCount={firstDegreeCount}
        secondDegreeCount={secondDegreeCount}
        circleCounts={circleCounts}
        selectedCircle={selectedCircle}
        degreeFilter={degreeFilter}
        searchQuery={searchQuery}
        isPhysicsActive={isPhysicsActive}
        isFullscreen={isFullscreen}
        onToggleDegreeFilter={(degree) =>
          setDegreeFilter(degreeFilter === degree ? "all" : degree)
        }
        onSelectCircle={setSelectedCircle}
        onSearchChange={setSearchQuery}
        onZoomIn={() => handleZoom(1.2)}
        onZoomOut={() => handleZoom(0.8)}
        onResetZoom={handleResetZoom}
        onTogglePhysics={togglePhysics}
        onToggleFullscreen={() => setIsFullscreen((prev) => !prev)}
      />

      {/* SVG Canvas Area */}
      <div className="relative flex-1 w-full overflow-hidden bg-zinc-50 dark:bg-[#09090b]">
        <svg
          ref={svgRef}
          className="w-full h-full block"
          style={{
            minHeight: isFullscreen ? "calc(100vh - 210px)" : `${height}px`,
          }}
        />

        <LinkedInNetworkLegend />

        {tooltipData && !selectedContact && (
          <LinkedInNetworkTooltip
            contact={tooltipData.contact}
            x={tooltipData.x}
            y={tooltipData.y}
          />
        )}

        {selectedContact && (
          <LinkedInContactInspectorDrawer
            selectedContact={selectedContact}
            linkedinUrl={linkedinUrl}
            copiedNote={copiedNote}
            onCopyNote={handleCopyNote}
            onClose={() => setSelectedContact(null)}
          />
        )}
      </div>
    </div>
  );
};
