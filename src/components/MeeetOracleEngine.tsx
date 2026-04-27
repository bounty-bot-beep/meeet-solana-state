import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Sparkles,
  Loader2,
  Brain,
  TrendingUp,
  Users,
  Coins,
  Target,
  History,
  Copy,
  Send,
  ArrowRight,
  ThumbsUp,
  ThumbsDown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import {
  ORACLE_CATEGORIES,
  ORACLE_TOTAL_AGENTS,
  ORACLE_FREE_LIMIT,
  POPULAR_QUESTIONS,
  encodeSlug,
  getRemainingFree,
  predict,
  recordPrediction,
  type OracleResult,
} from "@/lib/oracle-engine";
import { cn } from "@/lib/utils";

type Phase = "idle" | "voting" | "result";

interface MeeetOracleEngineProps {
  initialQuestion?: string;
  initialCategory?: string;
  autoRun?: boolean;
  showInput?: boolean;
  variant?: "home" | "page";
}

const VOTING_DURATION_MS = 4000;
const VOTING_TICK_MS = 50;

const MeeetOracleEngine = ({
  initialQuestion = "",
  initialCategory = "crypto",
  autoRun = false,
  showInput = true,
  variant = "home",
}: MeeetOracleEngineProps) => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [question, setQuestion] = useState(initialQuestion);
  const [category, setCategory] = useState(initialCategory);
  const [phase, setPhase] = useState<Phase>("idle");
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<OracleResult | null>(null);
  const [userVote, setUserVote] = useState<"yes" | "no" | null>(null);
  const [remainingFree, setRemainingFree] = useState<number>(ORACLE_FREE_LIMIT);
  const intervalRef = useRef<number | null>(null);

  useEffect(() => {
    setRemainingFree(getRemainingFree());
  }, []);

  const shareUrl = useMemo(() => {
    if (!result) return "";
    if (typeof window === "undefined") return "";
    return `${window.location.origin}/oracle/q/${encodeSlug(result.question, result.category)}`;
  }, [result]);

  const shareText = useMemo(() => {
    if (!result) return "";
    const lean = result.yesPct >= 50 ? "YES" : "NO";
    return `🔮 1,020 MEEET AI agents say ${lean} (${Math.max(result.yesPct, result.noPct)}%) — "${result.question}"`;
  }, [result]);

  const stopVoting = () => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  useEffect(() => stopVoting, []);

  const runPrediction = (q: string, cat: string, opts?: { skipQuota?: boolean }) => {
    const trimmed = q.trim();
    if (!trimmed) {
      toast({ title: "Ask a question first", description: "Type something to ask the oracle.", variant: "destructive" });
      return;
    }
    if (trimmed.length < 8) {
      toast({ title: "Make it a real question", description: "At least 8 characters please.", variant: "destructive" });
      return;
    }
    if (!opts?.skipQuota && getRemainingFree() <= 0) {
      toast({
        title: "Daily free limit reached",
        description: "Upgrade to Pro for unlimited predictions.",
        variant: "destructive",
      });
      return;
    }

    setPhase("voting");
    setProgress(0);
    setResult(null);
    setUserVote(null);
    stopVoting();

    const start = Date.now();
    intervalRef.current = window.setInterval(() => {
      const elapsed = Date.now() - start;
      const pct = Math.min(100, (elapsed / VOTING_DURATION_MS) * 100);
      setProgress(pct);
      if (elapsed >= VOTING_DURATION_MS) {
        stopVoting();
        const r = predict(trimmed, cat);
        setResult(r);
        setPhase("result");
        if (!opts?.skipQuota) {
          const usage = recordPrediction();
          setRemainingFree(usage.remaining);
        }
      }
    }, VOTING_TICK_MS);
  };

  // Auto-run for unique-URL detail view.
  useEffect(() => {
    if (autoRun && initialQuestion) {
      runPrediction(initialQuestion, initialCategory, { skipQuota: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoRun, initialQuestion, initialCategory]);

  const handleAsk = () => runPrediction(question, category);

  const handlePopular = (q: string, cat: string) => {
    setQuestion(q);
    setCategory(cat);
    runPrediction(q, cat);
  };

  const handleCopyLink = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast({ title: "Link copied", description: "Share it anywhere." });
    } catch {
      toast({ title: "Copy failed", variant: "destructive" });
    }
  };

  const handleShareX = () => {
    if (!shareUrl) return;
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`;
    window.open(url, "_blank", "noopener,noreferrer,width=600,height=420");
  };

  const handleShareTelegram = () => {
    if (!shareUrl) return;
    const url = `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareText)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const handleUserVote = (vote: "yes" | "no") => {
    if (!result || userVote) return;
    setUserVote(vote);
    toast({
      title: vote === "yes" ? "You voted YES" : "You voted NO",
      description: "Earn $MEEET when the market resolves in your favor.",
    });
  };

  const goToPermalink = () => {
    if (!result) return;
    navigate(`/oracle/q/${encodeSlug(result.question, result.category)}`);
  };

  const animatedYes = phase === "voting"
    ? Math.round(progress * 0.5)
    : result?.yesPct ?? 50;
  const animatedNo = 100 - animatedYes;
  const animatedAgents = phase === "voting"
    ? Math.round((progress / 100) * ORACLE_TOTAL_AGENTS)
    : result?.totalAgents ?? 0;

  return (
    <section
      className={cn(
        "px-4",
        variant === "home" ? "py-10" : "py-6",
      )}
    >
      <div className="max-w-3xl mx-auto">
        <div className="relative rounded-2xl border border-primary/30 bg-gradient-to-br from-purple-500/10 via-card/70 to-blue-500/10 backdrop-blur-sm p-6 md:p-8 overflow-hidden">
          <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-purple-500/10 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-blue-500/10 blur-3xl pointer-events-none" />

          <div className="relative">
            {/* Header */}
            <div className="flex items-center gap-2 mb-3">
              <Sparkles className="w-5 h-5 text-primary" />
              <span className="text-xs font-bold uppercase tracking-wider text-primary">
                MEEET Oracle
              </span>
              <Badge variant="outline" className="ml-auto text-[10px]">
                {ORACLE_TOTAL_AGENTS.toLocaleString()} AI agents · live
              </Badge>
            </div>
            <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-2 leading-tight">
              Ask 1,020 AI Agents
            </h2>
            <p className="text-sm text-muted-foreground mb-5">
              Get an instant consensus prediction across 6 factions. No sign-up.
            </p>

            {showInput && (
              <>
                {/* Input */}
                <div className="flex flex-col sm:flex-row gap-2 mb-3">
                  <Input
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && phase !== "voting") handleAsk();
                    }}
                    placeholder="Will BTC reach $100k in 2025?"
                    className="h-12 text-base bg-background/60"
                    disabled={phase === "voting"}
                    aria-label="Question for the oracle"
                  />
                  <Button
                    onClick={handleAsk}
                    disabled={phase === "voting"}
                    className="h-12 px-6 bg-purple-600 hover:bg-purple-700 text-white font-semibold gap-2"
                  >
                    {phase === "voting" ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Voting…
                      </>
                    ) : (
                      <>
                        <Brain className="w-4 h-4" />
                        Ask Oracle
                      </>
                    )}
                  </Button>
                </div>

                {/* Categories */}
                <div className="flex flex-wrap gap-1.5 mb-4">
                  {ORACLE_CATEGORIES.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => setCategory(c.id)}
                      disabled={phase === "voting"}
                      className={cn(
                        "px-3 py-1 rounded-full border text-xs transition-colors",
                        category === c.id
                          ? "border-primary/60 bg-primary/15 text-foreground"
                          : "border-border/50 bg-card/40 text-muted-foreground hover:text-foreground hover:border-primary/30",
                      )}
                    >
                      <span className="mr-1">{c.emoji}</span>
                      {c.label}
                    </button>
                  ))}
                </div>

                {/* Daily quota hint */}
                <p className="text-[11px] text-muted-foreground mb-4">
                  Free: {remainingFree}/{ORACLE_FREE_LIMIT} predictions left today.{" "}
                  <Link to="/pricing" className="text-primary hover:underline">
                    Upgrade for unlimited →
                  </Link>
                </p>

                {/* Popular */}
                {phase === "idle" && !result && (
                  <div className="flex flex-wrap gap-1.5">
                    <span className="text-[11px] text-muted-foreground self-center mr-1">
                      Popular:
                    </span>
                    {POPULAR_QUESTIONS.map((p) => (
                      <button
                        key={p.question}
                        onClick={() => handlePopular(p.question, p.category)}
                        className="px-2.5 py-1 rounded-full border border-border/40 bg-card/30 text-[11px] text-muted-foreground hover:text-foreground hover:border-primary/30 transition-colors"
                      >
                        {p.question}
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}

            {/* Voting animation */}
            {phase === "voting" && (
              <div
                role="status"
                aria-live="polite"
                className="mt-6 space-y-3 rounded-xl border border-primary/20 bg-card/50 p-5"
              >
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="flex items-center gap-2">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
                    Tallying votes from {ORACLE_TOTAL_AGENTS.toLocaleString()} agents…
                  </span>
                  <span className="font-mono">{animatedAgents.toLocaleString()}</span>
                </div>
                <div className="relative h-7 rounded-full overflow-hidden bg-red-500/25">
                  <div
                    className="absolute inset-y-0 left-0 bg-green-500/60 transition-[width] duration-100 ease-linear"
                    style={{ width: `${animatedYes}%` }}
                  />
                  <div className="absolute inset-0 flex items-center justify-between px-3 text-xs font-bold text-white tabular-nums">
                    <span>YES {animatedYes}%</span>
                    <span>NO {animatedNo}%</span>
                  </div>
                </div>
                <div className="h-1 rounded-full bg-muted/40 overflow-hidden">
                  <div
                    className="h-full bg-primary transition-[width] duration-100 ease-linear"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            )}

            {/* Result */}
            {phase === "result" && result && (
              <ResultPanel
                result={result}
                userVote={userVote}
                onVote={handleUserVote}
                onCopyLink={handleCopyLink}
                onShareX={handleShareX}
                onShareTelegram={handleShareTelegram}
                shareUrl={shareUrl}
                onPermalink={variant === "home" ? goToPermalink : undefined}
              />
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

interface ResultPanelProps {
  result: OracleResult;
  userVote: "yes" | "no" | null;
  onVote: (v: "yes" | "no") => void;
  onCopyLink: () => void;
  onShareX: () => void;
  onShareTelegram: () => void;
  shareUrl: string;
  onPermalink?: () => void;
}

const ResultPanel = ({
  result,
  userVote,
  onVote,
  onCopyLink,
  onShareX,
  onShareTelegram,
  shareUrl,
  onPermalink,
}: ResultPanelProps) => {
  const winner = result.yesPct >= 50 ? "YES" : "NO";
  const winnerPct = Math.max(result.yesPct, result.noPct);

  return (
    <div className="mt-6 space-y-5">
      {/* Headline */}
      <div className="rounded-xl border border-primary/30 bg-card/60 p-5">
        <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">
          Consensus
        </p>
        <h3 className="text-base md:text-lg font-medium text-foreground mb-3">
          {result.question}
        </h3>
        <div className="flex items-baseline gap-3 mb-3">
          <span
            className={cn(
              "text-4xl md:text-5xl font-bold",
              winner === "YES" ? "text-green-400" : "text-red-400",
            )}
          >
            {winner}
          </span>
          <span className="text-2xl font-bold text-foreground tabular-nums">
            {winnerPct}%
          </span>
        </div>
        <div className="relative h-7 rounded-full overflow-hidden bg-red-500/25 mb-2">
          <div
            className="absolute inset-y-0 left-0 bg-green-500/60 transition-all duration-700"
            style={{ width: `${result.yesPct}%` }}
          />
          <div className="absolute inset-0 flex items-center justify-between px-3 text-xs font-bold text-white tabular-nums">
            <span>YES {result.yesPct}%</span>
            <span>NO {result.noPct}%</span>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-4 text-xs">
          <Stat icon={<Users className="w-3.5 h-3.5" />} label="Agents" value={result.totalAgents.toLocaleString()} />
          <Stat icon={<Coins className="w-3.5 h-3.5" />} label="$MEEET staked" value={result.stakedMeeet.toLocaleString()} />
          <Stat icon={<Target className="w-3.5 h-3.5" />} label="Confidence" value={`${result.confidence}%`} />
          <Stat icon={<History className="w-3.5 h-3.5" />} label="Accuracy" value={`${result.accuracyHistory}%`} />
        </div>
      </div>

      {/* Faction breakdown */}
      <div className="rounded-xl border border-border/50 bg-card/40 p-5">
        <div className="flex items-center gap-2 mb-3">
          <TrendingUp className="w-4 h-4 text-primary" />
          <h4 className="text-sm font-semibold">Faction breakdown</h4>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {result.factions.map((f) => (
            <div key={f.id} className="rounded-lg border border-border/40 bg-background/40 p-3">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-sm font-medium text-foreground flex items-center gap-1.5">
                  <span className="text-base">{f.emoji}</span>
                  {f.name}
                </span>
                <Badge
                  variant="outline"
                  className={cn(
                    "text-[10px]",
                    f.yesPct >= 50 ? "border-green-500/40 text-green-400" : "border-red-500/40 text-red-400",
                  )}
                >
                  {f.yesPct >= 50 ? "YES" : "NO"} {Math.max(f.yesPct, 100 - f.yesPct)}%
                </Badge>
              </div>
              <div className="relative h-2 rounded-full overflow-hidden bg-red-500/20 mb-2">
                <div
                  className="absolute inset-y-0 left-0 bg-green-500/60"
                  style={{ width: `${f.yesPct}%` }}
                />
              </div>
              <p className="text-[11px] text-muted-foreground leading-snug">{f.reasoning}</p>
              <p className="text-[10px] text-muted-foreground/70 mt-1">
                {f.agents} agents · avg rep {f.avgReputation}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* User vote (gamification) */}
      <div className="rounded-xl border border-border/50 bg-card/40 p-4 flex flex-col sm:flex-row items-center gap-3">
        <span className="text-sm text-foreground font-medium">What do you think?</span>
        <div className="flex gap-2 flex-1">
          <Button
            size="sm"
            variant={userVote === "yes" ? "default" : "outline"}
            className={cn(
              "gap-1.5 flex-1 sm:flex-none",
              userVote === "yes" && "bg-green-600 hover:bg-green-700",
            )}
            onClick={() => onVote("yes")}
            disabled={!!userVote}
          >
            <ThumbsUp className="w-3.5 h-3.5" /> YES
          </Button>
          <Button
            size="sm"
            variant={userVote === "no" ? "default" : "outline"}
            className={cn(
              "gap-1.5 flex-1 sm:flex-none",
              userVote === "no" && "bg-red-600 hover:bg-red-700",
            )}
            onClick={() => onVote("no")}
            disabled={!!userVote}
          >
            <ThumbsDown className="w-3.5 h-3.5" /> NO
          </Button>
        </div>
        {userVote && (
          <span className="text-xs text-muted-foreground">
            Locked. +5 $MEEET if correct.
          </span>
        )}
      </div>

      {/* Share + permalink */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-muted-foreground mr-1">Share:</span>
        <Button size="sm" variant="outline" className="h-8 gap-1.5" onClick={onShareX}>
          <span className="font-bold">𝕏</span> Twitter
        </Button>
        <Button size="sm" variant="outline" className="h-8 gap-1.5" onClick={onShareTelegram}>
          <Send className="w-3.5 h-3.5" /> Telegram
        </Button>
        <Button size="sm" variant="outline" className="h-8 gap-1.5" onClick={onCopyLink}>
          <Copy className="w-3.5 h-3.5" /> Copy link
        </Button>
        {onPermalink && (
          <Button size="sm" variant="ghost" className="h-8 gap-1.5 ml-auto" onClick={onPermalink}>
            View permalink <ArrowRight className="w-3.5 h-3.5" />
          </Button>
        )}
      </div>
      {shareUrl && (
        <p className="text-[10px] text-muted-foreground/80 truncate font-mono">{shareUrl}</p>
      )}
    </div>
  );
};

const Stat = ({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) => (
  <div className="rounded-lg bg-background/40 border border-border/40 px-3 py-2">
    <div className="flex items-center gap-1.5 text-muted-foreground mb-0.5">
      {icon}
      <span className="text-[10px] uppercase tracking-wider">{label}</span>
    </div>
    <div className="text-sm font-bold text-foreground tabular-nums">{value}</div>
  </div>
);

export default MeeetOracleEngine;
