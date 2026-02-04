import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function RunPage({
  params,
}: {
  params: Promise<{ runId: string }>;
}) {
  const { runId } = await params;
  const supabase = await createClient();

  const { data: run } = await supabase
    .from("task_runs")
    .select("id, task_id, worker_id, status, log_text, started_at, finished_at")
    .eq("id", runId)
    .maybeSingle();

  if (!run) {
    notFound();
  }

  const { data: artifacts } = await supabase
    .from("artifacts")
    .select("id, kind, public_url, created_at")
    .eq("task_run_id", runId)
    .order("created_at", { ascending: false });

  return (
    <main style={{ padding: 24, display: "grid", gap: 16 }}>
      <header style={{ display: "grid", gap: 6 }}>
        <div style={{ display: "flex", gap: 12, fontSize: 14 }}>
          <Link href="/projects">Projects</Link>
          <Link href="/workers">Workers</Link>
        </div>
        <h1 style={{ margin: 0, fontSize: 22 }}>Run {run.id.slice(0, 8)}</h1>
        <div style={{ fontSize: 13, opacity: 0.8 }}>Status: {run.status}</div>
      </header>

      <section
        style={{
          border: "1px solid #eee",
          borderRadius: 14,
          padding: 16,
          display: "grid",
          gap: 10,
          maxWidth: 960,
        }}
      >
        <div style={{ fontWeight: 700 }}>Artifacts</div>
        {(artifacts || []).length ? (
          <div style={{ display: "grid", gap: 8 }}>
            {(artifacts || []).map((a) => (
              <div
                key={a.id}
                style={{
                  display: "flex",
                  gap: 10,
                  justifyContent: "space-between",
                  alignItems: "center",
                  border: "1px solid #eee",
                  borderRadius: 12,
                  padding: 12,
                }}
              >
                <div style={{ display: "grid" }}>
                  <div style={{ fontSize: 13, fontWeight: 600 }}>{a.kind}</div>
                  <div style={{ fontSize: 12, opacity: 0.75 }}>{a.created_at}</div>
                </div>
                <a href={a.public_url} target="_blank" rel="noreferrer">
                  Open
                </a>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ fontSize: 13, opacity: 0.7 }}>No artifacts yet.</div>
        )}
      </section>

      <section
        style={{
          border: "1px solid #eee",
          borderRadius: 14,
          padding: 16,
          display: "grid",
          gap: 10,
          maxWidth: 960,
        }}
      >
        <div style={{ fontWeight: 700 }}>Log</div>
        <pre
          style={{
            margin: 0,
            padding: 12,
            borderRadius: 12,
            background: "#0f1115",
            color: "#e8e8e8",
            overflowX: "auto",
            fontSize: 12,
            lineHeight: 1.4,
            whiteSpace: "pre-wrap",
          }}
        >
          {run.log_text || "(empty)"}
        </pre>
      </section>
    </main>
  );
}
