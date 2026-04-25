"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import Link from "next/link";
import { Sparkles, X, ArrowRight, AlertTriangle, Layers, TrendingUp, Users, Zap } from "lucide-react";
import { formatNumber, getSeverityColor } from "@/lib/utils";

import issuesData from "@/data/issues.json";
import healthData from "@/data/ux-health-scores.json";
import componentsData from "@/data/components.json";
import weeklyBriefData from "@/data/weekly-brief.json";

/* ─── Types ─── */
interface MiniCard {
  type: "issue" | "page" | "component";
  id: string;
  label: string;
  severity?: string;
  score?: number;
  href: string;
}

interface QA {
  question: string;
  answer: string;
  cards: MiniCard[];
  followUps: string[];
}

/* ─── Pre-built Q&A with REAL data ─── */
function buildQAPairs(): QA[] {
  const issues = issuesData as Array<{
    id: string; title: string; severity: string; page: string;
    component: string; affectedUsers: number; trend: number;
  }>;
  const health = healthData as {
    overall: Array<{ date: string; score: number }>;
    pages: Record<string, Array<{ date: string; score: number }>>;
  };
  const components = componentsData as Array<{
    id: string; name: string; health: number; issueCount: number; instanceCount: number;
  }>;
  const brief = weeklyBriefData as Array<{
    weekOf: string; overallScore: number; previousScore: number; delta: number;
    improved: Array<{ title: string; metric: string }>;
    degraded: Array<{ title: string; metric: string }>;
    topPriority: { title: string; estimatedImpact: string };
  }>;

  const criticals = issues.filter((i) => i.severity === "critical");
  const totalCriticalUsers = criticals.reduce((sum, i) => sum + i.affectedUsers, 0);
  const fastestGrowing = [...issues].sort((a, b) => b.trend - a.trend)[0];
  const overallScores = health.overall;
  const currentScore = overallScores[overallScores.length - 1].score;
  const startScore = overallScores[0].score;
  const lowestComponent = [...components].sort((a, b) => a.health - b.health)[0];
  const pageScores = Object.entries(health.pages).map(([name, scores]) => ({
    name,
    score: scores[scores.length - 1].score,
  }));
  const worstPage = [...pageScores].sort((a, b) => a.score - b.score)[0];
  const bestPage = [...pageScores].sort((a, b) => b.score - a.score)[0];
  const latestBrief = brief[0];

  return [
    {
      question: "What's the biggest UX issue right now?",
      answer: `The most urgent issue is **${fastestGrowing.title}** (${fastestGrowing.id}), trending **+${fastestGrowing.trend}%** week-over-week and affecting **${formatNumber(fastestGrowing.affectedUsers)} users**. It's on the ${fastestGrowing.page} page in the ${fastestGrowing.component} component. Pulse recommends prioritizing this fix — the estimated impact is a **~70% reduction** in related user friction.`,
      cards: [
        { type: "issue", id: fastestGrowing.id, label: fastestGrowing.title, severity: fastestGrowing.severity, href: `/issues/${fastestGrowing.id}` },
      ],
      followUps: ["Which page needs the most attention?", "How many users are affected by critical issues?"],
    },
    {
      question: "Which page needs the most attention?",
      answer: `**${worstPage.name}** has the lowest UX health score at **${worstPage.score}/100**, while **${bestPage.name}** leads at **${bestPage.score}/100**. The ${worstPage.name} has ${issues.filter((i) => i.page === worstPage.name && (i.severity === "critical" || i.severity === "high")).length} critical or high-severity issues driving the score down. Focusing fixes here would have the largest overall impact on product health.`,
      cards: [
        ...issues.filter((i) => i.page === worstPage.name && i.severity === "critical").slice(0, 2).map((i) => ({
          type: "issue" as const, id: i.id, label: i.title, severity: i.severity, href: `/issues/${i.id}`,
        })),
      ],
      followUps: ["What's the biggest UX issue right now?", "How is the overall UX health trending?"],
    },
    {
      question: "How is the overall UX health trending?",
      answer: `The overall UX health score has improved from **${startScore}** to **${currentScore}** over the last 30 days — a **+${currentScore - startScore} point** gain. The upward trend is driven by improvements on the Team Members page (+12 pts) and a resolved accessibility issue (ISS-018). However, **Onboarding** has declined from 78 to 69, pulling the average down.`,
      cards: [
        { type: "page", id: "onboarding", label: "Onboarding", score: pageScores.find((p) => p.name === "Onboarding")?.score, href: "/?page=Onboarding" },
        { type: "page", id: "team-members", label: "Team Members", score: pageScores.find((p) => p.name === "Team Members")?.score, href: "/?page=Team+Members" },
      ],
      followUps: ["What component has the lowest health?", "What improved this week?"],
    },
    {
      question: "What component has the lowest health?",
      answer: `**${lowestComponent.name}** has the lowest component health score at **${lowestComponent.health}/100** with **${lowestComponent.issueCount} open issues** across ${lowestComponent.instanceCount} instances. It's used on multiple pages, amplifying the impact of each bug. The second-lowest is **SubmitButton** at 41/100 — both need immediate attention.`,
      cards: [
        { type: "component", id: lowestComponent.id, label: lowestComponent.name, score: lowestComponent.health, href: `/components-health?highlight=${lowestComponent.id}` },
        { type: "component", id: "comp-005", label: "SubmitButton", score: 41, href: `/components-health?highlight=comp-005` },
      ],
      followUps: ["How many users are affected by critical issues?", "Which page needs the most attention?"],
    },
    {
      question: "How many users are affected by critical issues?",
      answer: `There are **${criticals.length} critical issues** affecting a combined **${formatNumber(totalCriticalUsers)} users**. The highest-impact is **${criticals[0].id}** (${formatNumber(criticals[0].affectedUsers)} users) on ${criticals[0].page}, followed by **${criticals[1].id}** (${formatNumber(criticals[1].affectedUsers)} users) on ${criticals[1].page}. All three critical issues have AI-generated fixes available.`,
      cards: criticals.map((i) => ({
        type: "issue" as const, id: i.id, label: i.title, severity: i.severity, href: `/issues/${i.id}`,
      })),
      followUps: ["What's the biggest UX issue right now?", "What improved this week?"],
    },
    {
      question: "What improved this week?",
      answer: `This week the overall score rose from **${latestBrief.previousScore}** to **${latestBrief.overallScore}** (+${latestBrief.delta} pts). Key wins: **${latestBrief.improved[0].title}** (${latestBrief.improved[0].metric}) and **${latestBrief.improved[1].title}** (${latestBrief.improved[1].metric}). The top priority remains **${latestBrief.topPriority.title}**.`,
      cards: [
        { type: "issue", id: "ISS-018", label: "Dashboard empty state — resolved", severity: "low", href: "/issues/ISS-018" },
      ],
      followUps: ["How is the overall UX health trending?", "Which page needs the most attention?"],
    },
  ];
}

