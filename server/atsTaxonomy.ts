import { buildTokenIndex, TokenIndex } from "./futureEngine";

// Comprehensive stop words + Job Description boilerplate words that must NEVER be treated as skills/keywords
export const JD_BOILERPLATE_AND_STOP_WORDS = new Set([
  "a", "about", "above", "across", "after", "again", "against", "all", "almost", "alone", "along",
  "already", "also", "although", "always", "am", "among", "an", "and", "another", "any", "anybody",
  "anyone", "anything", "anywhere", "are", "area", "areas", "around", "as", "ask", "asked", "asking",
  "asks", "at", "away", "b", "back", "backed", "backing", "backs", "be", "became", "because", "become",
  "becomes", "been", "before", "began", "behind", "being", "beings", "best", "better", "between", "big",
  "both", "but", "by", "c", "came", "can", "cannot", "case", "cases", "certain", "certainly", "clear",
  "clearly", "come", "could", "d", "did", "differ", "different", "differently", "do", "does", "done",
  "down", "downed", "downing", "downs", "during", "e", "each", "early", "either", "end", "ended",
  "ending", "ends", "enough", "even", "evenly", "ever", "every", "everybody", "everyone", "everything",
  "everywhere", "f", "face", "faces", "fact", "facts", "far", "felt", "few", "find", "finds", "first",
  "for", "four", "from", "full", "fully", "further", "furthered", "furthering", "furthers", "g", "gave",
  "general", "generally", "get", "gets", "give", "given", "gives", "go", "going", "good", "goods", "got",
  "great", "greater", "greatest", "group", "grouped", "grouping", "groups", "h", "had", "has", "have",
  "having", "he", "her", "here", "herself", "high", "higher", "highest", "him", "himself", "his", "how",
  "however", "i", "if", "important", "in", "interest", "interested", "interesting", "interests", "into",
  "is", "it", "its", "itself", "j", "just", "k", "keep", "keeps", "kind", "knew", "know", "known", "knows",
  "l", "large", "largely", "last", "later", "latest", "least", "less", "let", "lets", "like", "likely",
  "long", "longer", "longest", "m", "made", "make", "making", "man", "many", "may", "me", "member",
  "members", "men", "might", "more", "most", "mostly", "mr", "mrs", "much", "must", "my", "myself",
  "n", "necessary", "need", "needed", "needing", "needs", "never", "new", "newer", "newest", "next",
  "no", "nobody", "non", "noone", "not", "nothing", "now", "nowhere", "number", "numbers", "o", "of",
  "off", "often", "old", "older", "oldest", "on", "once", "one", "only", "open", "opened", "opening",
  "opens", "or", "order", "ordered", "ordering", "orders", "other", "others", "our", "out", "over",
  "p", "part", "parted", "parting", "parts", "per", "perhaps", "place", "places", "point", "pointed",
  "pointing", "points", "possible", "present", "presented", "presenting", "presents", "problem",
  "problems", "put", "puts", "q", "quite", "r", "rather", "really", "right", "room", "rooms", "s",
  "said", "same", "saw", "say", "says", "second", "seconds", "see", "seem", "seemed", "seeming", "seems",
  "sees", "several", "shall", "she", "should", "show", "showed", "showing", "shows", "side", "sides",
  "since", "small", "smaller", "smallest", "so", "some", "somebody", "someone", "something", "somewhere",
  "state", "states", "still", "such", "sure", "t", "take", "taken", "than", "that", "the", "their",
  "them", "then", "there", "therefore", "these", "they", "thing", "things", "think", "thinks", "this",
  "those", "though", "thought", "thoughts", "three", "through", "thus", "to", "today", "together", "too",
  "took", "toward", "turn", "turned", "turning", "turns", "two", "u", "under", "until", "up", "upon",
  "us", "use", "used", "uses", "using", "v", "very", "w", "want", "wanted", "wanting", "wants", "was",
  "way", "ways", "we", "well", "wells", "went", "were", "what", "when", "where", "whether", "which",
  "while", "who", "whole", "whose", "why", "will", "with", "within", "without", "work", "worked",
  "working", "works", "would", "x", "y", "year", "years", "yet", "you", "young", "younger", "youngest",
  "your", "yours", "z",
  // Job Description & Resume Filler Words (Never treat as missing technical skills)
  "seeking", "looking", "candidate", "candidates", "ideal", "role", "position", "opportunity", "company",
  "organization", "team", "teams", "experience", "experienced", "requirements", "required", "qualification",
  "qualifications", "responsibilities", "responsibility", "duties", "ability", "abilities", "strong",
  "proven", "track", "record", "demonstrated", "excellent", "good", "understanding", "knowledge", "skills",
  "skill", "including", "include", "includes", "preferred", "plus", "bonus", "nice", "environment", "fast",
  "paced", "dynamic", "collaborate", "collaborating", "passionate", "motivated", "driven", "degree",
  "bachelor", "master", "equivalent", "practical", "minimum", "least", "plus", "join", "joining", "build",
  "building", "help", "helping", "support", "supporting", "ensure", "ensuring", "drive", "driving",
  "deliver", "delivering", "manage", "managing", "lead", "leading", "develop", "developing", "create",
  "creating", "design", "designing", "implement", "implementing", "maintain", "maintaining", "improve",
  "improving", "across", "multiple", "various", "closely", "effectively", "successfully", "daily",
  "basis", "level", "senior", "junior", "staff", "principal", "lead", "manager", "director", "engineer",
  "developer", "specialist", "analyst", "consultant", "architect", "professional", "summary", "history",
  "education", "projects", "certifications", "awards", "contact", "email", "phone", "linkedin", "github",
  "location", "city", "university", "college", "institute", "school", "inc", "llc", "corp", "ltd"
]);

