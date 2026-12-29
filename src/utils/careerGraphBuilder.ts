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

export function truncateCareerLabel(
  text: string,
  maxLength: number,
  slicedLength: number
): string {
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