/* ─── Mini Card ─── */
function MiniCardLink({ card }: { card: MiniCard }) {
  const icon = card.type === "issue" ? (
    <AlertTriangle className="w-3 h-3 shrink-0" style={{ color: card.severity ? getSeverityColor(card.severity) : "var(--text-tertiary)" }} />
  ) : card.type === "component" ? (
    <Layers className="w-3 h-3 shrink-0 text-info" />
  ) : (
    <TrendingUp className="w-3 h-3 shrink-0 text-accent" />
  );

  return (
    <Link
      href={card.href}
      className="flex items-center gap-2 px-2.5 py-1.5 rounded-[var(--radius-sm)] bg-bg-hover/60 border border-border-subtle hover:border-border-default hover:bg-bg-hover transition-all text-[11px] group/card"
      style={{ transitionDuration: "var(--duration-micro)" }}
    >
      {icon}
      <span className="text-text-secondary group-hover/card:text-text-primary transition-colors truncate max-w-[240px]">
        {card.type === "issue" && <span className="font-mono text-text-tertiary mr-1">{card.id}</span>}
        {card.label}
      </span>
      {card.score !== undefined && (
        <span className="ml-auto font-mono text-[10px] text-text-tertiary">{card.score}</span>
      )}
      <ArrowRight className="w-3 h-3 text-text-tertiary opacity-0 group-hover/card:opacity-100 transition-opacity shrink-0" />
    </Link>
  );
}