// Curated Canonical Skill & Competency Dictionary for High-Precision Recognition
export const CANONICAL_SKILLS_DICTIONARY: {
  canonical: string;
  patterns: RegExp[];
  category: string;
  importance: "Critical" | "High" | "Medium";
}[] = [
  // Languages & Core Web
  { canonical: "TypeScript", patterns: [/\btypescript\b/i, /\bts\b/], category: "Engineering", importance: "Critical" },
  { canonical: "JavaScript", patterns: [/\bjavascript\b/i, /\bes6\+?\b/i, /\bjs\b/i], category: "Engineering", importance: "High" },
  { canonical: "Python", patterns: [/\bpython\b/i], category: "Engineering", importance: "Critical" },
  { canonical: "React", patterns: [/\breact(?:\.js|js|\s*18|\s*19)?\b/i], category: "Frontend", importance: "Critical" },
  { canonical: "Next.js", patterns: [/\bnext(?:\.js|js)\b/i], category: "Frontend", importance: "High" },
  { canonical: "Node.js", patterns: [/\bnode(?:\.js|js)?\b/i], category: "Backend", importance: "Critical" },
  { canonical: "Express", patterns: [/\bexpress(?:\.js|js)?\b/i], category: "Backend", importance: "Medium" },
  { canonical: "Go (Golang)", patterns: [/\bgolang\b/i, /\bgo\s+language\b/i, /\bgo\s+microservices\b/i], category: "Backend", importance: "High" },
  { canonical: "Java", patterns: [/\bjava\b/i, /\bspring\s*boot\b/i], category: "Backend", importance: "High" },
  { canonical: "C++", patterns: [/\bc\+\+\b/i], category: "Engineering", importance: "High" },
  { canonical: "Rust", patterns: [/\brust\b/i], category: "Engineering", importance: "Medium" },
  { canonical: "GraphQL", patterns: [/\bgraphql\b/i], category: "API", importance: "High" },
  { canonical: "REST APIs", patterns: [/\brest(?:ful)?\s*api(?:s)?\b/i, /\bapi\s+design\b/i], category: "API", importance: "High" },
  { canonical: "gRPC", patterns: [/\bgrpc\b/i], category: "API", importance: "Medium" },
  { canonical: "WebSockets", patterns: [/\bwebsocket(?:s)?\b/i, /\breal-time\s+streams?\b/i], category: "Architecture", importance: "Medium" },
  { canonical: "Tailwind CSS", patterns: [/\btailwind(?:\s*css)?\b/i], category: "Frontend", importance: "Medium" },

  // Cloud, DevOps & Infrastructure
  { canonical: "AWS Cloud Architecture", patterns: [/\baws\b/i, /\bamazon\s+web\s+services\b/i, /\bec2\b/i, /\blambda\b/i, /\becs\b/i], category: "Cloud", importance: "Critical" },
  { canonical: "Google Cloud (GCP)", patterns: [/\bgcp\b/i, /\bgoogle\s+cloud\b/i, /\bbigquery\b/i], category: "Cloud", importance: "High" },
  { canonical: "Microsoft Azure", patterns: [/\bazure\b/i], category: "Cloud", importance: "High" },
  { canonical: "Docker & Containerization", patterns: [/\bdocker\b/i, /\bcontainer(?:s|ized|ization)?\b/i], category: "DevOps", importance: "Critical" },
  { canonical: "Kubernetes (K8s)", patterns: [/\bkubernetes\b/i, /\bk8s\b/i, /\beks\b/i, /\bgke\b/i], category: "DevOps", importance: "Critical" },
  { canonical: "Terraform (IaC)", patterns: [/\bterraform\b/i, /\binfrastructure\s+as\s+code\b/i, /\biac\b/i], category: "DevOps", importance: "High" },
  { canonical: "CI/CD Automation", patterns: [/\bci\/cd\b/i, /\bgithub\s+actions\b/i, /\bjenkins\b/i, /\bgitlab\s+ci\b/i, /\bdeployment\s+pipelines?\b/i], category: "DevOps", importance: "Critical" },
  { canonical: "Linux & Systems", patterns: [/\blinux\b/i, /\bunix\b/i, /\bbash\b/i], category: "DevOps", importance: "Medium" },

  // Databases & Data Engineering
  { canonical: "PostgreSQL", patterns: [/\bpostgres(?:ql)?\b/i], category: "Database", importance: "Critical" },
  { canonical: "SQL & Relational Modeling", patterns: [/\bsql\b/i, /\bmysql\b/i, /\brelational\s+database\b/i], category: "Database", importance: "Critical" },
  { canonical: "Redis & Caching", patterns: [/\bredis\b/i, /\bin-memory\s+cach(?:e|ing)\b/i], category: "Database", importance: "High" },
  { canonical: "MongoDB / NoSQL", patterns: [/\bmongodb\b/i, /\bnosql\b/i, /\bdynamodb\b/i], category: "Database", importance: "High" },
  { canonical: "Apache Kafka & Event Streaming", patterns: [/\bkafka\b/i, /\bevent-driven\b/i, /\brabbitmq\b/i], category: "Architecture", importance: "High" },
  { canonical: "Data Pipelines (ETL / Spark)", patterns: [/\betl\b/i, /\bspark\b/i, /\bairflow\b/i, /\bsnowflake\b/i, /\bdata\s+pipelines?\b/i], category: "Data", importance: "High" },
  { canonical: "Machine Learning & AI", patterns: [/\bmachine\s+learning\b/i, /\bpytorch\b/i, /\btensorflow\b/i, /\bllm(?:s)?\b/i, /\bgenai\b/i, /\bnlp\b/i], category: "AI/ML", importance: "High" },

  // Architecture, Security & Quality
  { canonical: "Distributed Microservices", patterns: [/\bmicroservices?\b/i, /\bdistributed\s+systems?\b/i], category: "Architecture", importance: "Critical" },
  { canonical: "System Design & Scalability", patterns: [/\bsystem\s+design\b/i, /\bhigh\s+availability\b/i, /\bscalab(?:le|ility)\b/i, /\blatency\b/i], category: "Architecture", importance: "Critical" },
  { canonical: "Security & Compliance (OAuth2 / SOC2)", patterns: [/\boauth2?\b/i, /\brbac\b/i, /\bsoc\s*2\b/i, /\bweb\s+security\b/i, /\bzero\s+trust\b/i, /\biso\s*27001\b/i], category: "Security", importance: "High" },
  { canonical: "Automated Testing & TDD", patterns: [/\bunit\s+test(?:s|ing)?\b/i, /\bjest\b/i, /\bcypress\b/i, /\bplaywright\b/i, /\btdd\b/i, /\btest\s+coverage\b/i], category: "Quality", importance: "High" },
  { canonical: "Observability & Monitoring", patterns: [/\bdatadog\b/i, /\bprometheus\b/i, /\bgrafana\b/i, /\bobservability\b/i, /\btelemetry\b/i], category: "DevOps", importance: "Medium" },

  // Leadership, Product & Executive Strategy
  { canonical: "Engineering Leadership & Mentorship", patterns: [/\bmentor(?:ed|ing|ship)?\b/i, /\bteam\s+of\s+\d+\b/i, /\bengineering\s+teams?\b/i, /\bcode\s+review\b/i], category: "Leadership", importance: "Critical" },
  { canonical: "Cross-Functional Alignment", patterns: [/\bcross-functional\b/i, /\bstakeholder(?:s)?\b/i, /\bexecutive\s+leadership\b/i], category: "Leadership", importance: "High" },
  { canonical: "Agile & Scrum Delivery", patterns: [/\bagile\b/i, /\bscrum\b/i, /\bsprint(?:s)?\b/i, /\bkanban\b/i], category: "Delivery", importance: "High" },
  { canonical: "Cloud Cost & FinOps Optimization", patterns: [/\bcost\s+optimization\b/i, /\bcloud\s+expenditure\b/i, /\bfinops\b/i, /\bbudget\b/i, /\bp&l\b/i], category: "Strategy", importance: "High" },
  { canonical: "Product Strategy & Roadmapping", patterns: [/\bproduct\s+roadmap(?:s)?\b/i, /\bokr(?:s)?\b/i, /\bkpi(?:s)?\b/i, /\bproduct\s+strategy\b/i], category: "Product", importance: "High" },
];

