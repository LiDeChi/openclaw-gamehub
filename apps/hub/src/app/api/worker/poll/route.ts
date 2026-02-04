import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { requireWorker } from "@/lib/worker/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: NextRequest) {
  try {
    const worker = await requireWorker(request);

    const supabase = createAdminClient();
    const { data: claimed, error: claimError } = await supabase.rpc(
      "claim_next_task",
      {
        p_owner_id: worker.owner_id,
        p_worker_id: worker.id,
      }
    );

    if (claimError) {
      return NextResponse.json(
        { error: `claim_failed:${claimError.message}` },
        { status: 500 }
      );
    }

    if (!claimed) {
      return NextResponse.json({ task: null });
    }

    const { data: project, error: projectError } = await supabase
      .from("projects")
      .select("repo_url, default_branch")
      .eq("id", claimed.project_id)
      .maybeSingle();

    if (projectError || !project) {
      return NextResponse.json(
        { error: `project_lookup_failed:${projectError?.message ?? "not_found"}` },
        { status: 500 }
      );
    }

    return NextResponse.json({
      task: {
        id: claimed.id,
        type: claimed.type,
        payload: claimed.payload,
        project: {
          repoUrl: project.repo_url,
          branch: project.default_branch,
        },
      },
      claimToken: claimed.claimed_at,
    });
  } catch (e) {
    return NextResponse.json(
      { error: String(e instanceof Error ? e.message : e) },
      { status: 401 }
    );
  }
}
