import Link from "next/link";
import LoginForm from "./LoginForm";

export const dynamic = "force-dynamic";

export default function LoginPage() {
  return (
    <main style={{ padding: 32, display: "grid", gap: 18 }}>
      <header style={{ display: "grid", gap: 6 }}>
        <h1 style={{ margin: 0, fontSize: 28 }}>OpenClaw Game Hub</h1>
        <p style={{ margin: 0, opacity: 0.8 }}>
          Sign in to create projects and dispatch build tasks to community workers.
        </p>
      </header>

      <LoginForm />

      <div style={{ fontSize: 14, opacity: 0.7 }}>
        After signing in, you will be redirected to <Link href="/projects">/projects</Link>.
      </div>
    </main>
  );
}