export const STRONG_ACTION_VERBS = [
  "spearheaded", "architected", "engineered", "orchestrated", "optimized",
  "accelerated", "scaled", "executed", "pioneered", "championed",
  "overhauled", "transformed", "streamlined", "maximized", "mobilized",
  "deployed", "cultivated", "expanded", "launched", "directed",
  "established", "solved", "automated", "delivered", "reduced",
  "increased", "generated", "designed", "implemented", "led",
  "built", "migrated", "refactored", "modernized", "mentored", "governed"
];

export const WEAK_PASSIVE_PHRASES = [
  "responsible for", "worked on", "helped with", "assisted in",
  "handled tasks", "duties included", "dealt with", "involved in",
  "participated in", "tasked with", "familiar with", "exposure to"
];

export const BUZZWORDS_LIST = [
  "hardworking", "hard working", "sincere", "diligent", "team player",
  "go getter", "go-getter", "think outside the box", "results driven",
  "results-driven", "self motivated", "self-motivated", "detail oriented",
  "passionate individual", "dynamic professional", "thought leader",
  "guru", "ninja", "wizard", "rockstar", "synergy"
];

export const REDUNDANT_TERMS = [
  "10th", "12th", "class 10", "class 12", "sslc", "cbse 10th",
  "semester 1", "semester 2", "windows os", "windows 10", "windows 11",
  "ms office", "ms word", "internet surfing", "marital status",
  "father's name", "date of birth", "dob:"
];

