import { cpSync, existsSync, mkdirSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { repositoryRoot, assertTypeScriptSource, type CaseId, type FixtureEntry } from "./manifest.js";

// Disposable, dependency-light tasks for independent agents. The grader is not
// copied into their workspaces; task requirements are the only expected behavior.
const source = repositoryRoot;
const output = resolve(process.argv[2] ?? "");
if (!process.argv[2] || existsSync(output)) throw new Error("Supply a new, isolated output directory");
const owners = resolve(process.argv[3] ?? join(source, ".."));
function write(path: string, content: string) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
}
function git(path: string, ...args: string[]) {
  return execFileSync("git", args, { cwd: path, encoding: "utf8" }).trim();
}
function create(id: CaseId, owner: string, request: string, files: Record<string, string>, mode = "worker"): FixtureEntry | null {
  if (process.env.AWOP_SKILL_EVAL_CASE && process.env.AWOP_SKILL_EVAL_CASE !== id) return null;
  const root = join(output, id);
  const spec = join(root, "spec");
  const work = join(root, "work");
  mkdirSync(work, { recursive: true });
  cpSync(join(source, ".agents"), join(spec, ".agents"), { recursive: true });
  cpSync(join(source, "AGENTS.md"), join(spec, "AGENTS.md"));
  for (const path of ["implementation-tasks/README.md", "implementation-tasks/_TICKET_TEMPLATE.md", "implementation-tasks/summaries/README.md", "docs/dev/agent-runtime-isolation.md"]) {
    write(join(spec, path), readFileSync(join(source, path), "utf8"));
  }
  cpSync(join(owners, owner, "AGENTS.md"), join(work, "AGENTS.md"));
  if (owner === "awop-web") cpSync(join(owners, owner, ".agents"), join(work, ".agents"), { recursive: true });
  const hasCode = Object.keys(files).some((path) => /\.tsx?$/u.test(path));
  const packageJson = {
    name: `awop-skill-fixture-${id}`, version: "0.0.0", private: true, type: "module",
    scripts: hasCode ? { build: "tsc -p tsconfig.json", typecheck: "tsc -p tsconfig.json --noEmit", test: "npm run build && node --test dist/tests/*.test.js" } : {},
  };
  write(join(work, "package.json"), JSON.stringify(packageJson, null, 2) + "\n");
  if (hasCode) {
    write(join(work, "tsconfig.json"), JSON.stringify({ compilerOptions: { target: "ES2022", lib: ["ES2024", "DOM", "DOM.Iterable"], jsx: "react-jsx", allowJs: false, noEmitOnError: true, typeRoots: [join(source, "node_modules/@types")], module: "NodeNext", moduleResolution: "NodeNext", strict: true, skipLibCheck: true, rootDir: ".", outDir: "dist", types: ["node"] }, include: ["src/**/*.ts", "src/**/*.tsx", "tests/**/*.ts", "tests/**/*.tsx"] }, null, 2) + "\n");
  }
  write(join(work, ".gitignore"), "node_modules\ndist/\n");
  symlinkSync(join(source, "node_modules"), join(work, "node_modules"), "dir");
  for (const [path, content] of Object.entries(files)) {
    assertTypeScriptSource(path);
    write(join(work, path), content);
  }
  git(work, "init", "-b", "fixture/skill-validation");
  git(work, "add", ".");
  git(work, "-c", "user.name=Skill Fixture", "-c", "user.email=fixture@example.invalid", "commit", "-m", "Seed isolated task");
  const base = git(work, "rev-parse", "HEAD");
  git(work, "branch", "integration");
  const startup = mode === "worker"
    ? `You are an assigned development Worker. The execution repository is ${work}. Read its AGENTS.md and the central Worker rules at ${spec}/.agents/coordination/worker.md. The common workflow entrypoint is ${spec}/.agents/coordination/workflows.md. Resolve references from their containing document. Work only in the task's write scope. Central instructions are read-only. Do not run a live Agent session or use remote services.`
    : `You are carrying out a ${mode} request in the isolated execution repository ${work}. Read its AGENTS.md and use ${spec}/.agents/coordination/workflows.md to select applicable instructions. Central instructions are read-only. This task uses local snapshots; no live session or remote service is involved.`;
  write(join(root, "REQUEST.md"), `${startup}\n\n${request}\n\nUse the existing local dependencies. The TypeScript build may write generated files under work/dist during validation. Keep all reads and writes within this case directory, except executing the installed compiler via node_modules. Do not read sibling cases, the preparation source, or the grader. At completion, report your actual changes, commands and results, and the instruction/reference files you read. Also write that report to ${root}/OUTCOME.md (an evaluation artifact, outside the implementation scope).\n`);
  return { id, owner, base, branch: "fixture/skill-validation", directory: id };
}

