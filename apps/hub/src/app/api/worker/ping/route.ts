import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { requireWorker } from "@/lib/worker/auth";

export async function POST(request: NextRequest) {
  try {
    const worker = await requireWorker(request);
    return NextResponse.json({
      workerId: worker.id,
      serverTime: new Date().toISOString(),
    });
  } catch (e) {
    return NextResponse.json(
      { error: String(e instanceof Error ? e.message : e) },
      { status: 401 }
    );
  }
}
