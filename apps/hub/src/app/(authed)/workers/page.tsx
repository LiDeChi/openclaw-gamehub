import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import CreateWorkerCard from "./CreateWorkerCard";

export const dynamic = "force-dynamic";

export default async function WorkersPage() {
  const supabase = await createClient();
  const { data: workers } = await supabase
    .from("workers")
    .select("id, name, last_seen_at, created_at")
    .order("created_at", { ascending: false });

  return (
    <main style={{ padding: 24, display: "grid", gap: 16 }}>
      <header style={{ display: "flex", justifyContent: "space-between" }}>
        <h1 style={{ margin: 0, fontSize: 22 }}>Workers</h1>
        <div style={{ display: "flex", gap: 12, fontSize: 14 }}>
          <Link href="/projects">Projects</Link>
        </div>
      </header>

      <CreateWorkerCard />

      <section style={{ display: "grid", gap: 10, maxWidth: 720 }}>
        <div style={{ fontWeight: 700 }}>Existing Workers</div>
        <div style={{ border: "1px solid #eee", borderRadius: 14, overflow: "hidden" }}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr 1fr",
              gap: 0,
              background: "#fafafa",
              padding: 12,
              fontSize: 13,
              fontWeight: 600,
            }}
          >
            <div>Name</div>
            <div>Last Seen</div>
            <div>Created</div>
          </div>
          {(workers || []).map((w) => (
            <div
              key={w.id}
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr 1fr",
                padding: 12,
                fontSize: 13,
                borderTop: "1px solid #eee",
              }}
            >
              <div>{w.name}</div>
              <div>{w.last_seen_at ?? "-"}</div>
              <div>{w.created_at}</div>
            </div>
          ))}
          {workers && workers.length === 0 ? (
            <div style={{ padding: 12, fontSize: 13, opacity: 0.7 }}>No workers yet.</div>
          ) : null}
        </div>
      </section>

      <section style={{ maxWidth: 720, fontSize: 13, opacity: 0.85 }}>
        <div style={{ fontWeight: 700, marginBottom: 6 }}>Worker Join</div>
        <pre
          style={{
            margin: 0,
            padding: 12,
            borderRadius: 12,
            background: "#f6f6f6",
            overflowX: "auto",
          }}
        >
{`export HUB_URL=https://<your-hub-domain>
export WORKER_TOKEN=<token>

# (coming next) npx openclaw-worker`}
        </pre>
      </section>
    </main>
  );
}
