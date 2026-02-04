"use client";

import { useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/browser";

export default function LoginForm() {
  const supabase = useMemo(() => createClient(), []);
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("sending");
    setError(null);

    const redirectTo = `${window.location.origin}/auth/callback`;
    const { error: signInError } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: redirectTo },
    });

    if (signInError) {
      setError(signInError.message);
      setStatus("error");
      return;
    }

    setStatus("sent");
  }

  return (
    <form onSubmit={onSubmit} style={{ display: "grid", gap: 12, maxWidth: 420 }}>
      <label style={{ display: "grid", gap: 6 }}>
        <div style={{ fontSize: 14, opacity: 0.8 }}>Email</div>
        <input
          required
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          style={{ padding: "10px 12px", borderRadius: 10, border: "1px solid #ddd" }}
        />
      </label>

      <button
        type="submit"
        disabled={status === "sending"}
        style={{
          padding: "10px 12px",
          borderRadius: 10,
          border: "1px solid #222",
          background: "#222",
          color: "#fff",
          cursor: "pointer",
        }}
      >
        {status === "sending" ? "Sending..." : "Send magic link"}
      </button>

      {status === "sent" ? (
        <div style={{ fontSize: 14 }}>
          Check your inbox. The sign-in link will bring you back here.
        </div>
      ) : null}

      {error ? <div style={{ color: "#b00020", fontSize: 14 }}>{error}</div> : null}
    </form>
  );
}
