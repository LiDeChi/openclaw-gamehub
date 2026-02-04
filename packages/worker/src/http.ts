export type WorkerTask = {
  id: string;
  type: string;
  payload: unknown;
  project: { repoUrl: string; branch: string };
};

export async function workerPost<T>(
  hubUrl: string,
  token: string,
  path: string,
  body: unknown
): Promise<T> {
  const res = await fetch(`${hubUrl.replace(/\/$/, "")}${path}`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
  });

  const data = (await res.json().catch(() => null)) as T | null;
  if (!res.ok || !data) {
    const errText = (data as any)?.error ?? `http_${res.status}`;
    throw new Error(errText);
  }

  return data;
}

export async function pollTask(hubUrl: string, token: string) {
  return await workerPost<{ task: WorkerTask | null; claimToken?: string }>(
    hubUrl,
    token,
    "/api/worker/poll",
    {}
  );
}

export async function reportStatus(
  hubUrl: string,
  token: string,
  body: {
    taskId: string;
    claimToken?: string;
    status: "running" | "succeeded" | "failed";
    logText?: string;
    artifact?: {
      kind: "web_preview_zip";
      key?: string;
      contentType?: string;
    };
  }
) {
  return await workerPost<
    {
      runId: string;
      uploadUrl?: string;
      publicUrl?: string;
      key?: string;
    }
  >(hubUrl, token, "/api/worker/report", body);
}
