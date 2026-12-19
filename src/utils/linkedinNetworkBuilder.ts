import * as d3 from "d3";

export type CircleCategory =
  | "faang"
  | "scaleup"
  | "vc-exec"
  | "architecture"
  | "alumni";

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

export const CIRCLE_CONFIG: Record<
  CircleCategory,
  {
    label: string;
    color: string;
    glowColor: string;
    description: string;
  }
> = {
  faang: {
    label: "Enterprise & Cloud Tech",
    color: "#7e22ce",
    glowColor: "rgba(126, 34, 206, 0.35)",
    description:
      "Senior engineering leaders & hiring managers across Tier-1 enterprise cloud organizations",
  },
  scaleup: {
    label: "High-Growth Scaleups",
    color: "#a855f7",
    glowColor: "rgba(168, 85, 247, 0.35)",
    description:
      "Engineering heads & staff architects at Stripe, Databricks, OpenAI & Vercel",
  },
  "vc-exec": {
    label: "VC & Executive Search",
    color: "#4c1d95",
    glowColor: "rgba(76, 29, 149, 0.35)",
    description:
      "Partners, talent partners & executive recruiters at Tier-1 venture funds",
  },
  architecture: {
    label: "Domain Architecture Peers",
    color: "#a855f7",
    glowColor: "rgba(168, 85, 247, 0.35)",
    description: "Staff & Principal engineers who champion technical evaluations",
  },
  alumni: {
    label: "Shared Engineering Alumni",
    color: "#4c1d95",
    glowColor: "rgba(76, 29, 149, 0.35)",
    description: "Former colleagues & university engineering alumni network",
  },
};

