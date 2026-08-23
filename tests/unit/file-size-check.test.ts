import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import {
  mkdtempSync,
  rmSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { join, relative } from "node:path";
import { tmpdir } from "node:os";

import {
  FAILURE_BYTES,
  WARNING_BYTES,
  classifySize,
  formatFinding,
  getTrackedPaths,
  scanTrackedFiles,
  shouldExcludePath,
} from "../../scripts/quality/check-file-sizes.js";
import type { FileStatLike } from "../../scripts/quality/check-file-sizes.js";

const scriptPath = fileURLToPath(new URL("../../scripts/quality/check-file-sizes.js", import.meta.url));

function withGitRepository<T>(callback: (repositoryRoot: string) => T): T {
  const repositoryRoot = mkdtempSync(join(tmpdir(), "awop-file-size-"));
  try {
    execFileSync("git", ["init", "--quiet"], { cwd: repositoryRoot, stdio: "ignore" });
    return callback(repositoryRoot);
  } finally {
    rmSync(repositoryRoot, { recursive: true, force: true });
  }
}

function gitAdd(repositoryRoot: string, ...paths: string[]): void {
  execFileSync("git", ["add", "--", ...paths], { cwd: repositoryRoot, stdio: "ignore" });
}

test("size boundaries distinguish OK, WARN, and FAIL", () => {
  assert.equal(classifySize(WARNING_BYTES), "OK");
  assert.equal(classifySize(WARNING_BYTES + 1), "WARN");
  assert.equal(classifySize(FAILURE_BYTES), "WARN");
  assert.equal(classifySize(FAILURE_BYTES + 1), "FAIL");
  assert.equal(classifySize(BigInt(FAILURE_BYTES) + 1n), "FAIL");
});

test("tracked path enumeration ignores untracked files and is sorted", () => {
  withGitRepository((repositoryRoot) => {
    writeFileSync(join(repositoryRoot, "z-last.txt"), "tracked");
    writeFileSync(join(repositoryRoot, "a-first.txt"), "tracked");
    writeFileSync(join(repositoryRoot, "untracked.txt"), "untracked");
    gitAdd(repositoryRoot, "z-last.txt", "a-first.txt");

    assert.deepEqual(getTrackedPaths(repositoryRoot), ["a-first.txt", "z-last.txt"]);
  });
});

test("generated, dependency, and non-regular paths are excluded", () => {
  assert.equal(shouldExcludePath("node_modules/package/file.js"), true);
  assert.equal(shouldExcludePath(".next/server/chunk.js"), true);
  assert.equal(shouldExcludePath("dist/bundle.js"), true);
  assert.equal(shouldExcludePath("coverage/lcov.info"), true);
  assert.equal(shouldExcludePath(".cache/result.json"), true);
  assert.equal(shouldExcludePath("src/cache.ts"), false);

  const visitedPaths: string[] = [];
  const findings = scanTrackedFiles({
    root: "/repository",
    paths: ["node_modules/dependency.bin", ".next/build.js", "src/large.bin", "src/directory"],
    statFile(fullPath: string): FileStatLike {
      const relativePath = relative("/repository", fullPath).replaceAll("\\", "/");
      visitedPaths.push(relativePath);
      return {
        isFile: () => relativePath !== "src/directory",
        size: FAILURE_BYTES + 1,
      };
    },
  });

  assert.deepEqual(visitedPaths, ["src/directory", "src/large.bin"]);
  assert.deepEqual(findings, [{ path: "src/large.bin", size: FAILURE_BYTES + 1, status: "FAIL" }]);
});

test("read failures become a failing finding without exposing the error or file body", () => {
  const findings = scanTrackedFiles({
    root: "/repository",
    paths: ["missing.bin"],
    statFile() {
      throw new Error("synthetic read failure and secret body");
    },
  });

  assert.deepEqual(findings, [{ path: "missing.bin", size: null, status: "ERROR" }]);
  assert.equal(formatFinding(findings[0]), 'status=ERROR\tbytes=-\tpath="missing.bin"');
});

test("command reports warning-only repositories successfully", () => {
  withGitRepository((repositoryRoot) => {
    writeFileSync(join(repositoryRoot, "warning.bin"), Buffer.alloc(WARNING_BYTES + 1, 0x78));
    writeFileSync(join(repositoryRoot, "ignored-untracked.bin"), Buffer.alloc(FAILURE_BYTES + 1, 0x79));
    gitAdd(repositoryRoot, "warning.bin");

    const result = spawnSync(process.execPath, [scriptPath], {
      cwd: repositoryRoot,
      encoding: "utf8",
    });

    assert.equal(result.status, 0);
    assert.match(result.stdout, /status=WARN\tbytes=131073\tpath="warning\.bin"/);
    assert.match(result.stdout, /warnings=1 failures=0 read-errors=0/);
    assert.doesNotMatch(result.stdout, /ignored-untracked\.bin/);
    assert.equal(result.stderr, "");
  });
});

test("command fails for a tracked file that disappears before inspection", () => {
  withGitRepository((repositoryRoot) => {
    const missingPath = join(repositoryRoot, "missing.bin");
    writeFileSync(missingPath, "tracked");
    gitAdd(repositoryRoot, "missing.bin");
    unlinkSync(missingPath);

    const result = spawnSync(process.execPath, [scriptPath], {
      cwd: repositoryRoot,
      encoding: "utf8",
    });

    assert.equal(result.status, 1);
    assert.match(result.stdout, /status=ERROR\tbytes=-\tpath="missing\.bin"/);
    assert.match(result.stdout, /warnings=0 failures=0 read-errors=1/);
    assert.equal(result.stderr, "");
  });
});
