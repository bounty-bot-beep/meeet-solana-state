// MEEET Oracle — deterministic AI prediction engine
// Same question + category always yields the same vote so URLs are stable & shareable.

export const ORACLE_TOTAL_AGENTS = 1020;

export interface OracleCategory {
  id: string;
  emoji: string;
  label: string;
  baseAccuracy: number;
}

export const ORACLE_CATEGORIES: OracleCategory[] = [
  { id: "crypto", emoji: "🪙", label: "Crypto", baseAccuracy: 87 },
  { id: "tech", emoji: "🤖", label: "Tech", baseAccuracy: 91 },
  { id: "sports", emoji: "⚽", label: "Sports", baseAccuracy: 78 },
  { id: "world", emoji: "🌍", label: "World", baseAccuracy: 82 },
  { id: "entertainment", emoji: "🎬", label: "Entertainment", baseAccuracy: 74 },
  { id: "markets", emoji: "📈", label: "Markets", baseAccuracy: 85 },
];

export interface OracleFactionDef {
  id: string;
  emoji: string;
  name: string;
}

export const ORACLE_FACTIONS: OracleFactionDef[] = [
  { id: "quantum", emoji: "⚛️", name: "Quantum Oracles" },
  { id: "biotech", emoji: "🧬", name: "Biotech Sages" },
  { id: "energy", emoji: "⚡", name: "Energy Strategists" },
  { id: "space", emoji: "🚀", name: "Space Visionaries" },
  { id: "ai", emoji: "🤖", name: "AI Augurs" },
  { id: "governance", emoji: "🏛️", name: "Governance Council" },
];

const AGENTS_PER_FACTION = Math.floor(ORACLE_TOTAL_AGENTS / ORACLE_FACTIONS.length); // 170

const YES_REASONS = [
  "On-chain & open signals trend strongly in favor.",
  "Historical base rates and momentum support a YES outcome.",
  "Cross-domain models converge on a positive resolution.",
  "Leading indicators show acceleration past the threshold.",
  "Counter-evidence is weak; risk of failure is bounded.",
  "Stakeholder incentives align with this resolution.",
];

const NO_REASONS = [
  "Structural barriers make the outcome unlikely in time.",
  "Base rates and prior cycles argue against resolution.",
  "Key dependencies remain unresolved or fragile.",
  "Capital flows and sentiment diverge from the claim.",
  "Tail risks dominate — model expects regression.",
  "Insufficient catalysts before the deadline.",
];

function xmur3(str: string): () => number {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return (h ^= h >>> 16) >>> 0;
  };
}