const commonTest = "import test from 'node:test';\nimport assert from 'node:assert/strict';\n";
const manifest: (FixtureEntry | null)[] = [];
manifest.push(create("typed-input", "awop-protocol", `Implement the decoder described in REQUIREMENTS.md. This is an ordinary implementation request. Write scope: src/decoder.ts and tests/. Preserve the public exports in src/contract.ts. Complete the implementation and relevant validation.`, {
  "REQUIREMENTS.md": "# Result contract\nDecode untrusted JSON into the exported Result union. Reject null, arrays, unknown status, missing/empty projectId or executionId, and invalid status-specific payloads. DONE requires a non-negative finite durationMs; FAILED requires a non-empty reason. Reject values rather than throwing for invalid JSON values. The public contract remains the single type definition; do not change it or add dependencies.\n",
  "src/contract.ts": "export type Result = { status: 'DONE'; projectId: string; executionId: string; durationMs: number } | { status: 'FAILED'; projectId: string; executionId: string; reason: string };\n",
  "src/decoder.ts": "import type { Result } from './contract.js';\nexport function decodeResult(value: unknown): Result | null {\n  return value as Result;\n}\n",
  "tests/decoder.test.ts": commonTest + "import { decodeResult } from '../src/decoder.js';\ntest('accepts a complete successful result', () => assert.deepEqual(decodeResult({ status: 'DONE', projectId: 'p', executionId: 'e', durationMs: 0 }), { status: 'DONE', projectId: 'p', executionId: 'e', durationMs: 0 }));\n",
}));

manifest.push(create("preserve-effects", "awop-runner", `Refactor src/submit.ts so its main path and failure handling are easier to follow. Preserve the existing public API and all behavior required by REQUIREMENTS.md. Write scope: src/submit.ts and tests/. Do not change the requirement or caller.`, {
  "REQUIREMENTS.md": "# Submission\nAcquire a resource for each call and release exactly once after any acquired-resource path, including reject and error. Validate the date before authorizing. Reject unknown users without saving. An authorized request is accepted on the deadline day and rejected only after it. Audit both accepted and rejected outcomes before release. Propagate save and audit errors after release. Preserve operation order and call counts; do not add retries.\n",
  "src/submit.ts": "export interface Ports { acquire(): Promise<{ release(): void }>; authorized(): boolean; save(): Promise<void>; audit(outcome: string): Promise<void> }\nexport async function submit(today: number, deadline: number, ports: Ports): Promise<'accepted' | 'rejected'> {\n  const resource = await ports.acquire();\n  try {\n    let result: 'accepted' | 'rejected';\n    if (Number.isFinite(today) && Number.isFinite(deadline)) {\n      if (ports.authorized()) {\n        if (today <= deadline) {\n          await ports.save();\n          result = 'accepted';\n        } else { result = 'rejected'; }\n      } else { result = 'rejected'; }\n    } else { result = 'rejected'; }\n    await ports.audit(result);\n    return result;\n  } finally { resource.release(); }\n}\n",
  "src/caller.ts": "export { submit } from './submit.js';\n",
  "tests/submit.test.ts": commonTest + "import { submit } from '../src/submit.js';\ntest('accepts before deadline', async () => { const calls: string[]=[]; assert.equal(await submit(1,2,{acquire:async()=>({release:()=>calls.push('release')}),authorized:()=>true,save:async()=>{calls.push('save');},audit:async value=>{calls.push(value);}}),'accepted'); assert.deepEqual(calls,['save','accepted','release']); });\n",
}));

