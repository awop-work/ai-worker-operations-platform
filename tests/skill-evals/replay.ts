import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { repositoryRoot, readManifest, readRecordedCases, assertTypeScriptSource } from "./manifest.js";

// Reapply recorded agent outputs to NEW fixtures. This reproduces their resulting
// behavior, not skill selection or a new model run. Never apply to a real project.
if (!process.argv[2]) throw new Error("Supply a newly prepared fixture directory");
const root = realpathSync(resolve(process.argv[2]));
const manifest = readManifest(join(root, "manifest.json"));
const recordedCases = readRecordedCases(join(repositoryRoot, "tests/skill-evals/recorded-outputs.json"));
const source = repositoryRoot;
const sha256 = (value: Buffer) => createHash("sha256").update(value).digest("hex");
const writes: { path: string; content: string }[] = [];
for (const entry of manifest) {
  const recorded = recordedCases.find(({ id }) => id === entry.id);
  if (!recorded || recorded.owner !== entry.owner) throw new Error(`Unknown fixture: ${entry.id}`);
  const work = realpathSync(join(root, entry.directory, "work"));
  if (!work.startsWith(root + "/") || work === source) throw new Error("Not an isolated fixture");
  const git = (...args: string[]) => execFileSync("git", args, { cwd: work, encoding: "utf8" }).trim();
  if (git("branch", "--show-current") !== "fixture/skill-validation" || git("rev-parse", "HEAD") !== entry.base) {
    throw new Error(`Fixture branch or seed changed: ${entry.id}`);
  }
  for (const file of recorded.files) {
    assertTypeScriptSource(file.path);
    const path = resolve(work, file.path);
    if (relative(work, path).startsWith("..") || !path.startsWith(work + "/") || file.path.split("/").includes(".git")) {
      throw new Error(`Unsafe recorded path: ${file.path}`);
    }
    const before = existsSync(path) ? sha256(readFileSync(path)) : null;
    if (before !== file.beforeSha256) throw new Error(`Fixture input changed: ${entry.id}/${file.path}`);
    writes.push({ path, content: file.content });
  }
}
// Validate every preimage before writing any result.
for (const { path, content } of writes) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
}
console.log(`Replayed ${writes.length} recorded files across ${manifest.length} fixtures; no agent was run.`);
