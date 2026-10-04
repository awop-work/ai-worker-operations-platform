import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtemp, mkdir, readFile, rm, symlink, writeFile, lstat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { after, before, test } from "node:test";

type Row = Record<string, unknown>;
type Query = Record<string, unknown>;
type Model = Readonly<{
  create(args: Query): Promise<Row>;
  createMany(args: Query): Promise<{ count: number }>;
  deleteMany(args: Query): Promise<{ count: number }>;
  findFirst(args: Query): Promise<Row | null>;
  findFirstOrThrow(args: Query): Promise<Row>;
  findMany(args: Query): Promise<Row[]>;
  findUnique(args: Query): Promise<Row | null>;
  update(args: Query): Promise<Row>;
}>;
type Database = Readonly<{
  $connect(): Promise<void>;
  $disconnect(): Promise<void>;
  $transaction<T>(operation: (transaction: Database) => Promise<T>): Promise<T>;
  [model: string]: unknown;
}>;
type Handler = (request: Request) => Promise<Response>;
type Auth = Readonly<{
  issueCredential(input: Query): Promise<{ credential: string }>;
  connectSession(input: Query): Promise<unknown>;
  verifyRequest(credential: string, input: Query): Promise<unknown>;
}>;
type UninstallShell = (options: Query, io: Query) => Promise<number>;

const enabled = process.env.RUN_DATABASE_INTEGRATION === "1";
const testUrl = process.env.TEST_DATABASE_URL;
const controlPlaneRoot = process.env.AWOP_CONTROL_PLANE_ROOT;
const runnerRoot = process.env.AWOP_RUNNER_ROOT;
const evidenceDirectory = resolve(
  process.env.AWOP_ACCEPTANCE_EVIDENCE_DIR ??
    "implementation-tasks/acceptance-artifacts/runner-self-revocation/integration",
);
const origin = "https://control.example.test";
const now = new Date("2026-10-03T00:00:00Z");
const prefix = `r44-${randomUUID()}`;
const fixtureRunners: string[] = [];
const fixtureProjects: string[] = [];
const fixtureOwners: string[] = [];
const evidence: { scenario: string; result: "passed" | "not_run" }[] = [];
const requiredScenarios = [
  "dedicated-db-input-guard",
  "success-local-delete-server-revocation-and-isolation",
  "communication-failure-retains-state-and-retries",
  "lost-response-and-local-partial-failure-read-only-retry",
] as const;
let database: Database | undefined;
let generation = 0;
let Route: ((dependencies: Query) => Handler) | undefined;
let makeAuthentication: ((dependencies: Query) => Auth) | undefined;
let makeRemoval: ((client: Database, now: () => Date) => Query) | undefined;
let runUninstall: UninstallShell | undefined;

function model(name: string, client = database): Model {
  const candidate = client?.[name];
  assert.equal(typeof candidate, "object", `Expected database model ${name}.`);
  return candidate as Model;
}

function loopbackTestDatabase(value: string): void {
  const url = new URL(value);
  const host = url.hostname.replace(/^\[|\]$/gu, "");
  assert.ok(["postgres:", "postgresql:"].includes(url.protocol), "PostgreSQL test database required.");
  assert.ok(["localhost", "127.0.0.1", "::1"].includes(host), "Loopback test database required.");
  assert.equal(decodeURIComponent(url.pathname.slice(1)), "awop_test", "Dedicated test database required.");
}

function parseRecord(value: string): Row {
  const parsed: unknown = JSON.parse(value);
  assert.equal(typeof parsed, "object");
  assert.ok(parsed !== null && !Array.isArray(parsed));
  return parsed as Row;
}

async function importFrom<T>(root: string, relativePath: string): Promise<T> {
  const file = resolve(root, relativePath);
  const namespace: unknown = await import(pathToFileURL(file).href);
  assert.equal(typeof namespace, "object");
  return namespace as T;
}

