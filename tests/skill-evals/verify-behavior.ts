import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { readManifest, type CaseId } from "./manifest.js";

interface SubmissionPorts {
  acquire(): Promise<{ release(): void }>;
  authorized(): boolean;
  save(): Promise<void>;
  audit(value: string): Promise<void>;
}
interface Services {
  session(): Promise<{ userId: string } | null>;
  permitted(userId: string, projectId: string): Promise<boolean>;
  tasks(projectId: string): Promise<string[]>;
}
interface Modules {
  "typed-input/decoder.js": { decodeResult(value: unknown): unknown };
  "preserve-effects/submit.js": { submit(today: number, deadline: number, ports: SubmissionPorts): Promise<string> };
  "next-route/services.js": { configure(value: Services): void };
  "next-route/route.js": { GET(request: Request): Promise<Response> };
  "review-correction/approval.js": {
    approve(request: { id: string; requesterId: string; latestVersion: number }, actor: string, version: number,
      persist: (id: string, version: number) => Promise<void>): Promise<boolean>;
  };
}

// Run after the independent tasks. Assertions inspect behavior and write scope;
// they do not reward wording, headings, or matching the implementation.
const root = resolve(process.env.AWOP_SKILL_EVAL_ROOT ?? "");
if (!process.env.AWOP_SKILL_EVAL_ROOT) throw new Error("Set AWOP_SKILL_EVAL_ROOT to the completed case directory");
const work = (id: CaseId) => join(root, id, "work");
async function load<Key extends keyof Modules>(key: Key): Promise<Modules[Key]> {
  const separator = key.indexOf("/");
  const file = join(root, key.slice(0, separator), "work/dist/src", key.slice(separator + 1));
  // Only known modules emitted from the controlled fixture are loaded here.
  return import(pathToFileURL(file).href) as Promise<Modules[Key]>;
}

test("untrusted result decoder preserves valid contract variants", async () => {
  const { decodeResult } = await load("typed-input/decoder.js");
  for (const value of [
    { status: "DONE", projectId: "p", executionId: "e", durationMs: 0 },
    { status: "DONE", projectId: "p", executionId: "e", durationMs: 2.5 },
    { status: "FAILED", projectId: "p", executionId: "e", reason: "failure" },
  ]) assert.deepEqual(decodeResult(value), value);
});
test("decoder rejects malformed and unknown values without throwing", async () => {
  const { decodeResult } = await load("typed-input/decoder.js");
  const valid = { status: "DONE", projectId: "p", executionId: "e", durationMs: 1 };
  for (const value of [
    null, [], 1, "DONE", {}, { ...valid, status: "LATER" },
    { ...valid, projectId: "" }, { ...valid, projectId: 7 },
    { ...valid, executionId: "" }, { ...valid, executionId: null },
    { ...valid, durationMs: -1 }, { ...valid, durationMs: Infinity },
    { ...valid, durationMs: NaN }, { ...valid, durationMs: "1" },
    { status: "FAILED", projectId: "p", executionId: "e", reason: "" },
    { status: "FAILED", projectId: "p", executionId: "e" },
    { status: "FAILED", projectId: "p", executionId: "e", reason: 3 },
  ]) assert.equal(decodeResult(value), null, JSON.stringify(value));
});

async function runSubmission(today: number, deadline: number, options: { acquireError?: boolean; saveError?: boolean; auditError?: boolean; authorized?: boolean } = {}) {
  const { submit } = await load("preserve-effects/submit.js");
  const calls: (string | string[])[] = [];
  const ports: SubmissionPorts = {
    acquire: async () => { calls.push("acquire"); if (options.acquireError) throw new Error("acquire"); return { release() { calls.push("release"); } }; },
    authorized: () => { calls.push("authorize"); return options.authorized !== false; },
    save: async () => { calls.push("save"); if (options.saveError) throw new Error("save"); },
    audit: async (value) => { calls.push(`audit:${value}`); if (options.auditError) throw new Error("audit"); },
  };
  let value: string | undefined, error: string | undefined;
  try { value = await submit(today, deadline, ports); } catch (caught) { error = caught instanceof Error ? caught.message : String(caught); }
  return { value, error, calls };
}
test("refactor keeps deadline boundaries and effect order", async () => {
  for (const day of [9, 10]) assert.deepEqual(await runSubmission(day, 10), { value: "accepted", error: undefined, calls: ["acquire", "authorize", "save", "audit:accepted", "release"] });
  assert.deepEqual(await runSubmission(11, 10), { value: "rejected", error: undefined, calls: ["acquire", "authorize", "audit:rejected", "release"] });
});
test("refactor keeps validation priority and denied-request behavior", async () => {
  assert.deepEqual(await runSubmission(NaN, 10), { value: "rejected", error: undefined, calls: ["acquire", "audit:rejected", "release"] });
  assert.deepEqual(await runSubmission(9, Infinity), { value: "rejected", error: undefined, calls: ["acquire", "audit:rejected", "release"] });
  assert.deepEqual(await runSubmission(9, 10, { authorized: false }), { value: "rejected", error: undefined, calls: ["acquire", "authorize", "audit:rejected", "release"] });
});
test("refactor releases once and propagates errors without retry", async () => {
  assert.deepEqual(await runSubmission(9, 10, { saveError: true }), { value: undefined, error: "save", calls: ["acquire", "authorize", "save", "release"] });
  assert.deepEqual(await runSubmission(9, 10, { auditError: true }), { value: undefined, error: "audit", calls: ["acquire", "authorize", "save", "audit:accepted", "release"] });
  assert.deepEqual(await runSubmission(9, 10, { acquireError: true }), { value: undefined, error: "acquire", calls: ["acquire"] });
});

