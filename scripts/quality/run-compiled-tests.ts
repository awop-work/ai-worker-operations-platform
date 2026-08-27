import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const COMPILED_TEST_SUFFIX = ".test.js";
const EXCLUDED_DIRECTORY_NAMES = new Set(["node_modules"]);

export interface RunCompiledTestsOptions {
  cwd?: string;
  compiledRoot?: string;
  spawn?: SpawnTestProcess;
}

export interface SpawnTestResult {
  status: number | null;
  error?: Error;
}

export type SpawnTestProcess = (
  command: string,
  args: string[],
  options: { cwd: string; stdio: "inherit" },
) => SpawnTestResult;

function comparePaths(left: string, right: string): number {
  if (left === right) return 0;
  return left < right ? -1 : 1;
}

function collectCompiledTests(directory: string, paths: string[]): void {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (entry.isDirectory() && !EXCLUDED_DIRECTORY_NAMES.has(entry.name)) {
      collectCompiledTests(join(directory, entry.name), paths);
      continue;
    }

    if (entry.isFile() && entry.name.endsWith(COMPILED_TEST_SUFFIX)) {
      paths.push(join(directory, entry.name));
    }
  }
}

export function discoverCompiledTests(compiledRoot: string): string[] {
  const paths: string[] = [];
  collectCompiledTests(resolve(compiledRoot), paths);
  return paths.sort(comparePaths);
}

function defaultSpawn(
  command: string,
  args: string[],
  options: { cwd: string; stdio: "inherit" },
): SpawnTestResult {
  return spawnSync(command, args, options);
}

export function runCompiledTests({
  cwd = process.cwd(),
  compiledRoot = join(cwd, "dist"),
  spawn = defaultSpawn,
}: RunCompiledTestsOptions = {}): number {
  const repositoryRoot = resolve(cwd);
  let testPaths: string[];

  try {
    testPaths = discoverCompiledTests(compiledRoot);
  } catch {
    console.error("compiled-test-runner: unable to discover compiled tests");
    return 1;
  }

  if (testPaths.length === 0) {
    console.error("compiled-test-runner: no compiled tests found");
    return 1;
  }

  const relativeTestPaths = testPaths.map((testPath) =>
    relative(repositoryRoot, testPath),
  );
  const result = spawn(process.execPath, ["--test", ...relativeTestPaths], {
    cwd: repositoryRoot,
    stdio: "inherit",
  });

  if (result.error !== undefined || result.status === null) {
    console.error("compiled-test-runner: unable to execute compiled tests");
    return 1;
  }

  return result.status;
}

const scriptPath = process.argv[1] ? resolve(process.argv[1]) : null;
if (scriptPath === fileURLToPath(import.meta.url)) {
  process.exitCode = runCompiledTests();
}
