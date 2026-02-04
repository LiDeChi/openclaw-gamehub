import type { NextRequest } from "next/server";
import { sha256Hex } from "@/lib/crypto/token";
import { createAdminClient } from "@/lib/supabase/admin";

export type WorkerRecord = {
  id: string;
  owner_id: string;
  name: string;
};

export async function requireWorker(request: NextRequest): Promise<WorkerRecord> {
  const auth = request.headers.get("authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice("Bearer ".length).trim() : "";

  if (!token) {
    throw new Error("missing_worker_token");
  }

  const tokenHash = sha256Hex(token);

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("workers")
    .select("id, owner_id, name")
    .eq("token_hash", tokenHash)
    .maybeSingle();

  if (error) {
    throw new Error(`worker_lookup_failed:${error.message}`);
  }

  if (!data) {
    throw new Error("invalid_worker_token");
  }

  await supabase
    .from("workers")
    .update({ last_seen_at: new Date().toISOString() })
    .eq("id", data.id);

  return data as WorkerRecord;
}
