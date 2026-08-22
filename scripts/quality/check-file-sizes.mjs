import { execFileSync } from "node:child_process";
import { lstatSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const WARNING_BYTES = 128 * 1024;
export const FAILURE_BYTES = 512 * 1024;

export const EXCLUDED_DIRECTORY_NAMES = Object.freeze([
  ".git",
  "node_modules",
  ".next",
  "dist",
  "coverage",
  "build",
  "out",
  ".cache",
  ".turbo",
  ".parcel-cache",
]);

const excludedDirectoryNames = new Set(EXCLUDED_DIRECTORY_NAMES);

function normalizeSize(size) {
  if (typeof size === "bigint") {
    if (size < 0n) throw new RangeError("file size must not be negative");
    return size;
  }

  if (!Number.isSafeInteger(size) || size < 0) {
    throw new TypeError("file size must be a non-negative safe integer");
  }

  return BigInt(size);
}

export function classifySize(size) {
  const normalizedSize = normalizeSize(size);

  if (normalizedSize > BigInt(FAILURE_BYTES)) return "FAIL";
  if (normalizedSize > BigInt(WARNING_BYTES)) return "WARN";
  return "OK";
}

export function shouldExcludePath(relativePath) {
  if (typeof relativePath !== "string" || relativePath.length === 0) return true;

  const normalizedPath = relativePath.replaceAll("\\", "/");
  const pathSegments = normalizedPath.split("/");
  return pathSegments
    .slice(0, -1)
    .some((segment) => excludedDirectoryNames.has(segment));
}

function sortPaths(paths) {
  return [...new Set(paths)].sort((left, right) => {
    if (left === right) return 0;
    return left < right ? -1 : 1;
  });
}

function defaultStatFile(fullPath) {
  return lstatSync(fullPath, { bigint: true });
}

export function scanTrackedFiles({ root, paths, statFile = defaultStatFile }) {
  const repositoryRoot = resolve(root);
  const findings = [];

  for (const relativePath of sortPaths(paths)) {
    if (shouldExcludePath(relativePath)) continue;

    const fullPath = resolve(repositoryRoot, ...relativePath.replaceAll("\\", "/").split("/"));
    let stats;
    try {
      stats = statFile(fullPath);
      if (!stats.isFile()) continue;

      const status = classifySize(stats.size);
      if (status !== "OK") {
        findings.push({ path: relativePath, size: stats.size, status });
      }
    } catch {
      findings.push({ path: relativePath, size: null, status: "ERROR" });
    }
  }

  return findings;
}

export function getRepositoryRoot(cwd = process.cwd(), gitBinary = "git") {
  try {
    const output = execFileSync(gitBinary, ["rev-parse", "--show-toplevel"], {
      cwd,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    });
    return resolve(output.trim());
  } catch {
    throw new Error("unable to determine the Git repository root");
  }
}

export function getTrackedPaths(repositoryRoot, gitBinary = "git") {
  try {
    const output = execFileSync(gitBinary, ["ls-files", "--cached", "-z", "--"], {
      cwd: repositoryRoot,
      stdio: ["ignore", "pipe", "ignore"],
    });

    return sortPaths(output.toString("utf8").split("\0").filter(Boolean));
  } catch {
    throw new Error("unable to enumerate Git-managed paths");
  }
}

export function formatFinding({ path, size, status }) {
  const bytes = size === null ? "-" : String(size);
  return `status=${status}\tbytes=${bytes}\tpath=${JSON.stringify(path)}`;
}

export function getExitCode(findings) {
  return findings.some(({ status }) => status === "FAIL" || status === "ERROR") ? 1 : 0;
}

export function runFileSizeCheck({ cwd = process.cwd(), gitBinary = "git", statFile } = {}) {
  const repositoryRoot = getRepositoryRoot(cwd, gitBinary);
  const trackedPaths = getTrackedPaths(repositoryRoot, gitBinary);
  const findings = scanTrackedFiles({
    root: repositoryRoot,
    paths: trackedPaths,
    ...(statFile ? { statFile } : {}),
  });

  return {
    repositoryRoot,
    trackedPaths,
    findings,
    exitCode: getExitCode(findings),
  };
}

function printSummary(findings) {
  const warnings = findings.filter(({ status }) => status === "WARN").length;
  const failures = findings.filter(({ status }) => status === "FAIL").length;
  const readErrors = findings.filter(({ status }) => status === "ERROR").length;
  console.log(`file-size-check: warnings=${warnings} failures=${failures} read-errors=${readErrors}`);
}

export function main(options = {}) {
  try {
    const result = runFileSizeCheck(options);
    for (const finding of result.findings) console.log(formatFinding(finding));
    printSummary(result.findings);
    return result.exitCode;
  } catch {
    console.error("file-size-check: unable to inspect Git-managed files");
    return 1;
  }
}

const scriptPath = process.argv[1] ? resolve(process.argv[1]) : null;
if (scriptPath === fileURLToPath(import.meta.url)) {
  process.exitCode = main();
}
