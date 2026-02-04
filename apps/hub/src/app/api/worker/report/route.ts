import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { requireWorker } from "@/lib/worker/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { presignPutObject } from "@/lib/r2/presign";

type ReportBody = {
  taskId: string;
  claimToken?: string;
  status: "running" | "succeeded" | "failed";
  logText?: string;
  artifact?: {
    kind: "web_preview_zip";
    key?: string;
    contentType?: string;
    publicUrl?: string;
  };
};

export async function POST(request: NextRequest) {
  try {
    const worker = await requireWorker(request);
    const body = (await request.json()) as ReportBody;

    const supabase = createAdminClient();

    const { data: task, error: taskError } = await supabase
      .from("tasks")
      .select("id, status, claimed_by_worker_id, project_id")
      .eq("id", body.taskId)
      .maybeSingle();

    if (taskError || !task) {
      return NextResponse.json(
        { error: `task_not_found:${taskError?.message ?? "not_found"}` },
        { status: 404 }
      );
    }

    if (task.claimed_by_worker_id !== worker.id) {
      return NextResponse.json({ error: "task_not_claimed_by_worker" }, { status: 403 });
    }

    // Ensure a run exists for this task+worker.
    const { data: existingRun } = await supabase
      .from("task_runs")
      .select("id")
      .eq("task_id", body.taskId)
      .eq("worker_id", worker.id)
      .order("started_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    let runId = existingRun?.id as string | undefined;

    if (!runId) {
      const { data: createdRun, error: runCreateError } = await supabase
        .from("task_runs")
        .insert({
          task_id: body.taskId,
          worker_id: worker.id,
          status: body.status,
          log_text: body.logText ?? "",
          started_at: new Date().toISOString(),
        })
        .select("id")
        .single();

      if (runCreateError) {
        return NextResponse.json(
          { error: `run_create_failed:${runCreateError.message}` },
          { status: 500 }
        );
      }

      runId = createdRun.id;
    } else {
      await supabase
        .from("task_runs")
        .update({
          status: body.status,
          log_text: body.logText ?? "",
          finished_at:
            body.status === "succeeded" || body.status === "failed"
              ? new Date().toISOString()
              : null,
        })
        .eq("id", runId);
    }

    // Update task status.
    const taskStatus =
      body.status === "running"
        ? "running"
        : body.status === "succeeded"
          ? "succeeded"
          : "failed";

    await supabase
      .from("tasks")
      .update({ status: taskStatus })
      .eq("id", body.taskId);

    // If artifact requested, issue a presigned URL and register artifact row.
    if (body.artifact && body.status !== "running") {
      const publicBase = process.env.R2_PUBLIC_BASE_URL;
      if (!publicBase) {
        return NextResponse.json({ error: "missing_R2_PUBLIC_BASE_URL" }, { status: 500 });
      }

      const key = body.artifact.key ?? `previews/${runId}/preview.zip`;
      const contentType = body.artifact.contentType ?? "application/zip";
      const uploadUrl = await presignPutObject({ key, contentType });
      const publicUrl = `${publicBase.replace(/\/$/, "")}/${key}`;

      await supabase.from("artifacts").insert({
        task_run_id: runId,
        kind: body.artifact.kind,
        r2_key: key,
        public_url: publicUrl,
      });

      return NextResponse.json({ runId, uploadUrl, publicUrl, key });
    }

    return NextResponse.json({ runId });
  } catch (e) {
    return NextResponse.json(
      { error: String(e instanceof Error ? e.message : e) },
      { status: 400 }
    );
  }
}
