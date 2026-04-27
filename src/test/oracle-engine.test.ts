import { describe, it, expect } from "vitest";
import {
  ORACLE_TOTAL_AGENTS,
  decodeSlug,
  encodeSlug,
  predict,
} from "@/lib/oracle-engine";

describe("oracle-engine", () => {
  it("predicts deterministically for the same question + category", () => {
    const a = predict("Will BTC reach $100k in 2025?", "crypto");
    const b = predict("Will BTC reach $100k in 2025?", "crypto");
    expect(a.yesPct).toBe(b.yesPct);
    expect(a.factions.map((f) => f.yesPct)).toEqual(b.factions.map((f) => f.yesPct));
  });

  it("aggregates exactly 1,020 agents across factions", () => {
    const r = predict("Champions League winner?", "sports");
    expect(r.totalAgents).toBe(ORACLE_TOTAL_AGENTS);
    expect(r.yesAgents + r.noAgents).toBe(ORACLE_TOTAL_AGENTS);
  });

  it("yields different distributions for different questions", () => {
    const a = predict("Will GPT-5 launch before July?", "tech");
    const b = predict("Will Solana reach $500?", "crypto");
    expect(a.yesPct === b.yesPct && a.confidence === b.confidence).toBe(false);
  });

  it("round-trips slug encoding", () => {
    const slug = encodeSlug("Will BTC reach $100k in 2025?", "crypto");
    expect(slug).not.toContain("+");
    expect(slug).not.toContain("/");
    expect(slug).not.toContain("=");
    const decoded = decodeSlug(slug);
    expect(decoded).toEqual({ question: "Will BTC reach $100k in 2025?", categoryId: "crypto" });
  });

  it("rejects malformed slugs", () => {
    expect(decodeSlug("$$$invalid$$$")).toBeNull();
  });
});
