export interface StickyNoteData {
  id: string;
  x: number;
  y: number;
  text: string;
  isOpen: boolean;
  pageNumber: number;
  color?: string;
}

export interface HighlightData {
  id: string;
  rects: { top: number; left: number; width: number; height: number }[];
  color: string;
  pageNumber: number;
  keyword?: string;
}

export const STICKY_COLOR_CONFIG: Record<
  string,
  {
    label: string;
    dotColor: string;
    headerBg: string;
    bodyBg: string;
    borderColor: string;
    textColor: string;
    placeholderColor: string;
  }
> = {
  yellow: {
    label: "Edit",
    dotColor: "#7e22ce",
    headerBg: "bg-violet-700 text-white hover:bg-violet-800",
    bodyBg: "bg-violet-50/95 text-zinc-950 border-violet-400",
    borderColor: "border-violet-400",
    textColor: "text-zinc-900",
    placeholderColor: "placeholder:text-violet-700/60",
  },
  green: {
    label: "Keep",
    dotColor: "#6b21a8",
    headerBg: "bg-purple-700 text-white hover:bg-purple-800",
    bodyBg: "bg-purple-50/95 text-zinc-950 border-purple-400",
    borderColor: "border-purple-400",
    textColor: "text-zinc-900",
    placeholderColor: "placeholder:text-purple-700/60",
  },
  red: {
    label: "Remove",
    dotColor: "#e11d48",
    headerBg: "bg-rose-600 text-white hover:bg-rose-700",
    bodyBg: "bg-rose-50/95 text-zinc-950 border-rose-400",
    borderColor: "border-rose-400",
    textColor: "text-zinc-900",
    placeholderColor: "placeholder:text-rose-700/60",
  },
  blue: {
    label: "Idea",
    dotColor: "#4c1d95",
    headerBg: "bg-violet-900 text-white hover:bg-violet-950",
    bodyBg: "bg-zinc-50/95 text-zinc-950 border-violet-500",
    borderColor: "border-violet-500",
    textColor: "text-zinc-900",
    placeholderColor: "placeholder:text-zinc-500",
  },
  purple: {
    label: "Question",
    dotColor: "#18181b",
    headerBg: "bg-zinc-900 text-white hover:bg-zinc-800",
    bodyBg: "bg-white/95 text-zinc-950 border-zinc-400",
    borderColor: "border-zinc-400",
    textColor: "text-zinc-900",
    placeholderColor: "placeholder:text-zinc-500",
  },
};

export const HIGHLIGHT_PALETTE = [
  "rgba(126, 34, 206, 0.35)",
  "rgba(168, 85, 247, 0.35)",
  "rgba(76, 29, 149, 0.32)",
  "rgba(225, 29, 72, 0.32)",
];

const INDUSTRY_SKILL_DATABASE: Record<
  string,
  { category: string; skills: string[] }[]
> = {
  software: [
    {
      category: "Frontend & Web",
      skills: [
        "TypeScript",
        "React",
        "Next.js",
        "Vue.js",
        "Tailwind CSS",
        "GraphQL",
      ],
    },
    {
      category: "Backend & APIs",
      skills: [
        "Node.js",
        "Python",
        "Go",
        "Java",
        "REST APIs",
        "Microservices",
      ],
    },
    {
      category: "Cloud & Infrastructure",
      skills: [
        "AWS",
        "Kubernetes",
        "Docker",
        "Terraform",
        "CI/CD",
        "PostgreSQL",
      ],
    },
  ],
  data: [
    {
      category: "AI & ML",
      skills: [
        "PyTorch",
        "TensorFlow",
        "Scikit-Learn",
        "LLMs",
        "NLP",
        "LangChain",
      ],
    },
    {
      category: "Data Engineering",
      skills: [
        "Python",
        "SQL",
        "Apache Spark",
        "Airflow",
        "Snowflake",
        "BigQuery",
      ],
    },
  ],
  product: [
    {
      category: "Product Delivery",
      skills: ["Product Roadmap", "User Research", "Agile", "OKRs", "PRDs"],
    },
    {
      category: "Growth & Analytics",
      skills: ["KPI Tracking", "A/B Testing", "Funnel Optimization", "SQL"],
    },
  ],
  finance: [
    {
      category: "Financial Analysis",
      skills: [
        "Financial Modeling",
        "Valuation",
        "EBITDA",
        "DCF Modeling",
        "Forecasting",
      ],
    },
  ],
  leadership: [
    {
      category: "Executive Management",
      skills: [
        "P&L Management",
        "Strategic Planning",
        "Change Management",
        "Governance",
      ],
    },
  ],
};

export function getMatchedIndustrySkills(
  targetRole?: string,
  inputQuery?: string
) {
  const roleLower = (targetRole || "").toLowerCase();
  let key = "software";
  if (
    roleLower.includes("data") ||
    roleLower.includes("machine") ||
    roleLower.includes("ai")
  ) {
    key = "data";
  } else if (roleLower.includes("product") || roleLower.includes("program")) {
    key = "product";
  } else if (roleLower.includes("finan") || roleLower.includes("account")) {
    key = "finance";
  } else if (
    roleLower.includes("director") ||
    roleLower.includes("vp") ||
    roleLower.includes("chief")
  ) {
    key = "leadership";
  }

  const db = INDUSTRY_SKILL_DATABASE[key] || INDUSTRY_SKILL_DATABASE.software;
  const matchedMap: Record<string, string[]> = {};
  const query = (inputQuery || "").toLowerCase().trim();

  db.forEach((cat) => {
    const filtered = cat.skills.filter(
      (sk) => !query || sk.toLowerCase().includes(query)
    );
    if (filtered.length > 0) matchedMap[cat.category] = filtered;
  });

  return { skillsByCategory: matchedMap };
}
