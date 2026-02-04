import fs from "node:fs";
import path from "node:path";
import { execLogged } from "../util/exec.js";
import { zipDirToFile } from "../util/zip.js";

function guessOutDir(repoDir: string) {
  const candidates = ["dist", "build", "out"];
  for (const c of candidates) {
    const p = path.join(repoDir, c);
    if (fs.existsSync(p) && fs.statSync(p).isDirectory()) return p;
  }
  return null;
}

export async function buildWeb(opts: {
  repoUrl: string;
  branch: string;
  workDir: string;
}): Promise<{ zipPath: string; logTail: string }> {
  const repoDir = path.join(opts.workDir, "repo");
  await fs.promises.mkdir(opts.workDir, { recursive: true });

  const env = { ...process.env };

  if (!fs.existsSync(repoDir)) {
    const clone = await execLogged("git", ["clone", opts.repoUrl, repoDir]);
    if (clone.code !== 0) throw new Error("git_clone_failed");
  }

  const fetchRes = await execLogged("git", ["fetch", "--all", "--prune"], { cwd: repoDir, env });
  if (fetchRes.code !== 0) throw new Error("git_fetch_failed");

  const checkout = await execLogged("git", ["checkout", opts.branch], { cwd: repoDir, env });
  if (checkout.code !== 0) {
    const checkout2 = await execLogged("git", ["checkout", "-B", opts.branch, `origin/${opts.branch}`], {
      cwd: repoDir,
      env,
    });
    if (checkout2.code !== 0) throw new Error("git_checkout_failed");
  }

  const install = await execLogged("npm", ["ci"], { cwd: repoDir, env });
  if (install.code !== 0) throw new Error("npm_ci_failed");

  const build = await execLogged("npm", ["run", "build"], { cwd: repoDir, env });
  if (build.code !== 0) throw new Error("npm_build_failed");

  const outDir = guessOutDir(repoDir);
  if (!outDir) throw new Error("build_output_not_found");

  const zipPath = path.join(opts.workDir, "preview.zip");
  await zipDirToFile({ dir: outDir, outFile: zipPath });

  const logTail = (install.output + "\n" + build.output).slice(-50_000);

  return { zipPath, logTail };
}