before(async () => {
  if (!enabled) return;
  assert.ok(testUrl, "TEST_DATABASE_URL must be injected for the dedicated DB gate.");
  assert.ok(controlPlaneRoot, "AWOP_CONTROL_PLANE_ROOT is required.");
  assert.ok(runnerRoot, "AWOP_RUNNER_ROOT is required.");
  loopbackTestDatabase(testUrl);

  const prismaModule = await importFrom<{ PrismaClient: new (options: Query) => Database }>(
    controlPlaneRoot,
    "node_modules/@prisma/client/index.js",
  );
  database = new prismaModule.PrismaClient({ datasources: { db: { url: testUrl } } });
  await database.$connect();

  const [routeModule, authModule, removalModule, runnerModule] = await Promise.all([
    importFrom<{ createRunnerSelfRevocationRoute: (dependencies: Query) => Handler }>(
      controlPlaneRoot,
      "dist/control-plane-tests/src/app/api/runner/v1/unregister/route-implementation.js",
    ),
    importFrom<{ createRunnerAuthentication: (dependencies: Query) => Auth }>(
      controlPlaneRoot,
      "dist/control-plane-tests/src/control-server/runner-transport/runner-authentication.js",
    ),
    importFrom<{ createRunnerRegistrationRemoval: (client: Database, now: () => Date) => Query }>(
      controlPlaneRoot,
      "dist/control-plane-tests/src/control-server/runner-transport/runner-registration-removal.js",
    ),
    importFrom<{ runRunnerAppUninstallShell: UninstallShell }>(
      runnerRoot,
      ".test-dist/src/runtime/runner-app-uninstall.js",
    ),
  ]);
  Route = routeModule.createRunnerSelfRevocationRoute;
  makeAuthentication = authModule.createRunnerAuthentication;
  makeRemoval = removalModule.createRunnerRegistrationRemoval;
  runUninstall = runnerModule.runRunnerAppUninstallShell;

  const current = await model("restoreGeneration").findFirst({ where: { isCurrent: true } });
  assert.ok(current, "Dedicated test database must be migrated and seeded.");
  const currentGeneration = current.generation;
  assert.ok(typeof currentGeneration === "bigint" || typeof currentGeneration === "number");
  generation = Number(currentGeneration);
  assert.ok(Number.isSafeInteger(generation));
  const owners = [`${prefix}-owner`, `${prefix}-other`];
  fixtureOwners.push(...owners);
  await model("user").createMany({ data: owners.map((userId, index) => ({
    userId,
    githubNumericId: BigInt(Date.now()) * 100_000n + BigInt(process.pid) * 2n + BigInt(index),
    githubAccountName: userId,
  })) });
});

after(async () => {
  if (database !== undefined) {
    try {
      await model("pairingCode").deleteMany({ where: { ownerUserId: { in: fixtureOwners } } });
      await model("applicationSession").deleteMany({ where: { userId: { in: fixtureOwners } } });
      await model("repositoryRunnerBinding").deleteMany({ where: { runnerId: { in: fixtureRunners } } });
      await model("runnerBinding").deleteMany({ where: { runnerId: { in: fixtureRunners } } });
      await model("runnerSession").deleteMany({ where: { runnerId: { in: fixtureRunners } } });
      await model("runnerDeviceCredential").deleteMany({ where: { runnerId: { in: fixtureRunners } } });
      await model("runner").deleteMany({ where: { runnerId: { in: fixtureRunners } } });
      await model("repository").deleteMany({ where: { projectId: { in: fixtureProjects } } });
      await model("projectAutomationSettings").deleteMany({ where: { projectId: { in: fixtureProjects } } });
      await model("project").deleteMany({ where: { projectId: { in: fixtureProjects } } });
      await model("user").deleteMany({ where: { userId: { in: fixtureOwners } } });
    } finally {
      await database.$disconnect();
    }
  }
  if (!enabled) {
    evidence.push({ scenario: "dedicated-real-api-and-database-gate", result: "not_run" });
  }
  await mkdir(evidenceDirectory, { recursive: true });
  await writeFile(join(evidenceDirectory, "result.json"), `${JSON.stringify({
    ticket: "AWOP-05-10-R44",
    status: !enabled ? "not_run" : requiredScenarios.every((scenario) =>
      evidence.some((entry) => entry.scenario === scenario && entry.result === "passed"),
    ) ? "passed" : "failed",
    scenarios: evidence,
    signingAndUserAppUpdate: "not_in_scope",
  }, null, 2)}\n`, { mode: 0o600 });
});

