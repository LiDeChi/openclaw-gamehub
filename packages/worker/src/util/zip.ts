import fs from "node:fs";
import path from "node:path";
import archiver from "archiver";

export async function zipDirToFile(opts: { dir: string; outFile: string }) {
  await fs.promises.mkdir(path.dirname(opts.outFile), { recursive: true });

  return await new Promise<void>((resolve, reject) => {
    const output = fs.createWriteStream(opts.outFile);
    const archive = archiver("zip", { zlib: { level: 9 } });

    output.on("close", () => resolve());
    output.on("error", (err) => reject(err));

    archive.on("warning", (err) => {
      if ((err as any).code === "ENOENT") return;
      reject(err);
    });
    archive.on("error", (err) => reject(err));

    archive.pipe(output);
    archive.directory(opts.dir, false);
    void archive.finalize();
  });
}