/* ─── Typing Indicator ─── */
function TypingIndicator() {
  return (
    <div className="flex items-center gap-1.5 px-3 py-2">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="w-1.5 h-1.5 rounded-full bg-accent"
          style={{
            animation: "ask-pulse-dot 1.4s ease-in-out infinite",
            animationDelay: `${i * 0.16}s`,
          }}
        />
      ))}
    </div>
  );
}

/* ─── Format markdown bold ─── */
function formatBold(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={i} className="text-text-primary font-semibold">{part.slice(2, -2)}</strong>;
    }
    return <span key={i}>{part}</span>;
  });
}

/* ─── Main Component ─── */
export function AskPulse() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Array<{ role: "assistant" | "user"; content: string; cards?: MiniCard[]; followUps?: string[] }>>([]);
  const [isTyping, setIsTyping] = useState(false);
  const [hasUnread, setHasUnread] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);
  const qaPairs = useRef(buildQAPairs());

  const scrollToBottom = useCallback(() => {
    setTimeout(() => {
      if (scrollRef.current) {
        scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
      }
    }, 50);
  }, []);

  const handleQuestion = useCallback((question: string) => {
    const qa = qaPairs.current.find((q) => q.question === question);
    if (!qa) return;

    setMessages((prev) => [...prev, { role: "user", content: question }]);
    setIsTyping(true);
    scrollToBottom();

    const delay = 800 + Math.random() * 600;
    setTimeout(() => {
      setIsTyping(false);
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: qa.answer, cards: qa.cards, followUps: qa.followUps },
      ]);
      scrollToBottom();
    }, delay);
  }, [scrollToBottom]);

  const handleOpen = useCallback(() => {
    setIsOpen(true);
    setHasUnread(false);
    if (messages.length === 0) {
      setMessages([{
        role: "assistant",
        content: "Hi! I'm **Pulse AI**. I can help you understand your UX health data, find critical issues, and surface insights. What would you like to know?",
        followUps: [
          "What's the biggest UX issue right now?",
          "How is the overall UX health trending?",
          "How many users are affected by critical issues?",
        ],
      }]);
    }
  }, [messages.length]);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  const suggestedChips = qaPairs.current.map((q) => q.question);

  return (
    <>
      {/* Floating trigger button */}
      <button
        onClick={() => isOpen ? setIsOpen(false) : handleOpen()}
        className="fixed bottom-6 right-6 z-[60] w-[52px] h-[52px] rounded-full flex items-center justify-center shadow-lg transition-all cursor-pointer hover:scale-105 active:scale-95"
        style={{
          background: "var(--accent)",
          boxShadow: "0 4px 24px rgba(0, 229, 199, 0.3), 0 0 0 0 rgba(0, 229, 199, 0.2)",
          transitionDuration: "var(--duration-micro)",
        }}
        aria-label={isOpen ? "Close Pulse AI" : "Ask Pulse AI"}
      >
        {isOpen ? (
          <X className="w-5 h-5 text-bg-app" />
        ) : (
          <Sparkles className="w-5 h-5 text-bg-app" />
        )}
        {/* Notification dot */}
        {!isOpen && hasUnread && (
          <span
            className="absolute top-0 right-0 w-3 h-3 rounded-full border-2"
            style={{
              background: "var(--critical)",
              borderColor: "var(--bg-app)",
            }}
          />
        )}
      </button>

      {/* Panel */}
      {isOpen && (
        <div
          className="fixed bottom-[88px] right-6 z-[59] flex flex-col border rounded-[var(--radius-lg)] overflow-hidden"
          style={{
            width: 420,
            height: 520,
            background: "var(--bg-card)",
            borderColor: "var(--border-default)",
            boxShadow: "0 16px 64px rgba(0, 0, 0, 0.4), 0 0 0 1px rgba(0, 229, 199, 0.06)",
            animation: "ask-pulse-panel-in 300ms var(--ease-out) both",
          }}
        >
          {/* Header */}
          <div
            className="flex items-center gap-3 px-4 py-3 border-b shrink-0"
            style={{ borderColor: "var(--border-subtle)" }}
          >
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center"
              style={{ background: "var(--accent-dim)" }}
            >
              <Sparkles className="w-4 h-4 text-accent" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-[13px] font-semibold text-text-primary">Ask Pulse</h3>
              <p className="text-[10px] text-text-tertiary">AI UX Intelligence Assistant</p>
            </div>
            <div className="flex items-center gap-1.5">
              <Zap className="w-3 h-3 text-accent" />
              <span className="text-[10px] font-mono text-accent">Live</span>
            </div>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
            {messages.map((msg, i) => (
              <div key={i} className={msg.role === "user" ? "flex justify-end" : ""}>
                {msg.role === "user" ? (
                  <div
                    className="max-w-[85%] px-3 py-2 rounded-[var(--radius-md)] text-[13px] leading-relaxed"
                    style={{
                      background: "var(--accent-dim)",
                      color: "var(--text-primary)",
                      borderBottomRightRadius: "4px",
                    }}
                  >
                    {msg.content}
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div
                      className="px-3 py-2 rounded-[var(--radius-md)] text-[13px] leading-relaxed text-text-secondary"
                      style={{
                        background: "var(--bg-hover)",
                        borderBottomLeftRadius: "4px",
                      }}
                    >
                      {formatBold(msg.content)}
                    </div>

                    {/* Mini cards */}
                    {msg.cards && msg.cards.length > 0 && (
                      <div className="space-y-1 pl-1">
                        {msg.cards.map((card) => (
                          <MiniCardLink key={card.id} card={card} />
                        ))}
                      </div>
                    )}

                    {/* Follow-up chips */}
                    {msg.followUps && msg.followUps.length > 0 && i === messages.length - 1 && !isTyping && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {msg.followUps.map((q) => (
                          <button
                            key={q}
                            onClick={() => handleQuestion(q)}
                            className="px-2.5 py-1 rounded-full text-[11px] font-medium border transition-all cursor-pointer hover:border-accent hover:text-accent"
                            style={{
                              background: "var(--bg-card)",
                              borderColor: "var(--border-default)",
                              color: "var(--text-secondary)",
                              transitionDuration: "var(--duration-micro)",
                            }}
                          >
                            {q}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}

            {isTyping && (
              <div
                className="inline-block rounded-[var(--radius-md)]"
                style={{ background: "var(--bg-hover)", borderBottomLeftRadius: "4px" }}
              >
                <TypingIndicator />
              </div>
            )}
          </div>

          {/* Quick questions footer */}
          <div
            className="shrink-0 px-4 py-2.5 border-t"
            style={{ borderColor: "var(--border-subtle)" }}
          >
            <p className="text-[9px] text-text-tertiary uppercase tracking-wider mb-1.5 font-medium">Suggested</p>
            <div className="flex flex-wrap gap-1">
              {suggestedChips.slice(0, 3).map((q) => (
                <button
                  key={q}
                  onClick={() => handleQuestion(q)}
                  className="px-2 py-0.5 rounded-full text-[10px] border transition-all cursor-pointer hover:border-accent hover:text-accent truncate max-w-[180px]"
                  style={{
                    background: "transparent",
                    borderColor: "var(--border-subtle)",
                    color: "var(--text-tertiary)",
                    transitionDuration: "var(--duration-micro)",
                  }}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