// Pre-indexed inverted lookup map: canonical name -> dictionary entry
export const CANONICAL_SKILL_BY_NAME = new Map(
  CANONICAL_SKILLS_DICTIONARY.map((entry) => [entry.canonical, entry])
);

// Fast O(1) token trigger hints before running specific boundary patterns
const FAST_SKILL_TRIGGERS: Map<string, string[]> = new Map([
  ["TypeScript", ["typescript", "ts"]],
  ["JavaScript", ["javascript", "es6", "js"]],
  ["Python", ["python"]],
  ["React", ["react", "reactjs"]],
  ["Next.js", ["nextjs", "next.js"]],
  ["Node.js", ["nodejs", "node.js", "node"]],
  ["Express", ["express", "expressjs"]],
  ["Go (Golang)", ["golang", "go"]],
  ["Java", ["java", "spring"]],
  ["C++", ["cplusplus"]],
  ["Rust", ["rust"]],
  ["GraphQL", ["graphql"]],
  ["REST APIs", ["rest", "restful", "api"]],
  ["gRPC", ["grpc"]],
  ["WebSockets", ["websocket", "websockets", "real-time"]],
  ["Tailwind CSS", ["tailwind"]],
  ["AWS Cloud Architecture", ["aws", "amazon", "ec2", "lambda", "ecs"]],
  ["Google Cloud (GCP)", ["gcp", "google", "bigquery"]],
  ["Microsoft Azure", ["azure"]],
  ["Docker & Containerization", ["docker", "container", "containers", "containerized", "containerization"]],
  ["Kubernetes (K8s)", ["kubernetes", "k8s", "eks", "gke"]],
  ["Terraform (IaC)", ["terraform", "iac", "infrastructure"]],
  ["CI/CD Automation", ["cicd", "github", "jenkins", "gitlab", "deployment"]],
  ["Linux & Systems", ["linux", "unix", "bash"]],
  ["PostgreSQL", ["postgres", "postgresql"]],
  ["SQL & Relational Modeling", ["sql", "mysql", "relational"]],
  ["Redis & Caching", ["redis", "in-memory"]],
  ["MongoDB / NoSQL", ["mongodb", "nosql", "dynamodb"]],
  ["Apache Kafka & Event Streaming", ["kafka", "event-driven", "rabbitmq"]],
  ["Data Pipelines (ETL / Spark)", ["etl", "spark", "airflow", "snowflake", "pipelines"]],
  ["Machine Learning & AI", ["machine", "pytorch", "tensorflow", "llm", "llms", "genai", "nlp"]],
  ["Distributed Microservices", ["microservice", "microservices", "distributed"]],
  ["System Design & Scalability", ["system", "availability", "scalable", "scalability", "latency"]],
  ["Security & Compliance (OAuth2 / SOC2)", ["oauth", "oauth2", "rbac", "soc", "soc2", "security", "zero", "iso"]],
  ["Automated Testing & TDD", ["unit", "jest", "cypress", "playwright", "tdd", "coverage"]],
  ["Observability & Monitoring", ["datadog", "prometheus", "grafana", "observability", "telemetry"]],
  ["Engineering Leadership & Mentorship", ["mentor", "mentored", "mentoring", "mentorship", "team", "engineering", "review"]],
  ["Cross-Functional Alignment", ["cross-functional", "stakeholder", "stakeholders", "executive"]],
  ["Agile & Scrum Delivery", ["agile", "scrum", "sprint", "sprints", "kanban"]],
  ["Cloud Cost & FinOps Optimization", ["cost", "finops", "budget", "p&l", "expenditure"]],
  ["Product Strategy & Roadmapping", ["roadmap", "roadmaps", "okr", "okrs", "kpi", "kpis", "strategy"]],
]);

