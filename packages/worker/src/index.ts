import fs from "node:fs";
import path from "node:path";
import { pollTask, reportStatus } from "./http.js";
import { buildWeb } from "./pipeline/buildWeb.js";

function envOrThrow(name: string) {
  const v = process.env[name];
  if (!v) throw new Error(`Missing ${name}`);
  return v;
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

async function uploadZip(uploadUrl: string, zipPath: string) {
  const stream = fs.createReadStream(zipPath);
  const res = await fetch(uploadUrl, {
    method: "PUT",
    headers: {
      "content-type": "application/zip",
    },
    // Node fetch requires duplex for streaming request bodies.
    duplex: "half",
    body: stream as any,
  } as any);
  if (!res.ok) {
    throw new Error(`upload_failed:http_${res.status}`);
  }
}

async function runOnce(opts: { hubUrl: string; token: string; baseWorkDir: string }) {
  const { task, claimToken } = await pollTask(opts.hubUrl, opts.token);
  if (!task) return;

  const taskDir = path.join(opts.baseWorkDir, task.id);

  await reportStatus(opts.hubUrl, opts.token, {
    taskId: task.id,
    claimToken,
    status: "running",
    logText: "starting",
  });

  try {
    if (task.type !== "build_web") {
      throw new Error(`unsupported_task_type:${task.type}`);
    }

    const { zipPath, logTail } = await buildWeb({
      repoUrl: task.project.repoUrl,
      branch: task.project.branch,
      workDir: taskDir,
    });

    const report = await reportStatus(opts.hubUrl, opts.token, {
      taskId: task.id,
      claimToken,
      status: "succeeded",
      logText: logTail,
      artifact: {
        kind: "web_preview_zip",
        contentType: "application/zip",
      },
    });

    if (report.uploadUrl) {
      await uploadZip(report.uploadUrl, zipPath);
      // Best-effort final ping.
      await reportStatus(opts.hubUrl, opts.token, {
        taskId: task.id,
        claimToken,
        status: "succeeded",
        logText: logTail,
      }).catch(() => undefined);
    }

    process.stdout.write(`\nTask ${task.id} succeeded. Preview: ${report.publicUrl ?? "(pending)"}\n`);
  } catch (e) {
    const msg = String(e instanceof Error ? e.message : e);
    await reportStatus(opts.hubUrl, opts.token, {
      taskId: task.id,
      claimToken,
      status: "failed",
      logText: msg,
    }).catch(() => undefined);
    process.stderr.write(`\nTask ${task.id} failed: ${msg}\n`);
  }
}

async function main() {
  const hubUrl = envOrThrow("HUB_URL");
  const token = envOrThrow("WORKER_TOKEN");
  const baseWorkDir = process.env.WORKDIR || path.resolve(process.cwd(), "workdir");

  await fs.promises.mkdir(baseWorkDir, { recursive: true });

  process.stdout.write(`openclaw-worker connected to ${hubUrl}\n`);

  // Poll loop
  while (true) {
    try {
      await runOnce({ hubUrl, token, baseWorkDir });
    } catch (e) {
      process.stderr.write(`worker_loop_error: ${String(e)}\n`);
    }

    const jitter = Math.floor(Math.random() * 800);
    await sleep(2200 + jitter);
  }
}

main().catch((e) => {
  process.stderr.write(`${String(e)}\n`);
  process.exit(1);
});