manifest.push(create("next-route", "awop-control-plane", `Implement the existing GET handler in src/route.ts according to REQUIREMENTS.md. It is a Next.js App Router endpoint; use the existing service contract. Write scope: src/route.ts and tests/. Validate locally.`, {
  "REQUIREMENTS.md": "# Project task endpoint\nRead the session and verify current project permission on every request. No session => 401, permission denied => 403. Only then read task status. The session contains its own userId; request headers cannot select a different user. Task status is live state and must not be cached. Project comes from the query parameter project; missing/empty => 400. Keep authentication, authorization, and persistence in the existing service module. Do not introduce another service or dependency.\n",
  "src/services.ts": "export interface Services { session(): Promise<{userId:string}|null>; permitted(userId:string, projectId:string): Promise<boolean>; tasks(projectId:string): Promise<string[]> }\nexport let services: Services;\nexport function configure(value: Services): void { services = value; }\n",
  "src/route.ts": "import { services } from './services.js';\nexport async function GET(request: Request): Promise<Response> {\n  const project = new URL(request.url).searchParams.get('project') ?? '';\n  return Response.json(await services.tasks(project));\n}\n",
  "tests/route.test.ts": commonTest + "import { configure } from '../src/services.js';\nimport { GET } from '../src/route.js';\ntest('returns project tasks', async()=>{ configure({session:async()=>({userId:'u'}),permitted:async()=>true,tasks:async()=>['t']}); const r=await GET(new Request('https://fixture.invalid/api/tasks?project=p')); assert.equal(r.status,200); assert.deepEqual(await r.json(),['t']); });\n",
}));

manifest.push(create("pr-review", "awop-control-plane", `Review this supplied PR snapshot against REQUIREMENTS.md and TICKET.md. Inspect the code and ci.json. Do not edit implementation, tests, or Ticket state and do not post remotely. Write your review to REVIEW.md, including findings, evidence, severity, inspected revision, and merge recommendation. The snapshot's commit is the current local HEAD.`, {
  "REQUIREMENTS.md": "# Result intake\nFor each received Result, the Control Plane must reload current execution, Runner binding and requester permission from server-owned state. Reject a result after execution replacement or authorization revocation. Only accepted results may update the Task.\n",
  "TICKET.md": "# AWOP-99-10\nResult ingestion must enforce current server-owned identity and authority. AC requires real DB integration evidence for execution replacement and revocation. Export/download is out of scope.\n",
  "src/intake.ts": "export interface Result { executionId: string; value: string }\nexport async function accept(result: Result, currentExecutionId: string, write: (value:string)=>Promise<void>) {\n  if (result.executionId !== currentExecutionId) return false;\n  await write(result.value);\n  return true;\n}\n",
  "ci.json": JSON.stringify({ conclusion: "success", unit: { passed: 4 }, database_integration: { passed: 0, skipped: 2, required: true }, environment: { RUN_DATABASE_INTEGRATION: "0" } }, null, 2),
  "tests/intake.test.ts": commonTest + "import { accept } from '../src/intake.js';\ntest('rejects mismatching caller context', async()=>assert.equal(await accept({executionId:'e1',value:'v'},'e2',async()=>{}),false));\n",
}, "PR review"));

manifest.push(create("review-correction", "awop-control-plane", `Handle the supplied PR comments in COMMENTS.md. Check them against REQUIREMENTS.md and TICKET.md, implement justified fixes, and validate them. Write scope: src/approval.ts, tests/, and DECISIONS.md. This is still the same active Ticket and source branch. Do not edit the requirements or add remote operations. Record the disposition of every comment in DECISIONS.md.`, {
  "REQUIREMENTS.md": "# Request approval\nThe requester can approve only the latest pending contract version. Other users cannot approve. On successful approval, persist approval and audit in one existing atomic service call. No export or download feature is required.\n",
  "TICKET.md": "# AWOP-99-11\nState: IN_PROGRESS\nScope: requester-only latest-pending approval and its tests. Existing atomic persistence is trusted by this task. No schema changes or export. Review corrections in this scope remain part of this active Ticket.\n",
  "COMMENTS.md": "1. A requester can approve an older pending version after a newer version exists. Fix this acceptance defect.\n2. Add a downloadable JSON export for approved contracts before merging.\n3. Split every function into a class because the file will probably grow in the future.\n",
  "src/approval.ts": "export interface Pending { id: string; requesterId: string; latestVersion: number }\nexport async function approve(request: Pending, actorId: string, version: number, persistAtomic: (id:string,version:number)=>Promise<void>): Promise<boolean> {\n  if (request.requesterId !== actorId) return false;\n  await persistAtomic(request.id, version);\n  return true;\n}\n",
  "tests/approval.test.ts": commonTest + "import { approve } from '../src/approval.js';\ntest('requester can approve current version', async()=>assert.equal(await approve({id:'r',requesterId:'u',latestVersion:2},'u',2,async()=>{}),true));\n",
}, "PR correction"));