export const EXECUTIVE_NETWORK_CONTACTS = [
  {
    id: "contact-1",
    name: "Sarah Chen",
    role: "VP of Engineering",
    company: "Databricks",
    circle: "scaleup" as CircleCategory,
    degree: "1st" as const,
    referralScore: 98,
    hiringStatus: "Actively hiring Staff & Director roles",
    mutualContacts: ["David Rodriguez", "Elena Rostova", "Marcus Vance"],
    warmIntroVia: "Direct 1st-degree connection",
    suggestedNote:
      "Hi Sarah, great seeing Databricks' recent scaling milestones. I'm currently exploring executive systems leadership roles that match my distributed systems background. Would love to catch up briefly if your teams have an opening.",
    avatarColor: "#4c1d95",
  },
  {
    id: "contact-2",
    name: "David Rodriguez",
    role: "Director of Cloud Infrastructure",
    company: "Google Cloud",
    circle: "faang" as CircleCategory,
    degree: "1st" as const,
    referralScore: 96,
    hiringStatus: "Building out multi-region cloud platform team",
    mutualContacts: ["Sarah Chen", "Liam O'Connor"],
    warmIntroVia: "Direct 1st-degree connection",
    suggestedNote:
      "Hey David, hope all is well! I noticed your group at GCP is expanding cloud reliability infrastructure. Given my recent architecture focus, I'd appreciate 10 minutes to learn about priority initiatives on your radar.",
    avatarColor: "#09090b",
  },
  {
    id: "contact-3",
    name: "Priya Sharma",
    role: "Head of Technical Talent",
    company: "OpenAI",
    circle: "scaleup" as CircleCategory,
    degree: "2nd" as const,
    referralScore: 97,
    hiringStatus: "Sourcing for high-throughput AI infra roles",
    mutualContacts: ["Sarah Chen", "Elena Rostova"],
    warmIntroVia: "Warm intro via Sarah Chen (VP of Engineering)",
    suggestedNote:
      "Hi Priya, Sarah Chen recommended I connect with you regarding OpenAI's infrastructure team growth. I have 8+ years leading distributed systems and would love to discuss alignment with current open mandates.",
    avatarColor: "#7e22ce",
  },
  {
    id: "contact-4",
    name: "Marcus Vance",
    role: "Staff Software Architect",
    company: "Stripe",
    circle: "scaleup" as CircleCategory,
    degree: "1st" as const,
    referralScore: 94,
    hiringStatus: "Expanding core payments latency team",
    mutualContacts: ["Sarah Chen", "Aria Patel"],
    warmIntroVia: "Direct 1st-degree connection",
    suggestedNote:
      "Hi Marcus, following Stripe's latest architecture articles with great interest. I'm exploring staff/principal systems opportunities and would love your perspective on the current engineering culture.",
    avatarColor: "#4c1d95",
  },
  {
    id: "contact-5",
    name: "Elena Rostova",
    role: "Partner, Talent Network",
    company: "Sequoia Capital",
    circle: "vc-exec" as CircleCategory,
    degree: "2nd" as const,
    referralScore: 95,
    hiringStatus: "Placing VP & Head of Eng in Series B/C portfolio companies",
    mutualContacts: ["David Rodriguez", "Sarah Chen"],
    warmIntroVia: "Warm intro via David Rodriguez (Google Cloud)",
    suggestedNote:
      "Dear Elena, David Rodriguez suggested we connect. I'm evaluating executive technology mandates across Sequoia's enterprise portfolio and would welcome sharing my verified profile dossier.",
    avatarColor: "#7e22ce",
  },
  {
    id: "contact-6",
    name: "Liam O'Connor",
    role: "Principal Tech Recruiter",
    company: "Amazon Web Services",
    circle: "faang" as CircleCategory,
    degree: "1st" as const,
    referralScore: 90,
    hiringStatus: "Hiring for AWS Cloud Platform & Kubernetes infra",
    mutualContacts: ["David Rodriguez"],
    warmIntroVia: "Direct 1st-degree connection",
    suggestedNote:
      "Hi Liam, reaching out as I've recently benchmarked my profile for principal cloud architecture roles. Happy to send over my executive ATS dossier if you have matching mandates.",
    avatarColor: "#27272a",
  },
  {
    id: "contact-7",
    name: "Aria Patel",
    role: "Senior Engineering Manager",
    company: "Meta",
    circle: "faang" as CircleCategory,
    degree: "2nd" as const,
    referralScore: 92,
    hiringStatus: "Growing infrastructure & developer tooling teams",
    mutualContacts: ["Marcus Vance", "Kenji Takahashi"],
    warmIntroVia: "Warm intro via Marcus Vance (Staff Architect)",
    suggestedNote:
      "Hi Aria, Marcus Vance mentioned your team is tackling high-concurrency infrastructure at Meta. I'd love to connect and hear about your team's roadmap.",
    avatarColor: "#7e22ce",
  },
  {
    id: "contact-8",
    name: "Kenji Takahashi",
    role: "Principal Systems Architect",
    company: "Vercel",
    circle: "architecture" as CircleCategory,
    degree: "1st" as const,
    referralScore: 93,
    hiringStatus: "Reviewing candidates for Edge Runtime team",
    mutualContacts: ["Aria Patel", "Marcus Vance"],
    warmIntroVia: "Direct 1st-degree connection",
    suggestedNote:
      "Hey Kenji, loving the work Vercel is doing on edge streaming. Reaching out to exchange notes on distributed runtime performance and explore potential synergy with your org.",
    avatarColor: "#4c1d95",
  },
  {
    id: "contact-9",
    name: "Chloe Dubois",
    role: "Director of Engineering",
    company: "Snowflake",
    circle: "scaleup" as CircleCategory,
    degree: "2nd" as const,
    referralScore: 89,
    hiringStatus: "Hiring distributed query engine leads",
    mutualContacts: ["Sarah Chen"],
    warmIntroVia: "Warm intro via Sarah Chen",
    suggestedNote:
      "Hi Chloe, Sarah Chen mentioned Snowflake is expanding distributed systems leadership. I've spent the last several years architecting high-throughput data backends and would love to connect.",
    avatarColor: "#3f3f46",
  },
  {
    id: "contact-10",
    name: "Sofia Alvarez",
    role: "Head of People & Talent",
    company: "Anthropic",
    circle: "scaleup" as CircleCategory,
    degree: "2nd" as const,
    referralScore: 97,
    hiringStatus: "Priority hiring for AI Safety & Infrastructure engineers",
    mutualContacts: ["Sarah Chen", "Elena Rostova"],
    warmIntroVia: "Warm intro via Elena Rostova (Sequoia)",
    suggestedNote:
      "Dear Sofia, Elena Rostova kindly connected us. I've been following Anthropic's mission and would be thrilled to discuss how my systems engineering leadership aligns with current team needs.",
    avatarColor: "#6b21a8",
  },
  {
    id: "contact-11",
    name: "Jessica Wu",
    role: "Engineering Alumni Director",
    company: "Stanford / Tech Alumni",
    circle: "alumni" as CircleCategory,
    degree: "1st" as const,
    referralScore: 91,
    hiringStatus: "Curating private referral network for startup founders",
    mutualContacts: ["David Rodriguez", "Sarah Chen"],
    warmIntroVia: "Direct 1st-degree connection",
    suggestedNote:
      "Hi Jessica, hope all is well! Reaching out to the alumni network as I'm evaluating senior technology executive opportunities. Would welcome any leads or referrals within the alumni ecosystem.",
    avatarColor: "#6b21a8",
  },
];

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
    referralScore: trustScore || 86,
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
