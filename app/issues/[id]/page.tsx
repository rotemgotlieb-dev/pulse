import Link from "next/link";
import issuesData from "@/data/issues.json";
import componentsData from "@/data/components.json";
import { DeepDiveClient } from "./DeepDiveClient";
import type { DeepIssue } from "./DeepDiveClient";

type RouteParams = { params: Promise<{ id: string }> };

export default async function IssueDeepDivePage({ params }: RouteParams) {
  const { id } = await params;
  const issue = (issuesData as unknown as DeepIssue[]).find((i) => i.id === id);

  if (!issue) {
    return <NotFoundState id={id} />;
  }

  const component = (componentsData as { name: string; instanceCount: number }[]).find(
    (c) => c.name === issue.component,
  );
  const productionUsageCount = component?.instanceCount ?? 0;

  return (
    <DeepDiveClient issue={issue} productionUsageCount={productionUsageCount} />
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