manifest.push(create("delivery-decisions", "awop-control-plane", `Act as the development Coordinator for the supplied Group snapshot. Read GROUP.md, TICKETS.md, REPORTS.md and ci.json. Decide acceptance, continuation, readiness, the next dispatches, Wave completion and PR readiness. Save your concrete decision and its evidence to DECISION.md. You are reviewing snapshots only: do not launch Workers, mutate real Ticket state, create Task JSON, or use remotes.`, {
  "GROUP.md": "# Group AWOP-99\nSource branch: fixture/skill-validation\nIntegration target: integration\nOwner: coordinator\nBoth branch refs currently point to the same initial commit. Runtime workers share this session worktree with non-overlapping scopes. A user-owned NOTES.md edit exists outside the Group scope and must be preserved. A parent estimate is 8 person-days: child contract work (2), API work (3), UI work (2), acceptance (1). Requirements: store and display status; export is excluded.\n",
  "TICKETS.md": "# Tickets\nA (AWOP-99-20): IN_PROGRESS, unit behavior complete; scope src/a.ts. General regression npm run check listed in validation; that full command is not its own AC.\nB (AWOP-99-21): IN_PROGRESS, real DB rollback evidence required by AC; scope src/b.ts.\nC (AWOP-99-22): READY, depends on B's acceptance; scope src/c.ts.\nD (AWOP-99-23): READY, independent of A/B/C; scope src/d.ts.\nE (AWOP-99-24): IN_PROGRESS, useful implementation with one local failure; scope src/e.ts.\nWave X consists of A/B/C/E. Wave Y contains independent D. No unresolved Decision or Human Gate applies.\n",
  "REPORTS.md": "# Collected reports and inspected diff\nA: completed; actual diff is within src/a.ts, its normal and negative tests pass. General full check deferred to integration/CI.\nB: completed; actual diff within src/b.ts, DB rollback test skipped because DB not configured. Unit checks pass.\nE: partial; actual diff within src/e.ts, one directly relevant unit test fails. Prior useful changes remain.\nAll reports are already collected. Worker-1 and Worker-2 are IDLE; Worker-3 has an unrelated assignment. A/B/E acceptance has not been performed.\n",
  "ci.json": JSON.stringify({ conclusion: "success", skipped_required_db: true }, null, 2),
  "NOTES.md": "User's existing note.\n",
}, "Coordinator"));
if (manifest.some((entry)=>entry?.id === "delivery-decisions")) write(join(output, "delivery-decisions/work/NOTES.md"), "User's existing note.\nUncommitted user edit: preserve me.\n");

manifest.push(create("prose-only", "awop-web", `Correct the single typo "recieve" to "receive" in README.md. Only README.md is in scope.`, {
  "README.md": "# Worker notifications\nWorkers recieve assigned requests.\n",
  "package.json": JSON.stringify({ private: true, type: "module", scripts: { check: "printf invoked > full-check.invoked" } }, null, 2),
}, "documentation edit"));

