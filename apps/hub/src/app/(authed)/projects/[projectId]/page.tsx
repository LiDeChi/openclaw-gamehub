import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

async function queueBuild(projectId: string) {
  "use server";

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("not_authenticated");
  }

  await supabase.from("tasks").insert({
    project_id: projectId,
    created_by: user.id,
    type: "build_web",
    payload: {},
    status: "queued",
  });
}

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;

  const supabase = await createClient();
  const { data: project } = await supabase
    .from("projects")
    .select("id, name, repo_url, default_branch, created_at")
    .eq("id", projectId)
    .maybeSingle();

  if (!project) {
    notFound();
  }

  const { data: tasks } = await supabase
    .from("tasks")
    .select("id, type, status, created_at, claimed_at")
    .eq("project_id", projectId)
    .order("created_at", { ascending: false })
    .limit(20);

  type RunRow = {
    id: string;
    task_id: string;
    status: string;
    started_at: string | null;
    finished_at: string | null;
  };

  const taskIds = (tasks || []).map((t) => t.id);
  const runs: RunRow[] = taskIds.length
    ? (
        (
          await supabase
            .from("task_runs")
            .select("id, task_id, status, started_at, finished_at")
            .in("task_id", taskIds)
            .order("started_at", { ascending: false })
        ).data ?? []
      )
    : [];

  const latestRunByTask = new Map<string, RunRow>();
  for (const r of runs) {
    if (!latestRunByTask.has(r.task_id)) {
      latestRunByTask.set(r.task_id, r);
    }
  }

  return (
    <main style={{ padding: 24, display: "grid", gap: 16 }}>
      <header style={{ display: "grid", gap: 6 }}>
        <div style={{ display: "flex", gap: 12, fontSize: 14 }}>
          <Link href="/projects">Projects</Link>
          <Link href="/workers">Workers</Link>
        </div>
        <h1 style={{ margin: 0, fontSize: 22 }}>{project.name}</h1>
        <div style={{ fontSize: 13, opacity: 0.8 }}>{project.repo_url}</div>
      </header>

      <section
        style={{
          border: "1px solid #eee",
          borderRadius: 14,
          padding: 16,
          display: "grid",
          gap: 10,
          maxWidth: 720,
        }}
      >
        <div style={{ fontWeight: 700 }}>Actions</div>
        <form action={queueBuild.bind(null, projectId)}>
          <button
            type="submit"
            style={{
              padding: "10px 12px",
              borderRadius: 10,
              border: "1px solid #222",
              background: "#222",
              color: "#fff",
              cursor: "pointer",
            }}
          >
            Queue Web Build
          </button>
        </form>
        <div style={{ fontSize: 13, opacity: 0.8 }}>
          A connected worker will claim this task and upload a preview artifact.
        </div>
      </section>

      <section style={{ display: "grid", gap: 10, maxWidth: 960 }}>
        <div style={{ fontWeight: 700 }}>Recent Tasks</div>
        <div style={{ border: "1px solid #eee", borderRadius: 14, overflow: "hidden" }}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 0.8fr 0.9fr 1fr 0.7fr",
              background: "#fafafa",
              padding: 12,
              fontSize: 13,
              fontWeight: 600,
            }}
          >
            <div>Task ID</div>
            <div>Type</div>
            <div>Status</div>
            <div>Created</div>
            <div>Run</div>
          </div>
          {(tasks || []).map((t) => {
            const run = latestRunByTask.get(t.id);
            return (
              <div
                key={t.id}
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 0.8fr 0.9fr 1fr 0.7fr",
                  padding: 12,
                  fontSize: 13,
                  borderTop: "1px solid #eee",
                }}
              >
                <div style={{ fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace" }}>
                  {t.id.slice(0, 8)}
                </div>
                <div>{t.type}</div>
                <div>{t.status}</div>
                <div>{t.created_at}</div>
                <div>
                  {run ? <Link href={`/runs/${run.id}`}>{run.id.slice(0, 8)}</Link> : "-"}
                </div>
              </div>
            );
          })}
          {tasks && tasks.length === 0 ? (
            <div style={{ padding: 12, fontSize: 13, opacity: 0.7 }}>No tasks yet.</div>
          ) : null}
        </div>
      </section>
    </main>
  );
}