function authentication(): Auth {
  assert.ok(database && makeAuthentication);
  return makeAuthentication({
    client: database,
    controlServerOrigin: origin,
    hmacEnvironment: "integration",
    keyResolver: { currentVersion: () => 1, versions: () => [1], resolve: () => new Uint8Array(32).fill(19) },
    now: () => now,
  });
}

async function fixture(label: string): Promise<{
  home: string;
  root: string;
  runnerId: string;
  credential: string;
  registration: Row;
  handler: Handler;
  otherRunnerId: string;
  otherBefore: unknown;
  run(failCredentialRemoval?: boolean, fetchMode?: "normal" | "fail" | "lose-response"): Promise<number>;
  stdout: string[];
  keepPaths: string[];
  storedCredential(): string | undefined;
  cleanup(): Promise<void>;
}> {
  assert.ok(database && Route && makeRemoval && runUninstall);
  const runnerId = `${prefix}-${label}`;
  const otherRunnerId = `${prefix}-${label}-other`;
  fixtureRunners.push(runnerId, otherRunnerId);
  const ownerUserId = fixtureOwners[0];
  const otherOwnerUserId = fixtureOwners[1];
  assert.ok(ownerUserId && otherOwnerUserId);

  async function createRunner(id: string, userId: string, addCredential: boolean) {
    await model("runner").create({ data: { runnerId: id, ownerUserId: userId, displayName: "R44 fixture", platform: "MACOS", status: "PAUSED" } });
    const auth = authentication();
    const envelope = addCredential
      ? await database!.$transaction((transaction) => auth.issueCredential({ transaction, runnerId: id, ownerUserId: userId, restoreGeneration: generation }))
      : undefined;
    let sessionId: string | undefined;
    if (envelope) {
      sessionId = `${id}-session`;
      await auth.connectSession({ credential: envelope.credential, request: {
        runnerId: id, sessionId, controlServerOrigin: origin, protocol: "https", restoreGeneration: generation, supportedSchemaVersions: [1],
      } });
    }
    await model("runner").update({ where: { runnerId: id }, data: { status: "AVAILABLE" } });
    const projectId = `${id}-project`;
    fixtureProjects.push(projectId);
    await model("project").create({ data: { projectId, name: "R44 fixture", createdByUserId: userId } });
    const repositoryId = `${projectId}-repo`;
    await model("repository").create({ data: { projectId, repositoryId, normalizedIdentifier: `fixture/${repositoryId}`, baseBranch: "main", status: "ACTIVE", createdByUserId: userId } });
    await model("runnerBinding").create({ data: { runnerBindingId: `${projectId}-binding`, projectId, runnerId: id, status: "ACTIVE" } });
    await model("repositoryRunnerBinding").create({ data: {
      repositoryRunnerBindingId: `${projectId}-repo-binding`, projectId, repositoryId, runnerId: id,
      status: "ALLOWED", authorizedByUserId: userId, authorizedAt: now,
    } });
    return { auth, envelope, sessionId };
  }

  const target = await createRunner(runnerId, ownerUserId, true);
  const other = await createRunner(otherRunnerId, otherOwnerUserId, true);
  assert.ok(target.envelope && other.envelope && target.sessionId);
  const removal = makeRemoval(database, () => now);
  const handler = Route({ removal, authentication: target.auth, allowedOrigin: origin });
  const home = await mkdtemp(join(tmpdir(), "awop-r44-fixture-"));
  const root = join(home, "Library/Application Support/AWOP/Runner");
  const versionDirectory = join(root, "versions/0.1.20");
  const executable = join(versionDirectory, "bin/awop-runner");
  await mkdir(dirname(executable), { recursive: true });
  await writeFile(executable, "synthetic-fixture-runner", { mode: 0o700 });
  await symlink("versions/0.1.20", join(root, "current"));
  await mkdir(join(root, "state"), { recursive: true });
  const registration = { version: 2, runnerId, ownerUserId, controlServerOrigin: origin, restoreGeneration: generation };
  await writeFile(join(root, "state/registration.json"), JSON.stringify(registration), { mode: 0o600 });
  const launchAgent = join(home, "Library/LaunchAgents/com.awop.local-runner.plist");
  await mkdir(dirname(launchAgent), { recursive: true });
  await writeFile(launchAgent, "synthetic-launch-agent", { mode: 0o600 });
  const keepPaths = ["repository", "worktree", "git-credential", "ai-cli-credential", "other-runner", "Applications/AWOP Runner.app"];
  for (const relativePath of keepPaths) {
    await mkdir(join(home, relativePath), { recursive: true });
    await writeFile(join(home, relativePath, "keep"), "keep");
  }
  const stdout: string[] = [];
  const stderr: string[] = [];
  let rejectCredentialRemoval = false;
  let storedCredential: string | undefined = target.envelope.credential;
  const hostPort = {
    assertSupportedPlatform() {},
    async registerLaunchAgent() {},
    async unregisterLaunchAgent() { await rm(launchAgent, { force: true }); },
  };
  const options = {
    homeDirectory: home,
    hostPort,
    fetch: async (input: string | URL | Request, init?: RequestInit) => {
      if (mode === "fail") throw new Error("fixture communication failure");
      const response = await handler(new Request(input, init));
      if (mode === "lose-response" && response.status === 204) throw new Error("fixture response lost after server commit");
      return response;
    },
    credentialStoreFactory: () => ({
      get() { return storedCredential === undefined
        ? { ok: false as const, status: "PAUSED" as const, reasonCode: "CREDENTIAL_NOT_FOUND" as const }
        : { ok: true as const, status: "OK" as const, value: storedCredential }; },
      delete() {
        if (rejectCredentialRemoval) {
          return { ok: false as const, status: "PAUSED" as const, reasonCode: "CREDENTIAL_ACCESS_DENIED" as const };
        }
        storedCredential = undefined;
        return { ok: true as const, status: "OK" as const };
      },
    }),
  };
  let mode: "normal" | "fail" | "lose-response" = "normal";
  async function snapshot(id: string) {
    return {
      runner: await model("runner").findUnique({ where: { runnerId: id } }),
      credentials: await model("runnerDeviceCredential").findMany({ where: { runnerId: id }, orderBy: { credentialId: "asc" } }),
      sessions: await model("runnerSession").findMany({ where: { runnerId: id } }),
      bindings: await model("runnerBinding").findMany({ where: { runnerId: id }, orderBy: { runnerBindingId: "asc" } }),
      repositoryBindings: await model("repositoryRunnerBinding").findMany({ where: { runnerId: id }, orderBy: { repositoryRunnerBindingId: "asc" } }),
    };
  }
  const otherBefore = await snapshot(otherRunnerId);
  return {
    home, root, runnerId, credential: target.envelope.credential, registration, handler, otherRunnerId, otherBefore, stdout, keepPaths,
    storedCredential() { return storedCredential; },
    async run(failCredentialRemoval = false, fetchMode = "normal") {
      rejectCredentialRemoval = failCredentialRemoval;
      mode = fetchMode;
      return runUninstall!({
        ...options,
        hostPort,
        credentialStoreFactory: options.credentialStoreFactory,
      }, {
        stdout: (message: string) => stdout.push(message),
        stderr: (message: string) => stderr.push(message),
      });
    },
    async cleanup() {
      await rm(home, { recursive: true, force: true });
      // Keep snapshots in the suite, but ensure no fixture credentials survive cleanup.
    },
  };
}

