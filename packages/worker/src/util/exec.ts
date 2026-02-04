import { spawn } from "node:child_process";

export async function execLogged(
  cmd: string,
  args: string[],
  opts: { cwd?: string; env?: NodeJS.ProcessEnv } = {}
): Promise<{ code: number; output: string }> {
  return await new Promise((resolve, reject) => {
    const child = spawn(cmd, args, {
      cwd: opts.cwd,
      env: opts.env,
      stdio: ["ignore", "pipe", "pipe"],
    });

    let output = "";

    child.stdout.on("data", (d) => {
      output += d.toString("utf8");
      if (output.length > 2_000_000) output = output.slice(-2_000_000);
      process.stdout.write(d);
    });

    child.stderr.on("data", (d) => {
      output += d.toString("utf8");
      if (output.length > 2_000_000) output = output.slice(-2_000_000);
      process.stderr.write(d);
    });

    child.on("error", (err) => reject(err));
    child.on("close", (code) => resolve({ code: code ?? 0, output }));
  });
}
