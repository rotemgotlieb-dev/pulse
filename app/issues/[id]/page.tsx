import Link from "next/link";
import issuesData from "@/data/issues.json";
import componentsData from "@/data/components.json";
import principlesData from "@/data/principles.json";
import { DeepDiveClient } from "./DeepDiveClient";
import type { DeepIssue, RelatedIssueDeepRef, PrincipleEntry } from "./DeepDiveClient";

type RouteParams = { params: Promise<{ id: string }> };

export default async function IssueDeepDivePage({ params }: RouteParams) {
  const { id } = await params;
  const allIssues = issuesData as unknown as DeepIssue[];
  const issue = allIssues.find((i) => i.id === id);

  if (!issue) {
    return <NotFoundState id={id} />;
  }

  const components = componentsData as { name: string; instanceCount: number }[];
  const compByName = Object.fromEntries(components.map((c) => [c.name, c]));
  const productionUsageCount = compByName[issue.component]?.instanceCount ?? 0;

  // Pre-resolve related issues server-side so the client component receives
  // ready-made cards (id, title, severity, component, productionUsageCount,
  // evidence). Pulled from the same dataset; the linked records are summaries
  // only — the deep-dive of a related issue is loaded on click via Next nav.
  const relatedIds = (issue as DeepIssue & { relatedIssueIds?: string[] }).relatedIssueIds ?? [];
  const relatedIssues: RelatedIssueDeepRef[] = relatedIds
    .map((rid) => allIssues.find((i) => i.id === rid))
    .filter((r): r is DeepIssue => Boolean(r))
    .map((r) => ({
      id: r.id,
      title: r.title,
      severity: r.severity,
      component: r.component,
      productionUsageCount: compByName[r.component]?.instanceCount ?? 0,
      affectedSessions: r.evidence?.affectedSessions ?? "n/a",
      recentSpike: r.evidence?.recentSpike ?? "",
    }));

  const principle: PrincipleEntry | null =
    (principlesData as Record<string, PrincipleEntry>)[issue.uxPrinciple] ?? null;

  return (
    <DeepDiveClient
      issue={issue}
      productionUsageCount={productionUsageCount}
      relatedIssues={relatedIssues}
      principle={principle}
    />
  );
}

function NotFoundState({ id }: { id: string }) {
  return (
    <div className="min-h-screen bg-paper text-ink grid place-items-center">
      <div style={{ textAlign: "center", maxWidth: 360 }}>
        <div
          style={{
            fontFamily: "var(--font-mono), monospace",
            fontSize: 11,
            letterSpacing: "0.10em",
            textTransform: "uppercase",
            color: "var(--slate)",
            marginBottom: 12,
          }}
        >
          Issue not found
        </div>
        <p
          style={{
            fontFamily: "var(--font-geist), sans-serif",
            fontSize: 16,
            color: "var(--graphite)",
            lineHeight: 1.5,
            marginBottom: 24,
          }}
        >
          No issue with the id <span style={{ fontFamily: "var(--font-mono), monospace", color: "var(--ink)" }}>{id}</span> in the current dataset.
        </p>
        <Link
          href="/"
          style={{
            fontFamily: "var(--font-geist), sans-serif",
            fontWeight: 500,
            fontSize: 14,
            color: "var(--accent)",
          }}
        >
          ← Back to canvas
        </Link>
      </div>
    </div>
  );
}