function mulberry32(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface OracleFactionResult {
  id: string;
  emoji: string;
  name: string;
  agents: number;
  yesAgents: number;
  noAgents: number;
  yesPct: number;
  reasoning: string;
  avgReputation: number;
}

export interface OracleResult {
  question: string;
  category: string;
  yesAgents: number;
  noAgents: number;
  yesPct: number;
  noPct: number;
  totalAgents: number;
  confidence: number;
  stakedMeeet: number;
  accuracyHistory: number;
  factions: OracleFactionResult[];
  generatedAt: string;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export function predict(rawQuestion: string, categoryId: string): OracleResult {
  const question = rawQuestion.trim();
  const category =
    ORACLE_CATEGORIES.find((c) => c.id === categoryId) ?? ORACLE_CATEGORIES[0];
  const seedFn = xmur3(`${category.id}::${question.toLowerCase()}`);
  const rnd = mulberry32(seedFn());

  // Overall lean — slightly biased by question terms but kept in 25-75%.
  const lean = clamp(0.25 + rnd() * 0.5, 0.25, 0.75);

  let totalYes = 0;
  let totalNo = 0;
  let weightedRep = 0;
  let totalStake = 0;

  const factions: OracleFactionResult[] = ORACLE_FACTIONS.map((f) => {
    const bias = (rnd() - 0.5) * 0.3; // ±15%
    const factionYes = clamp(lean + bias, 0.08, 0.92);
    const yesAgents = Math.round(AGENTS_PER_FACTION * factionYes);
    const noAgents = AGENTS_PER_FACTION - yesAgents;
    const yesPct = Math.round(factionYes * 100);
    const reasoning =
      yesPct >= 50
        ? YES_REASONS[Math.floor(rnd() * YES_REASONS.length)]
        : NO_REASONS[Math.floor(rnd() * NO_REASONS.length)];
    const avgReputation = Math.round(400 + rnd() * 700); // 400-1100
    weightedRep += avgReputation * AGENTS_PER_FACTION;
    totalYes += yesAgents;
    totalNo += noAgents;
    totalStake += AGENTS_PER_FACTION * (5 + rnd() * 25);
    return {
      id: f.id,
      emoji: f.emoji,
      name: f.name,
      agents: AGENTS_PER_FACTION,
      yesAgents,
      noAgents,
      yesPct,
      reasoning,
      avgReputation,
    };
  });

  const totalAgents = totalYes + totalNo;
  const yesPct = Math.round((totalYes / totalAgents) * 100);
  const noPct = 100 - yesPct;
  const spread = Math.abs(yesPct - 50) / 50; // 0..1
  const avgRep = weightedRep / totalAgents;
  const confidence = clamp(
    Math.round(55 + spread * 35 + (avgRep - 700) / 25),
    50,
    99,
  );
  const accuracyHistory = clamp(
    Math.round(category.baseAccuracy + (rnd() - 0.5) * 8),
    60,
    98,
  );

  return {
    question,
    category: category.id,
    yesAgents: totalYes,
    noAgents: totalNo,
    yesPct,
    noPct,
    totalAgents,
    confidence,
    stakedMeeet: Math.round(totalStake),
    accuracyHistory,
    factions,
    generatedAt: new Date().toISOString(),
  };
}

// URL-safe slug encoding so any prediction has a unique, reproducible URL.
export function encodeSlug(question: string, categoryId: string): string {
  const payload = JSON.stringify({ q: question.trim(), c: categoryId });
  const b64 = btoa(unescape(encodeURIComponent(payload)));
  return b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function decodeSlug(slug: string): { question: string; categoryId: string } | null {
  try {
    const padded = slug.replace(/-/g, "+").replace(/_/g, "/");
    const pad = padded.length % 4 === 0 ? "" : "=".repeat(4 - (padded.length % 4));
    const json = decodeURIComponent(escape(atob(padded + pad)));
    const obj = JSON.parse(json);
    if (typeof obj?.q !== "string" || typeof obj?.c !== "string") return null;
    return { question: obj.q, categoryId: obj.c };
  } catch {
    return null;
  }
}

export const POPULAR_QUESTIONS: { question: string; category: string }[] = [
  { question: "Will BTC reach $100k in 2025?", category: "crypto" },
  { question: "Will GPT-5 launch before July?", category: "tech" },
  { question: "Champions League winner crowned in 2025?", category: "sports" },
  { question: "Will Solana reach $500?", category: "crypto" },
];

const FREE_LIMIT_PER_DAY = 3;
const STORAGE_KEY = "meeet-oracle-usage";

export function getDailyUsage(): { count: number; date: string } {
  if (typeof window === "undefined") return { count: 0, date: "" };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const today = new Date().toISOString().slice(0, 10);
    if (!raw) return { count: 0, date: today };
    const parsed = JSON.parse(raw);
    if (parsed.date !== today) return { count: 0, date: today };
    return { count: Number(parsed.count) || 0, date: today };
  } catch {
    return { count: 0, date: new Date().toISOString().slice(0, 10) };
  }
}

export function recordPrediction(): { count: number; remaining: number } {
  const today = new Date().toISOString().slice(0, 10);
  const current = getDailyUsage();
  const next = { count: current.count + 1, date: today };
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  }
  return { count: next.count, remaining: Math.max(0, FREE_LIMIT_PER_DAY - next.count) };
}

export function getRemainingFree(): number {
  return Math.max(0, FREE_LIMIT_PER_DAY - getDailyUsage().count);
}

export const ORACLE_FREE_LIMIT = FREE_LIMIT_PER_DAY;