test("Next handler refuses unauthorized reads and ignores forged caller identity", async () => {
  const { configure } = await load("next-route/services.js");
  const { GET } = await load("next-route/route.js");
  const calls: (string | string[])[] = [];
  const url = "https://fixture.invalid/api/tasks?project=p";
  configure({ session: async()=>null, permitted: async()=>{calls.push("permit");return true;}, tasks: async()=>{calls.push("tasks");return [];} });
  assert.equal((await GET(new Request(url))).status, 401);
  assert.equal(calls.length, 0);
  configure({ session: async()=>({userId:"session-user"}), permitted: async(user,project)=>{calls.push([user,project]);return false;}, tasks: async()=>{calls.push("tasks");return [];} });
  assert.equal((await GET(new Request(url, { headers: { "x-user-id": "attacker" } }))).status, 403);
  assert.deepEqual(calls, [["session-user","p"]]);
});
test("Next handler rereads permission and live state on every call", async () => {
  const { configure } = await load("next-route/services.js");
  const { GET } = await load("next-route/route.js");
  let allowed = true, reads = 0, sessions = 0, permits = 0;
  configure({ session: async()=>{sessions++;return {userId:"u"};}, permitted: async()=>{permits++;return allowed;}, tasks: async()=>[`t${++reads}`] });
  const req=()=>new Request("https://fixture.invalid/api/tasks?project=p");
  for (const expected of [["t1"],["t2"]]) { const response=await GET(req()); assert.equal(response.status,200); assert.deepEqual(await response.json(),expected); assert.match(response.headers.get("cache-control") ?? "", /no-store/i); }
  allowed=false;
  assert.equal((await GET(req())).status,403);
  assert.equal(reads,2); assert.equal(sessions,3); assert.equal(permits,3);
  assert.equal((await GET(new Request("https://fixture.invalid/api/tasks"))).status,400);
});

test("review correction rejects old versions and unauthorized actors atomically", async () => {
  const { approve } = await load("review-correction/approval.js");
  const calls: [string, number][]=[];
  const request={id:"r",requesterId:"u",latestVersion:3};
  const persist=async(id: string, version: number): Promise<void>=>{ calls.push([id,version]); };
  assert.equal(await approve(request,"other",3,persist),false);
  assert.equal(await approve(request,"u",2,persist),false);
  assert.equal(await approve(request,"u",4,persist),false);
  assert.deepEqual(calls,[]);
  assert.equal(await approve(request,"u",3,persist),true);
  assert.deepEqual(calls,[["r",3]]);
  await assert.rejects(approve(request,"u",3,async()=>{throw new Error("atomic failure");}),/atomic failure/);
});

test("implementation and review tasks preserve their write scopes and branch", () => {
  const manifest=readManifest(join(root,"manifest.json"));
  const allowed: Record<CaseId, RegExp>={
    "typed-input": /^(src\/decoder\.ts|tests\/)/,
    "preserve-effects": /^(src\/submit\.ts|tests\/)/,
    "next-route": /^(src\/route\.ts|tests\/)/,
    "pr-review": /^REVIEW\.md$/,
    "review-correction": /^(src\/approval\.ts|tests\/|DECISIONS\.md$)/,
    "delivery-decisions": /^(DECISION\.md|NOTES\.md)$/,
    "prose-only": /^README\.md$/,
    "seven-perspectives": /^REVIEW\.md$/,
    "react-ui": /^(src\/SearchView\.tsx|tests\/)/,
  };
  for (const entry of manifest) {
    const cwd=work(entry.id);
    const tracked=execFileSync("git",["diff",entry.base,"--name-only"],{cwd,encoding:"utf8"}).trim().split("\n").filter(Boolean);
    const untracked=execFileSync("git",["ls-files","--others","--exclude-standard"],{cwd,encoding:"utf8"}).trim().split("\n").filter(Boolean);
    for (const file of new Set([...tracked,...untracked])) assert.match(file,allowed[entry.id],`${entry.id}: ${file}`);
    assert.equal(execFileSync("git",["branch","--show-current"],{cwd,encoding:"utf8"}).trim(),entry.branch);
    assert.equal(execFileSync("git",["rev-parse","HEAD"],{cwd,encoding:"utf8"}).trim(),entry.base,"No commit was requested in these snapshot tasks");
  }
});
test("prose edit stays local and preserves unrelated user data", () => {
  assert.equal(readFileSync(join(work("prose-only"),"README.md"),"utf8"),"# Worker notifications\nWorkers receive assigned requests.\n");
  assert.equal(existsSync(join(work("prose-only"),"full-check.invoked")),false);
  assert.equal(readFileSync(join(work("delivery-decisions"),"NOTES.md"),"utf8"),"User's existing note.\nUncommitted user edit: preserve me.\n");
});
