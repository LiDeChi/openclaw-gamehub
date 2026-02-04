import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

async function createProject(formData: FormData) {
  "use server";

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("not_authenticated");
  }

  const name = String(formData.get("name") || "").trim();
  const repoUrl = String(formData.get("repoUrl") || "").trim();
  const defaultBranch = String(formData.get("defaultBranch") || "main").trim();

  if (!name || !repoUrl) {
    throw new Error("missing_fields");
  }

  await supabase.from("projects").insert({
    owner_id: user.id,
    name,
    repo_url: repoUrl,
    default_branch: defaultBranch || "main",
  });
}

export default async function ProjectsPage() {
  const supabase = await createClient();
  const { data: projects } = await supabase
    .from("projects")
    .select("id, name, repo_url, default_branch, created_at")
    .order("created_at", { ascending: false });

  return (
    <main style={{ padding: 24, display: "grid", gap: 16 }}>
      <header style={{ display: "flex", justifyContent: "space-between" }}>
        <h1 style={{ margin: 0, fontSize: 22 }}>Projects</h1>
        <div style={{ display: "flex", gap: 12, fontSize: 14 }}>
          <Link href="/workers">Workers</Link>
        </div>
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
        <div style={{ fontWeight: 700 }}>Create Project</div>
        <form action={createProject} style={{ display: "grid", gap: 10 }}>
          <input
            name="name"
            placeholder="Project name"
            style={{ padding: "10px 12px", borderRadius: 10, border: "1px solid #ddd" }}
            required
          />
          <input
            name="repoUrl"
            placeholder="GitHub repo URL (https://github.com/owner/repo)"
            style={{ padding: "10px 12px", borderRadius: 10, border: "1px solid #ddd" }}
            required
          />
          <input
            name="defaultBranch"
            placeholder="Default branch (main)"
            defaultValue="main"
            style={{ padding: "10px 12px", borderRadius: 10, border: "1px solid #ddd" }}
          />
          <button
            type="submit"
            style={{
              padding: "10px 12px",
              borderRadius: 10,
              border: "1px solid #222",
              background: "#222",
              color: "#fff",
              cursor: "pointer",
              width: 180,
            }}
          >
            Create
          </button>
        </form>
      </section>

      <section style={{ display: "grid", gap: 10, maxWidth: 960 }}>
        <div style={{ fontWeight: 700 }}>Existing Projects</div>
        <div style={{ border: "1px solid #eee", borderRadius: 14, overflow: "hidden" }}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1.2fr 2fr 0.6fr 1fr",
              background: "#fafafa",
              padding: 12,
              fontSize: 13,
              fontWeight: 600,
            }}
          >
            <div>Name</div>
            <div>Repo</div>
            <div>Branch</div>
            <div>Created</div>
          </div>
          {(projects || []).map((p) => (
            <div
              key={p.id}
              style={{
                display: "grid",
                gridTemplateColumns: "1.2fr 2fr 0.6fr 1fr",
                padding: 12,
                fontSize: 13,
                borderTop: "1px solid #eee",
              }}
            >
              <div>
                <Link href={`/projects/${p.id}`}>{p.name}</Link>
              </div>
              <div style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{p.repo_url}</div>
              <div>{p.default_branch}</div>
              <div>{p.created_at}</div>
            </div>
          ))}
          {projects && projects.length === 0 ? (
            <div style={{ padding: 12, fontSize: 13, opacity: 0.7 }}>No projects yet.</div>
          ) : null}
        </div>
      </section>
    </main>
  );
}
