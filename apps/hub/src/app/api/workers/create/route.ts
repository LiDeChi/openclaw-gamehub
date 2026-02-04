import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { randomToken, sha256Hex } from "@/lib/crypto/token";

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "not_authenticated" }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as { name?: string } | null;
  const name = (body?.name || "worker").slice(0, 64);

  const token = randomToken(32);
  const tokenHash = sha256Hex(token);

  const { data, error } = await supabase
    .from("workers")
    .insert({ owner_id: user.id, name, token_hash: tokenHash })
    .select("id")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ workerId: data.id, token });
}
