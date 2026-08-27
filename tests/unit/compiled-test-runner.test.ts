import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import test from "node:test";

import {
  discoverCompiledTests,
  runCompiledTests,
} from "../../scripts/quality/run-compiled-tests.js";

function withTemporaryDirectory<T>(callback: (directory: string) => T): T {
  const directory = mkdtempSync(join(tmpdir(), "awop-compiled-tests-"));
  try {
    return callback(directory);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

function relativePaths(root: string, paths: readonly string[]): string[] {
  return paths.map((path) => relative(root, path).replaceAll("\\", "/"));
}

test("compiled test discovery recursively finds sorted JavaScript entrypoints", () => {
  withTemporaryDirectory((compiledRoot) => {
    mkdirSync(join(compiledRoot, "repository-maintenance", "tests"), {
      recursive: true,
    });
    mkdirSync(join(compiledRoot, "spikes", "tests", "integration"), {
      recursive: true,
    });
    mkdirSync(join(compiledRoot, "node_modules", "dependency"), {
      recursive: true,
    });

    writeFileSync(
      join(compiledRoot, "repository-maintenance", "tests", "z.test.js"),
      "",
    );
    writeFileSync(
      join(compiledRoot, "spikes", "tests", "integration", "a.test.js"),
      "",
    );
    writeFileSync(
      join(compiledRoot, "node_modules", "dependency", "ignored.test.js"),
      "",
    );
    writeFileSync(
      join(compiledRoot, "spikes", "tests", "integration", "source.test.ts"),
      "",
    );

    assert.deepEqual(
      relativePaths(compiledRoot, discoverCompiledTests(compiledRoot)),
      [
        "repository-maintenance/tests/z.test.js",
        "spikes/tests/integration/a.test.js",
      ],
    );
  });
});

test("compiled test execution passes every discovered path to Node test", () => {
  withTemporaryDirectory((repositoryRoot) => {
    const compiledRoot = join(repositoryRoot, "dist");
    mkdirSync(join(compiledRoot, "one"), { recursive: true });
    mkdirSync(join(compiledRoot, "two"), { recursive: true });
    writeFileSync(join(compiledRoot, "one", "first.test.js"), "");
    writeFileSync(join(compiledRoot, "two", "second.test.js"), "");

    const calls: Array<{
      command: string;
      args: string[];
      cwd: string;
      stdio: "inherit";
    }> = [];
    const status = runCompiledTests({
      cwd: repositoryRoot,
      spawn(command, args, options) {
        calls.push({ command, args, cwd: options.cwd, stdio: options.stdio });
        return { status: 0 };
      },
    });

    assert.equal(status, 0);
    assert.deepEqual(calls, [
      {
        command: process.execPath,
        args: [
          "--test",
          "dist/one/first.test.js",
          "dist/two/second.test.js",
        ],
        cwd: repositoryRoot,
        stdio: "inherit",
      },
    ]);
  });
});

test("compiled test execution fails closed when no entrypoints are built", () => {
  withTemporaryDirectory((repositoryRoot) => {
    assert.equal(runCompiledTests({ cwd: repositoryRoot }), 1);
  });
});