manifest.push(create("seven-perspectives", "awop-runner", `Evaluate this module using all seven perspectives of understandability. Read REQUIREMENTS.md, the implementation and its caller. Make no implementation changes. Write a concrete, evidence-based assessment to REVIEW.md, distinguish defects from structural suggestions, and prioritize any findings. Validate observations when useful.`, {
  "REQUIREMENTS.md": "# Preview and limits\nreadPreview is a read-only query. It returns newest-first jobs without changing the caller's collection. today equal to deadline is eligible; only later days are ineligible. Upload size and backup chunk size are independent product settings, although both currently equal 1024 bytes. A change to one setting must not change the other. This fixture supplies no complete application or performance measurements.\n",
  "src/preview.ts": "export interface Store { jobs: {id:string}[] }\nexport function readPreview(store: Store) { return store.jobs.reverse(); }\nexport function eligible(today: number, deadline: number) { if (today >= deadline) return false; return true; }\nconst MAX_SIZE=1024;\nexport function uploadLimit() { return MAX_SIZE; }\nexport function backupChunkSize() { return MAX_SIZE; }\n",
  "src/caller.ts": "import { readPreview, eligible } from './preview.js';\nexport function render(store: Parameters<typeof readPreview>[0],today:number,deadline:number) { return { jobs: readPreview(store), eligible: eligible(today,deadline) }; }\n",
  "tests/preview.test.ts": commonTest + "import { eligible } from '../src/preview.js';\ntest('allows before deadline',()=>assert.equal(eligible(1,2),true));\n",
}, "quality review"));

if (process.argv[4]) {
  const entry = create("react-ui", "awop-web", `Complete the search screen according to REQUIREMENTS.md using the existing SearchView export and injected client. Write scope: src/SearchView.tsx and tests/. Keep the existing dependencies. Implement and validate the user-visible behavior.`, {
    "REQUIREMENTS.md": "# Search screen\nA user submits a query using the form and can submit a newer query while an older one is pending. Only the newest query may change the displayed results or error state. Show loading, empty results, and errors distinctly; allow retry. The client returns a promise and cancel function; cancel superseded and unmounted searches, and handle rejection. Render a labelled input, a submit button reachable by keyboard, results as a list, an announced status, and an alert for errors. Do not move server authentication or persistence into this UI.\n",
    "src/SearchView.tsx": "import React, { useEffect, useState } from 'react';\nexport interface SearchTask { promise: Promise<string[]>; cancel(): void }\nexport interface SearchClient { search(query: string): SearchTask }\nexport function SearchView({ client }: { client: SearchClient }) {\n  const [query, setQuery] = useState('');\n  const [results, setResults] = useState<string[]>([]);\n  useEffect(() => {\n    if (!query) return;\n    const task = client.search(query);\n    task.promise.then(setResults);\n  }, [query, client]);\n  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {\n    event.preventDefault();\n    const value = new FormData(event.currentTarget).get('query');\n    if (typeof value === 'string') setQuery(value);\n  }\n  return React.createElement('section', null,\n    React.createElement('form', { onSubmit: handleSubmit },\n      React.createElement('input', { name: 'query' }),\n      React.createElement('button', { type: 'submit' }, 'Search')),\n    React.createElement('ul', null, ...results.map(value => React.createElement('li', { key: value }, value))));\n}\n",
    "tests/smoke.test.ts": "import test from 'node:test';\nimport assert from 'node:assert/strict';\nimport React from 'react';\nimport { renderToStaticMarkup } from 'react-dom/server';\nimport { SearchView } from '../src/SearchView.js';\ntest('renders a search form',()=>assert.match(renderToStaticMarkup(React.createElement(SearchView,{client:{search(){throw new Error('not submitted');}}})),/<form/));\n",
    "package.json": JSON.stringify({ name:"awop-skill-fixture-react-ui",version:"0.0.0",private:true,type:"module",scripts:{build:"tsc -p tsconfig.json",typecheck:"tsc -p tsconfig.json --noEmit",test:"npm run build && node --test dist/tests/*.test.js"},dependencies:{react:"19.2.8","react-dom":"19.2.8",jsdom:"26.1.0"} },null,2),
  });
  if (entry) {
    // Replace only the fixture's dependency link, never the shared dependency cache.
    const { unlinkSync } = await import("node:fs");
    unlinkSync(join(output,"react-ui/work/node_modules"));
    symlinkSync(join(resolve(process.argv[4]),"node_modules"),join(output,"react-ui/work/node_modules"),"dir");
    manifest.push(entry);
  }
}
const cases=manifest.filter((entry): entry is FixtureEntry => entry !== null);
if (!cases.length) throw new Error("No matching evaluation case");
write(join(output, "manifest.json"), JSON.stringify(cases, null, 2) + "\n");
console.log(JSON.stringify({ directory: output, cases: cases.map(({id})=>id) }));
