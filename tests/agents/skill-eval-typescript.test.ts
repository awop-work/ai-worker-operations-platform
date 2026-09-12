import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { assertTypeScriptSource, readRecordedCases } from "../skill-evals/manifest.js";

test("evaluation fixture boundaries reject authored JavaScript", () => {
  for (const path of ["src/handler.js", "tests/handler.test.mjs", "src/component.jsx", "prepare.cjs"]) {
    assert.throws(() => assertTypeScriptSource(path), /must be TypeScript/u);
  }
  for (const path of ["src/handler.ts", "tests/handler.test.ts", "src/Component.tsx", "package.json"]) {
    assert.doesNotThrow(() => assertTypeScriptSource(path));
  }
});

test("evaluation tooling and recorded outputs contain only TypeScript source files", () => {
  const root = join(process.cwd(), "tests/skill-evals");
  function check(directory: string): void {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const path = join(directory, entry.name);
      if (entry.isDirectory()) check(path);
      else assertTypeScriptSource(path);
    }
  }
  check(root);
  for (const recorded of readRecordedCases(join(root, "recorded-outputs.json"))) {
    for (const file of recorded.files) assertTypeScriptSource(file.path);
  }
});