async function stateFor(runnerId: string) {
  return {
    runner: await model("runner").findUnique({ where: { runnerId } }),
    credentials: await model("runnerDeviceCredential").findMany({ where: { runnerId } }),
    sessions: await model("runnerSession").findMany({ where: { runnerId } }),
    bindings: await model("runnerBinding").findMany({ where: { runnerId } }),
    repositoryBindings: await model("repositoryRunnerBinding").findMany({ where: { runnerId } }),
  };
}

const skip = !enabled;

test("Dedicated DB guard accepts only loopback awop_test targets", () => {
  assert.doesNotThrow(() => loopbackTestDatabase("postgresql://localhost:5432/awop_test?schema=public"));
  assert.throws(() => loopbackTestDatabase("postgresql://example.invalid:5432/awop_test"));
  assert.throws(() => loopbackTestDatabase("postgresql://localhost:5432/awop_prod"));
  evidence.push({ scenario: "dedicated-db-input-guard", result: "passed" });
});

test("Runner uninstall connects to the real revocation handler and removes only fixture data", { skip }, async () => {
  const f = await fixture("success");
  try {
    assert.equal(await f.run(), 0);
    const result = parseRecord(f.stdout[0] ?? "{}");
    assert.equal(result.serverRevocationConfirmed, true);
    assert.equal(result.credentialRemoval, "REMOVED");
    assert.equal((await stateFor(f.runnerId)).runner?.status, "REVOKED");
    assert.ok((await stateFor(f.runnerId)).credentials.every((row) => row.status !== "ACTIVE" && row.status !== "PREPARED"));
    assert.ok((await stateFor(f.runnerId)).sessions.every((row) => row.status === "CLOSED"));
    assert.ok((await stateFor(f.runnerId)).bindings.every((row) => row.status === "REVOKED"));
    assert.ok((await stateFor(f.runnerId)).repositoryBindings.every((row) => row.status === "REVOKED"));
    await assert.rejects(authentication().verifyRequest(f.credential, { runnerId: f.runnerId }));
    assert.deepEqual(await stateFor(f.otherRunnerId), f.otherBefore);
    await assert.rejects(lstat(join(f.root, "state")), { code: "ENOENT" });
    await assert.rejects(lstat(join(f.root, "versions")), { code: "ENOENT" });
    await assert.rejects(lstat(join(f.home, "Library/LaunchAgents/com.awop.local-runner.plist")), { code: "ENOENT" });
    for (const relativePath of f.keepPaths) assert.equal(await readFile(join(f.home, relativePath, "keep"), "utf8"), "keep");
    evidence.push({ scenario: "success-local-delete-server-revocation-and-isolation", result: "passed" });
  } finally { await f.cleanup(); }
});

