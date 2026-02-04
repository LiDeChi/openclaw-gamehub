"use client";

import { useState } from "react";

export default function CreateWorkerCard() {
  const [name, setName] = useState("my-worker");
  const [token, setToken] = useState<string | null>(null);
  const [workerId, setWorkerId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function createWorker() {
    setLoading(true);
    setError(null);
    setToken(null);
    setWorkerId(null);

    const res = await fetch("/api/workers/create", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name }),
    });

    const data = (await res.json().catch(() => null)) as
      | { token: string; workerId: string; error?: string }
      | null;
    if (!res.ok) {
      setError(data?.error || `http_${res.status}`);
      setLoading(false);
      return;
    }

    if (!data) {
      setError("bad_json");
      setLoading(false);
      return;
    }

    setToken(data.token);
    setWorkerId(data.workerId);
    setLoading(false);
  }

  return (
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
      <div style={{ fontWeight: 700 }}>Create a Worker Token</div>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="worker name"
          style={{ padding: "10px 12px", borderRadius: 10, border: "1px solid #ddd" }}
        />
        <button
          onClick={createWorker}
          disabled={loading}
          style={{
            padding: "10px 12px",
            borderRadius: 10,
            border: "1px solid #222",
            background: "#222",
            color: "#fff",
            cursor: "pointer",
          }}
        >
          {loading ? "Creating..." : "Create"}
        </button>
      </div>

      {error ? <div style={{ color: "#b00020", fontSize: 14 }}>{error}</div> : null}

      {token ? (
        <div style={{ display: "grid", gap: 8 }}>
          <div style={{ fontSize: 13, opacity: 0.8 }}>
            Token is shown once. Copy it now.
          </div>
          <pre
            style={{
              margin: 0,
              padding: 12,
              borderRadius: 12,
              background: "#f6f6f6",
              overflowX: "auto",
              fontSize: 13,
            }}
          >
            {token}
          </pre>
          <div style={{ fontSize: 13, opacity: 0.8 }}>
            workerId: <code>{workerId}</code>
          </div>
        </div>
      ) : null}
    </section>
  );
}
