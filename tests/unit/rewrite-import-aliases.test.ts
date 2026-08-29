import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { rewriteAliasImports } from "@/scripts/quality/rewrite-import-aliases.js";

async function withFixture(run: (root: string) => Promise<void>): Promise<void> {
  const root = await mkdtemp(path.join(tmpdir(), "awop-import-alias-"));
  try {
    await run(root);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

test("rewrites static, export, and dynamic aliases to emitted relative js paths", async () => {
  await withFixture(async (root) => {
    await mkdir(path.join(root, "dist", "feature"), { recursive: true });
    await mkdir(path.join(root, "dist", "shared"), { recursive: true });
    await writeFile(path.join(root, "dist", "shared", "value.js"), "export const value = 1;\n", "utf8");
    await writeFile(path.join(root, "dist", "shared", "other.js"), "export const other = 2;\n", "utf8");
    await writeFile(path.join(root, "dist", "shared", "lazy.js"), "export const lazy = 3;\n", "utf8");
    await writeFile(
      path.join(root, "dist", "feature", "main.js"),
      [
        'import { value } from "@/src/shared/value";',
        'export { other } from "@/src/shared/other.js";',
        'const lazy = import("@/src/shared/lazy");',
        'import { local } from "./local.js";',
        "void value; void lazy; void local;",
        "",
      ].join("\n"),
      "utf8",
    );

    const count = await rewriteAliasImports({
      repositoryRoot: root,
      rootDir: "src",
      outDir: "dist",
    });

    assert.equal(count, 3);
    const rewritten = await readFile(path.join(root, "dist", "feature", "main.js"), "utf8");
    assert.match(rewritten, /from "\.\.\/shared\/value\.js"/u);
    assert.match(rewritten, /from "\.\.\/shared\/other\.js"/u);
    assert.match(rewritten, /import\("\.\.\/shared\/lazy\.js"\)/u);
    assert.match(rewritten, /from "\.\/local\.js"/u);
  });
});

test("fails when an alias points outside the configured compilation root", async () => {
  await withFixture(async (root) => {
    await mkdir(path.join(root, "dist", "feature"), { recursive: true });
    await writeFile(
      path.join(root, "dist", "feature", "main.js"),
      'import { helper } from "@/scripts/helper";\nvoid helper;\n',
      "utf8",
    );

    await assert.rejects(
      rewriteAliasImports({ repositoryRoot: root, rootDir: "src", outDir: "dist" }),
      /outside configured rootDir/u,
    );
  });
});