test("Communication failure keeps local registration and can retry", { skip }, async () => {
  const f = await fixture("communication");
  try {
    assert.equal(await f.run(false, "fail"), 1);
    assert.equal((await stateFor(f.runnerId)).runner?.status, "AVAILABLE");
    assert.deepEqual(parseRecord(await readFile(join(f.root, "state/uninstall-pending.json"), "utf8")), f.registration);
    await assert.rejects(lstat(join(f.root, "state/registration.json")), { code: "ENOENT" });
    await lstat(join(f.root, "versions/0.1.20/bin/awop-runner"));
    assert.equal(f.storedCredential(), f.credential);
    assert.equal(await f.run(), 0);
    assert.equal((await stateFor(f.runnerId)).runner?.status, "REVOKED");
    evidence.push({ scenario: "communication-failure-retains-state-and-retries", result: "passed" });
  } finally { await f.cleanup(); }
});

test("Lost response and local credential deletion failure both retry safely", { skip }, async () => {
  const f = await fixture("retry");
  try {
    assert.equal(await f.run(true, "lose-response"), 1);
    assert.equal((await stateFor(f.runnerId)).runner?.status, "REVOKED");
    assert.equal(parseRecord(await readFile(join(f.root, "state/uninstall-pending.json"), "utf8")).runnerId, f.runnerId);
    await lstat(join(f.root, "versions/0.1.20/bin/awop-runner"));
    assert.equal(await f.run(true), 1);
    assert.equal((await stateFor(f.runnerId)).runner?.status, "REVOKED");
    assert.equal(await f.run(), 0);
    await assert.rejects(lstat(join(f.root, "state")), { code: "ENOENT" });
    await assert.rejects(lstat(join(f.root, "versions")), { code: "ENOENT" });
    assert.deepEqual(await stateFor(f.otherRunnerId), f.otherBefore);
    evidence.push({ scenario: "lost-response-and-local-partial-failure-read-only-retry", result: "passed" });
  } finally { await f.cleanup(); }
});