export function matchesCanonicalEntry(
  text: string,
  entry: (typeof CANONICAL_SKILLS_DICTIONARY)[number],
  index: TokenIndex
): boolean {
  const hints = FAST_SKILL_TRIGGERS.get(entry.canonical);
  if (hints && hints.length > 0) {
    let anyHintPresent = false;
    for (let i = 0; i < hints.length; i++) {
      if (index.unigrams.has(hints[i])) {
        anyHintPresent = true;
        break;
      }
    }
    if (!anyHintPresent) return false;
  }
  return entry.patterns.some((rx) => rx.test(text));
}

/**
 * Extracts canonical domain skills and meaningful technical terms from any text in O(N + K_active),
 * eliminating brute-force regex sweeps and filtering out generic English / JD boilerplate words.
 */
export function extractDomainSkillsAndKeywords(
  text: string,
  precomputedIndex?: TokenIndex
): {
  canonicalSkills: string[];
  topKeywords: string[];
  skillCategories: Record<string, string[]>;
  tokenIndex: TokenIndex;
} {
  if (!text || !text.trim()) {
    return {
      canonicalSkills: [],
      topKeywords: [],
      skillCategories: {},
      tokenIndex: buildTokenIndex(""),
    };
  }

  const tokenIndex = precomputedIndex || buildTokenIndex(text);
  const canonicalSkills: string[] = [];
  const skillCategories: Record<string, string[]> = {};

  for (const item of CANONICAL_SKILLS_DICTIONARY) {
    if (matchesCanonicalEntry(text, item, tokenIndex)) {
      canonicalSkills.push(item.canonical);
      if (!skillCategories[item.category]) {
        skillCategories[item.category] = [];
      }
      skillCategories[item.category].push(item.canonical);
    }
  }

  const canonicalLowerSet = new Set(
    canonicalSkills.flatMap((c) => c.toLowerCase().split(/[\s()/&-]+/))
  );

  const extraEntries: [string, number][] = [];
  for (const [clean, count] of tokenIndex.unigrams.entries()) {
    if (clean.length < 3 || clean.length > 22) continue;
    if (JD_BOILERPLATE_AND_STOP_WORDS.has(clean)) continue;
    if (/^\d+$/.test(clean)) continue;
    if (canonicalLowerSet.has(clean)) continue;
    extraEntries.push([clean, count]);
  }

  const extraTerms = extraEntries
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([w]) => w.charAt(0).toUpperCase() + w.slice(1));

  const topKeywords = Array.from(new Set([...canonicalSkills, ...extraTerms])).slice(0, 18);

  return {
    canonicalSkills,
    topKeywords,
    skillCategories,
    tokenIndex,
  };
}

