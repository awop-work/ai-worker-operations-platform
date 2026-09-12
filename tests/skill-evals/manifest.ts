import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

// Entrypoints run from the existing tsc -> dist convention.
export const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../../../..");

export const caseIds = [
  "typed-input", "preserve-effects", "next-route", "pr-review", "review-correction",
  "delivery-decisions", "prose-only", "seven-perspectives", "react-ui",
] as const;
export type CaseId = (typeof caseIds)[number];

export interface FixtureEntry {
  id: CaseId;
  owner: string;
  base: string;
  branch: string;
  directory: string;
}
export interface RecordedFile {
  path: string;
  beforeSha256: string | null;
  content: string;
}
export interface RecordedCase {
  id: CaseId;
  owner: string;
  files: RecordedFile[];
}

function record(value: unknown): asserts value is Record<string, unknown> {
  assert.ok(value && typeof value === "object" && !Array.isArray(value));
}
function string(value: unknown): string {
  assert.ok(typeof value === "string");
  return value;
}
function caseId(value: unknown): CaseId {
  const found = caseIds.find((id) => id === value);
  assert.ok(found, "Unknown fixture case");
  return found;
}
function json(path: string): unknown {
  return JSON.parse(readFileSync(path, "utf8"));
}

export function readManifest(path: string): FixtureEntry[] {
  const value = json(path);
  assert.ok(Array.isArray(value));
  return value.map((entry: unknown) => {
    record(entry);
    return {
      id: caseId(entry.id), owner: string(entry.owner), base: string(entry.base),
      branch: string(entry.branch), directory: string(entry.directory),
    };
  });
}

export function readRecordedCases(path: string): RecordedCase[] {
  const value = json(path);
  record(value);
  assert.ok(Array.isArray(value.cases));
  return value.cases.map((entry: unknown) => {
    record(entry);
    assert.ok(Array.isArray(entry.files));
    const files = entry.files.map((file: unknown): RecordedFile => {
      record(file);
      return {
        path: string(file.path), content: string(file.content),
        beforeSha256: file.beforeSha256 === null ? null : string(file.beforeSha256),
      };
    });
    return { id: caseId(entry.id), owner: string(entry.owner), files };
  });
}

export function assertTypeScriptSource(path: string): void {
  if (/\.(?:[cm]?js|jsx)$/u.test(path)) {
    throw new Error(`Authored fixture code must be TypeScript: ${path}`);
  }
}
