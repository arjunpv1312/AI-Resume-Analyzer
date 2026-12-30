import * as d3 from "d3";
import {
  CIRCLE_CONFIG,
  EXECUTIVE_NETWORK_CONTACTS,
  type CircleCategory,
} from "./linkedinNetworkData";

export {
  CIRCLE_CONFIG,
  EXECUTIVE_NETWORK_CONTACTS,
  type CircleCategory,
};

export interface ContactNode extends d3.SimulationNodeDatum {
  id: string;
  name: string;
  role: string;
  company: string;
  circle: CircleCategory;
  circleLabel: string;
  degree: "1st" | "2nd" | "3rd";
  isCandidate?: boolean;
  isCircleHub?: boolean;
  referralScore: number;
  hiringStatus: string;
  mutualContacts: string[];
  warmIntroVia?: string;
  suggestedNote: string;
  avatarColor: string;
  radius: number;
  connections: string[];
  x?: number;
  y?: number;
  fx?: number | null;
  fy?: number | null;
}

export interface NetworkLink extends d3.SimulationLinkDatum<ContactNode> {
  source: string | ContactNode;
  target: string | ContactNode;
  value: number;
  type: "candidate-circle" | "circle-contact" | "mutual-referral";
  label?: string;
}

export function buildLinkedInNetworkGraph(params: {
  candidateName: string;
  targetRole: string;
  trustScore: number | null;
}): {
  nodes: ContactNode[];
  links: NetworkLink[];
  circleCounts: Record<CircleCategory, number>;
} {
  const { candidateName, targetRole, trustScore } = params;
  const rawNodesMap = new Map<string, ContactNode>();
  const linksList: NetworkLink[] = [];
  const linkKeys = new Set<string>();

  const counts: Record<CircleCategory, number> = {
    faang: 0,
    scaleup: 0,
    "vc-exec": 0,
    architecture: 0,
    alumni: 0,
  };

  const candidateId = "candidate-center";
  rawNodesMap.set(candidateId, {
    id: candidateId,
    name: candidateName,
    role: targetRole,
    company: "Your Profile (Candidate)",
    circle: "architecture",
    circleLabel: "You (Candidate)",
    degree: "1st",
    isCandidate: true,
    referralScore:
      typeof trustScore === "number" && Number.isFinite(trustScore)
        ? Math.max(0, Math.min(100, Math.round(trustScore)))
        : 86,
    hiringStatus: "Seeking Executive Mandate",
    mutualContacts: [],
    suggestedNote: "",
    avatarColor: "#4c1d95",
    radius: 30,
    connections: [],
  });

  (Object.keys(CIRCLE_CONFIG) as CircleCategory[]).forEach((cat) => {
    const hubId = `circle-hub-${cat}`;
    rawNodesMap.set(hubId, {
      id: hubId,
      name: CIRCLE_CONFIG[cat].label,
      role: "Professional Circle",
      company: CIRCLE_CONFIG[cat].description,
      circle: cat,
      circleLabel: CIRCLE_CONFIG[cat].label,
      degree: "1st",
      isCircleHub: true,
      referralScore: 90,
      hiringStatus: CIRCLE_CONFIG[cat].description,
      mutualContacts: [],
      suggestedNote: "",
      avatarColor: CIRCLE_CONFIG[cat].color,
      radius: 24,
      connections: [],
    });

    linksList.push({
      source: candidateId,
      target: hubId,
      value: 3,
      type: "candidate-circle",
    });
    linkKeys.add(`${candidateId}___${hubId}`);
  });

  EXECUTIVE_NETWORK_CONTACTS.forEach((c) => {
    counts[c.circle]++;
    const hubId = `circle-hub-${c.circle}`;

    rawNodesMap.set(c.id, {
      ...c,
      circleLabel: CIRCLE_CONFIG[c.circle].label,
      radius: c.degree === "1st" ? 17 : 14,
      connections: [],
    });

    const linkKey = `${hubId}___${c.id}`;
    linksList.push({
      source: hubId,
      target: c.id,
      value: 2,
      type: "circle-contact",
    });
    linkKeys.add(linkKey);

    if (c.degree === "1st") {
      const directKey = `${candidateId}___${c.id}`;
      if (!linkKeys.has(directKey)) {
        linksList.push({
          source: candidateId,
          target: c.id,
          value: 2.5,
          type: "mutual-referral",
          label: "1st Degree Direct",
        });
        linkKeys.add(directKey);
      }
    }
  });

  EXECUTIVE_NETWORK_CONTACTS.forEach((contactA) => {
    contactA.mutualContacts.forEach((mutualName) => {
      const contactB = EXECUTIVE_NETWORK_CONTACTS.find(
        (c) => c.name === mutualName
      );
      if (contactB && contactA.id !== contactB.id) {
        const k1 = `${contactA.id}___${contactB.id}`;
        const k2 = `${contactB.id}___${contactA.id}`;
        if (!linkKeys.has(k1) && !linkKeys.has(k2)) {
          linksList.push({
            source: contactA.id,
            target: contactB.id,
            value: 1.5,
            type: "mutual-referral",
            label: "Mutual Colleague",
          });
          linkKeys.add(k1);
        }
      }
    });
  });

  linksList.forEach((l) => {
    const s = typeof l.source === "string" ? l.source : l.source.id;
    const t = typeof l.target === "string" ? l.target : l.target.id;
    rawNodesMap.get(s)?.connections.push(t);
    rawNodesMap.get(t)?.connections.push(s);
  });

  return {
    nodes: Array.from(rawNodesMap.values()),
    links: linksList,
    circleCounts: counts,
  };
}

export function computeActiveContactNodeIds(params: {
  nodes: ContactNode[];
  selectedCircle: CircleCategory | "all";
  degreeFilter: "all" | "1st" | "2nd";
  searchQuery: string;
}): Set<string> {
  const { nodes, selectedCircle, degreeFilter, searchQuery } = params;
  const ids = new Set<string>();
  nodes.forEach((n) => {
    if (n.isCandidate) {
      ids.add(n.id);
      return;
    }
    if (n.isCircleHub) {
      if (selectedCircle === "all" || n.circle === selectedCircle) {
        ids.add(n.id);
      }
      return;
    }
    if (selectedCircle !== "all" && n.circle !== selectedCircle) return;
    if (degreeFilter !== "all" && n.degree !== degreeFilter) return;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      if (
        !n.name.toLowerCase().includes(q) &&
        !n.company.toLowerCase().includes(q) &&
        !n.role.toLowerCase().includes(q)
      ) {
        return;
      }
    }
    ids.add(n.id);
  });
  return ids;
}