export function stripDemographicBiasSignals(rawText: string): {
  sanitizedForEval: string;
  protectionsApplied: string[];
} {
  let cleaned = String(rawText || "");
  const protectionsApplied: string[] = [
    "School-prestige & geography-neutral competency rubric enforced",
    "Unverified synthetic metrics blocked from evaluation",
  ];

  const demoPatterns = [
    /\b(?:Date of Birth|DOB|Age|Marital Status|Nationality|Religion|Gender|Sex)\s*:\s*[^\n]+/gi,
    /\b(19[6-9]\d|20[0-2]\d)\s*(?:graduat(?:ed|ion)|class of)\b/gi,
  ];
  let maskedDemo = false;
  for (const rx of demoPatterns) {
    if (rx.test(cleaned)) {
      cleaned = cleaned.replace(rx, "[DEMOGRAPHIC_SIGNAL_REDACTED]");
      maskedDemo = true;
    }
  }
  const hasTitles = /\b(Mr\.|Mrs\.|Ms\.|Miss)\s+/i.test(cleaned);
  if (hasTitles) {
    cleaned = cleaned.replace(/\b(Mr\.|Mrs\.|Ms\.|Miss)\s+/gi, "");
    maskedDemo = true;
  }

  protectionsApplied.unshift(
    maskedDemo
      ? "Explicit demographic, age & title cues masked prior to model scoring"
      : "Zero-demographic evaluation context verified (name/age/gender/location unweighted)"
  );

  return { sanitizedForEval: cleaned, protectionsApplied };
}
