import assert from "node:assert/strict";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";

import { spawnSync } from "node:child_process";
import { validateExistingConfiguration } from "./setup-local-environment.js";

const configureCommand = resolve("scripts/awop-ops");
function configureLocalEnvironment(root: string): string {
  const result = spawnSync(configureCommand, ["local-configure"], { cwd: root, encoding: "utf8" });
  if (result.status !== 0) throw new Error(result.stderr.trim());
  switch (result.stdout.trim()) {
    case "Local configuration created. Existing files were not overwritten; the database was not started.": return "created";
    case "Local configuration synchronized. Existing files were preserved; the database was not started.": return "updated";
    case "Existing local configuration validated.": return "validated";
    default: throw new Error("Unexpected setup output");
  }
}

function createWorkspace(): Readonly<{ root: string; workspaceRoot: string }> {
  const workspaceRoot = mkdtempSync(join(tmpdir(), "awop-local-setup-test-"));
  const root = resolve(workspaceRoot, "ai-worker-operations-platform");
  const controlPlane = resolve(root, "../awop-control-plane");
  const web = resolve(root, "../awop-web");
  const runner = resolve(root, "../awop-runner");
  const protocol = resolve(root, "../awop-protocol");
  mkdirSync(root, { recursive: true });
  mkdirSync(controlPlane, { recursive: true });
  mkdirSync(web, { recursive: true });
  mkdirSync(runner, { recursive: true });
  mkdirSync(protocol, { recursive: true });
  writeFileSync(resolve(root, "package.json"), '{"name":"ai-worker-operations-platform"}\n');
  writeFileSync(resolve(root, ".gitignore"), ".env*\n");
  writeFileSync(resolve(controlPlane, "package.json"), '{"name":"@awop/control-plane"}\n');
  writeFileSync(resolve(controlPlane, ".gitignore"), ".env*\n/opt/\n");
  writeFileSync(
    resolve(controlPlane, ".env.example"),
    [
      "APP_BASE_URL=http://127.0.0.1:3000",
      "DATABASE_URL=postgresql://DB_USER:DB_PASSWORD@127.0.0.1:5432/DB_NAME?schema=public",
      "TEST_DATABASE_URL=postgresql://DB_USER:DB_PASSWORD@127.0.0.1:5432/DB_NAME_TEST?schema=public",
      "AWOP_AUTH_HMAC_ENVIRONMENT=development",
      "CREDENTIALS_DIRECTORY=/run/credentials/SYSTEMD_UNIT_NAME",
      "AWOP_DATABASE_URL_CREDENTIAL=CREDENTIAL_ID_DATABASE_URL",
      "AWOP_APPLICATION_SESSION_HMAC_CREDENTIAL=CREDENTIAL_ID_APPLICATION_SESSION",
      "AWOP_OAUTH_STATE_HMAC_CREDENTIAL=CREDENTIAL_ID_OAUTH_STATE",
      "AWOP_RUNNER_DEVICE_HMAC_CREDENTIAL=CREDENTIAL_ID_RUNNER_DEVICE",
      "AWOP_CONFIRMATION_CODE_HMAC_CREDENTIAL=CREDENTIAL_ID_CONFIRMATION_CODE",
      "AWOP_GITHUB_OAUTH_CLIENT_ID_CREDENTIAL=CREDENTIAL_ID_GITHUB_OAUTH_CLIENT_ID",
      "AWOP_GITHUB_OAUTH_CLIENT_SECRET_CREDENTIAL=CREDENTIAL_ID_GITHUB_OAUTH_CLIENT_SECRET",
      "AWOP_REMOTE_CANCEL_CLAIM_TTL_MS=30000",
      "",
    ].join("\n"),
  );
  writeFileSync(resolve(web, "package.json"), '{"name":"@awop/web"}\n');
  writeFileSync(resolve(runner, "package.json"), '{"name":"@awop/runner"}\n');
  writeFileSync(resolve(runner, ".gitignore"), ".env*\n!.env.runner.example\n");
  writeFileSync(
    resolve(runner, ".env.runner.example"),
    "CONTROL_SERVER_URL=http://127.0.0.1:3000\n",
  );
  writeFileSync(resolve(protocol, "package.json"), '{"name":"@awop/protocol"}\n');
  return { root, workspaceRoot };
}

function localConfigurationFiles(root: string): ReadonlyMap<string, string> {
  const controlPlane = resolve(root, "../awop-control-plane");
  const web = resolve(root, "../awop-web");
  const runner = resolve(root, "../awop-runner");
  const credentialsDirectory = resolve(controlPlane, "opt");
  const paths = [
    resolve(root, ".env.postgres.local"),
    resolve(controlPlane, ".env"),
    resolve(controlPlane, ".env.local"),
    resolve(web, ".env.local"),
    resolve(credentialsDirectory, "database-url"),
    resolve(credentialsDirectory, "application-session"),
    resolve(credentialsDirectory, "oauth-state"),
    resolve(credentialsDirectory, "runner-device"),
    resolve(credentialsDirectory, "confirmation-code"),
    resolve(runner, ".env.runner.local"),
  ];
  return new Map(paths.map((path) => [path, readFileSync(path, "utf8")]));
}

test("creates local configuration when Control Plane has only .env.example", () => {
  const { root, workspaceRoot } = createWorkspace();
  const examplePath = resolve(root, "../awop-control-plane/.env.example");
  try {
    const exampleContents = readFileSync(examplePath, "utf8");
    assert.equal(configureLocalEnvironment(root), "created");
    const firstContents = localConfigurationFiles(root);
    assert.equal(firstContents.size, 10);
    assert.equal(
      firstContents.get(resolve(root, "../awop-runner/.env.runner.local")),
      "CONTROL_SERVER_URL=http://127.0.0.1:3001\n",
    );
    assert.equal(
      firstContents.get(resolve(root, "../awop-web/.env.local")),
      "APP_BASE_URL=http://127.0.0.1:3000\n",
    );

    const credentialsDirectory = resolve(root, "../awop-control-plane/opt");
    const credentialNames = readdirSync(credentialsDirectory).sort();
    assert.deepEqual(credentialNames, [
      "application-session",
      "confirmation-code",
      "database-url",
      "oauth-state",
      "runner-device",
    ]);
    assert.equal(statSync(credentialsDirectory).mode & 0o077, 0);
    for (const path of firstContents.keys()) {
      assert.equal(statSync(path).mode & 0o077, 0);
    }
    assert.equal(existsSync(resolve(root, "../awop-web/.env")), false);
    assert.equal(existsSync(resolve(root, "../awop-web/.env.local")), true);
    assert.equal(existsSync(resolve(root, "../awop-protocol/.env")), false);

    assert.equal(configureLocalEnvironment(root), "validated");
    assert.deepEqual(localConfigurationFiles(root), firstContents);
    assert.equal(readFileSync(examplePath, "utf8"), exampleContents);
  } finally {
    rmSync(workspaceRoot, { recursive: true, force: true });
  }
});

test("converts an untouched .env.example copy into local configuration", () => {
  const { root, workspaceRoot } = createWorkspace();
  const controlPlane = resolve(root, "../awop-control-plane");
  const examplePath = resolve(controlPlane, ".env.example");
  const environmentPath = resolve(controlPlane, ".env");
  const runner = resolve(root, "../awop-runner");
  const runnerExamplePath = resolve(runner, ".env.runner.example");
  const runnerEnvironmentPath = resolve(runner, ".env.runner.local");
  try {
    const exampleContents = readFileSync(examplePath, "utf8");
    const runnerExampleContents = readFileSync(runnerExamplePath, "utf8");
    writeFileSync(environmentPath, exampleContents, { mode: 0o644 });
    writeFileSync(runnerEnvironmentPath, runnerExampleContents, { mode: 0o644 });

    assert.equal(configureLocalEnvironment(root), "created");

    const configuredEnvironment = readFileSync(environmentPath, "utf8");
    assert.equal(
      /DATABASE_URL=postgresql:\/\/awop_local:[a-f0-9]+@127\.0\.0\.1:5432\/awop_dev\?schema=public/u.test(configuredEnvironment),
      true,
    );
    assert.equal(
      /TEST_DATABASE_URL=postgresql:\/\/awop_local:[a-f0-9]+@127\.0\.0\.1:5432\/awop_test\?schema=public/u.test(configuredEnvironment),
      true,
    );
    assert.equal(/DB_USER|DB_PASSWORD|DB_NAME|CREDENTIAL_ID|SYSTEMD_UNIT_NAME/u.test(configuredEnvironment), false);
    assert.equal(configuredEnvironment.includes("AWOP_REMOTE_CANCEL_CLAIM_TTL_MS=30000"), true);
    assert.equal(
      configuredEnvironment.includes("AWOP_GITHUB_OAUTH_CLIENT_ID_CREDENTIAL=github-oauth-client-id"),
      true,
    );
    assert.equal(
      configuredEnvironment.includes("AWOP_GITHUB_OAUTH_CLIENT_SECRET_CREDENTIAL=github-oauth-client-secret"),
      true,
    );
    assert.equal(readFileSync(examplePath, "utf8"), exampleContents);
    assert.equal(
      readFileSync(runnerEnvironmentPath, "utf8"),
      "CONTROL_SERVER_URL=http://127.0.0.1:3001\n",
    );
    assert.equal(
      readFileSync(resolve(root, "../awop-web/.env.local"), "utf8"),
      "APP_BASE_URL=http://127.0.0.1:3000\n",
    );
    assert.equal(readFileSync(runnerExamplePath, "utf8"), runnerExampleContents);
    assert.equal(statSync(environmentPath).mode & 0o077, 0);
    assert.equal(statSync(runnerEnvironmentPath).mode & 0o077, 0);
    assert.equal(configureLocalEnvironment(root), "validated");
  } finally {
    rmSync(workspaceRoot, { recursive: true, force: true });
  }
});

test("aligns the Web origin with Control Plane and rejects a mismatch", () => {
  const { root, workspaceRoot } = createWorkspace();
  const webEnvironmentPath = resolve(root, "../awop-web/.env.local");
  try {
    assert.equal(configureLocalEnvironment(root), "created");
    writeFileSync(webEnvironmentPath, "APP_BASE_URL=http://localhost:3000\n");

    assert.throws(
      () => configureLocalEnvironment(root),
      /awop-web\/\.env\.local APP_BASE_URL must match awop-control-plane\/\.env\.local/u,
    );
    assert.equal(
      readFileSync(webEnvironmentPath, "utf8"),
      "APP_BASE_URL=http://localhost:3000\n",
    );
  } finally {
    rmSync(workspaceRoot, { recursive: true, force: true });
  }
});

test("resolves database URL references and synchronizes the runtime credential", () => {
  const { root, workspaceRoot } = createWorkspace();
  const controlPlane = resolve(root, "../awop-control-plane");
  const databaseCredentialPath = resolve(controlPlane, "opt/database-url");
  try {
    assert.equal(configureLocalEnvironment(root), "created");

    const postgresEnvironment = Object.fromEntries(
      readFileSync(resolve(root, ".env.postgres.local"), "utf8")
        .split(/\r?\n/u)
        .filter((line) => line.includes("="))
        .map((line) => {
          const separator = line.indexOf("=");
          return [line.slice(0, separator), line.slice(separator + 1)];
        }),
    );
    const databaseUrl = new URL(postgresEnvironment.DATABASE_URL);
    const databaseUrlReference =
      "postgresql://${AWOP_POSTGRES_USER}:${AWOP_POSTGRES_PASSWORD}@127.0.0.1:5432/awop_dev?schema=public";
    const testDatabaseUrlReference =
      "postgresql://${AWOP_POSTGRES_USER}:${AWOP_POSTGRES_PASSWORD}@127.0.0.1:5432/awop_test?schema=public";
    for (const environmentPath of [
      resolve(controlPlane, ".env"),
      resolve(controlPlane, ".env.local"),
    ]) {
      const contents = readFileSync(environmentPath, "utf8")
        .replace(/^DATABASE_URL=.*$/mu, `DATABASE_URL=${databaseUrlReference}`)
        .replace(/^TEST_DATABASE_URL=.*$/mu, `TEST_DATABASE_URL=${testDatabaseUrlReference}`);
      writeFileSync(
        environmentPath,
        `AWOP_POSTGRES_USER=${decodeURIComponent(databaseUrl.username)}\nAWOP_POSTGRES_PASSWORD=${decodeURIComponent(databaseUrl.password)}\n${contents}`,
      );
    }
    writeFileSync(databaseCredentialPath, `${databaseUrlReference}\n`, { mode: 0o600 });

    assert.equal(configureLocalEnvironment(root), "updated");
    assert.equal(
      readFileSync(databaseCredentialPath, "utf8"),
      `${postgresEnvironment.DATABASE_URL}\n`,
    );
    assert.equal(statSync(databaseCredentialPath).mode & 0o077, 0);
    assert.equal(configureLocalEnvironment(root), "validated");
  } finally {
    rmSync(workspaceRoot, { recursive: true, force: true });
  }
});

test("adds the Runner local environment when existing Control Plane settings are complete", () => {
  const { root, workspaceRoot } = createWorkspace();
  const runnerEnvironmentPath = resolve(root, "../awop-runner/.env.runner.local");
  try {
    assert.equal(configureLocalEnvironment(root), "created");
    const filesBeforeRepair = localConfigurationFiles(root);
    const controlPlaneFiles = [...filesBeforeRepair.entries()].filter(
      ([path]) => path !== runnerEnvironmentPath,
    );
    rmSync(runnerEnvironmentPath);

    assert.equal(configureLocalEnvironment(root), "created");
    for (const [path, contents] of controlPlaneFiles) {
      assert.equal(readFileSync(path, "utf8"), contents);
    }
    assert.equal(
      readFileSync(runnerEnvironmentPath, "utf8"),
      "CONTROL_SERVER_URL=http://127.0.0.1:3001\n",
    );
    assert.equal(configureLocalEnvironment(root), "validated");
  } finally {
    rmSync(workspaceRoot, { recursive: true, force: true });
  }
});

test("refuses an invalid Runner local URL before creating Control Plane files", () => {
  const { root, workspaceRoot } = createWorkspace();
  const runnerEnvironmentPath = resolve(root, "../awop-runner/.env.runner.local");
  try {
    writeFileSync(runnerEnvironmentPath, "CONTROL_SERVER_URL=https://example.com\n", { mode: 0o600 });
    assert.throws(
      () => configureLocalEnvironment(root),
      /CONTROL_SERVER_URL must use local Control Plane port 3001/u,
    );
    assert.equal(existsSync(resolve(root, "../awop-control-plane/.env")), false);
    assert.equal(existsSync(resolve(root, ".env.postgres.local")), false);
  } finally {
    rmSync(workspaceRoot, { recursive: true, force: true });
  }
});

test("refuses a partial setup without replacing existing files", () => {
  const { root, workspaceRoot } = createWorkspace();
  const controlPlane = resolve(root, "../awop-control-plane");
  const existingEnvironment = resolve(controlPlane, ".env");
  try {
    const contents = "existing=keep\n";
    writeFileSync(existingEnvironment, contents, { mode: 0o600 });
    assert.throws(
      () => configureLocalEnvironment(root),
      /Existing Control Plane configuration is incomplete/u,
    );
    assert.equal(readFileSync(existingEnvironment, "utf8"), contents);
    assert.equal(existsSync(resolve(root, ".env.postgres.local")), false);
    assert.equal(existsSync(resolve(controlPlane, "opt")), false);
  } finally {
    rmSync(workspaceRoot, { recursive: true, force: true });
  }
});

test("does not create credentials unless the Control Plane ignores opt", () => {
  const { root, workspaceRoot } = createWorkspace();
  const controlPlane = resolve(root, "../awop-control-plane");
  try {
    writeFileSync(resolve(controlPlane, ".gitignore"), ".env*\n");
    assert.throws(
      () => configureLocalEnvironment(root),
      /must ignore \/opt\//u,
    );
    assert.equal(existsSync(resolve(root, ".env.postgres.local")), false);
    assert.equal(existsSync(resolve(controlPlane, "opt")), false);
  } finally {
    rmSync(workspaceRoot, { recursive: true, force: true });
  }
});

test("validates and preserves HTTPS loopback origins without reverting local-config to HTTP", () => {
  const { root, workspaceRoot } = createWorkspace();
  try {
    configureLocalEnvironment(root);
    const controlPlanePath = resolve(root, "../awop-control-plane/.env.local");
    const webPath = resolve(root, "../awop-web/.env.local");
    const original = readFileSync(controlPlanePath, "utf8");
    for (const origin of ["https://127.0.0.1:3000", "https://localhost:3000", "https://[::1]:3000"]) {
      const contents = original.replace(/^APP_BASE_URL=.*$/mu, `APP_BASE_URL=${origin}`);
      writeFileSync(controlPlanePath, contents);
      writeFileSync(webPath, `APP_BASE_URL=${origin}\n`);
      assert.equal(configureLocalEnvironment(root), "validated");
      assert.equal(readFileSync(controlPlanePath, "utf8"), contents);
      assert.equal(readFileSync(webPath, "utf8"), `APP_BASE_URL=${origin}\n`);
    }
    for (const origin of ["https://example.com:3000", "https://127.0.0.1:3001", "https://user@127.0.0.1:3000"]) {
      writeFileSync(controlPlanePath, original.replace(/^APP_BASE_URL=.*$/mu, `APP_BASE_URL=${origin}`));
      writeFileSync(webPath, `APP_BASE_URL=${origin}\n`);
      assert.throws(() => configureLocalEnvironment(root), /APP_BASE_URL must use local HTTP or HTTPS port 3000/u);
    }
  } finally { rmSync(workspaceRoot, { recursive: true, force: true }); }
});

test("rejects database inputs in parsing, eligibility, connection and file-consistency order", () => {
  const { root, workspaceRoot } = createWorkspace();
  const developmentUrl = "postgresql://local:synthetic@127.0.0.1:5432/awop_dev";
  const testUrl = "postgresql://local:synthetic@127.0.0.1:5432/awop_test";
  const databaseError = "awop-control-plane/.env DATABASE_URL must point to local database awop_dev.";
  const connectionError = "DATABASE_URL and TEST_DATABASE_URL must use separate local databases with the same local connection settings.";
  const cases = [
    { development: "invalid", test: "invalid", message: "awop-control-plane/.env DATABASE_URL must contain a valid PostgreSQL URL." },
    { development: "https://local:%ZZ@example.com/wrong", message: "awop-control-plane/.env DATABASE_URL must contain valid URL-encoded connection fields." },
    { development: developmentUrl.replace("postgresql:", "http:"), message: databaseError },
    { development: developmentUrl.replace("127.0.0.1", "example.com"), message: databaseError },
    { development: developmentUrl.replace("awop_dev", "other"), message: databaseError },
    { development: developmentUrl.replace(":synthetic", ""), message: databaseError },
    { development: developmentUrl.replace("synthetic", "DB_PASSWORD"), message: databaseError },
    { test: developmentUrl, message: "awop-control-plane/.env TEST_DATABASE_URL must point to local database awop_test." },
    { test: testUrl.replace("127.0.0.1", "localhost"), message: connectionError },
    { test: testUrl.replace("5432", "5433"), message: connectionError },
    { test: testUrl.replace("local:", "other:"), message: connectionError },
    { test: testUrl.replace("synthetic", "other"), message: connectionError },
    { localDevelopment: developmentUrl.replace("postgresql:", "postgres:"), message: "awop-control-plane/.env and .env.local must use the same local database URLs." },
  ];
  try {
    for (const scenario of cases) {
      const environment = `DATABASE_URL=${scenario.development ?? developmentUrl}\nTEST_DATABASE_URL=${scenario.test ?? testUrl}\n`;
      const localEnvironment = `DATABASE_URL=${scenario.localDevelopment ?? developmentUrl}\nTEST_DATABASE_URL=${testUrl}\n`;
      assert.throws(
        () => validateExistingConfiguration(resolve(root, "../awop-control-plane/opt"), environment, localEnvironment, undefined),
        { message: scenario.message },
      );
    }
    assert.equal(existsSync(resolve(root, "../awop-control-plane/opt")), false);
  } finally { rmSync(workspaceRoot, { recursive: true, force: true }); }
});

test("preserves custom PostgreSQL endpoints and checks environment settings before writes", () => {
  const cases = [
    { host: "localhost", port: "", configuredPort: "5432", password: "synthetic", result: "created" },
    { host: "[::1]", port: ":55432", configuredPort: "55432", password: "synthetic%3Asecret", result: "created" },
    { host: "127.0.0.1", port: ":5432", configuredPort: "05432", password: "synthetic", result: "mismatch" },
    { host: "127.0.0.1", port: ":5432", configuredPort: "0", password: "synthetic", result: "mismatch" },
    { host: "127.0.0.1", port: ":5432", configuredPort: "65536", password: "synthetic", result: "mismatch" },
    { host: "127.0.0.1", port: ":5432", configuredPort: "invalid", password: "synthetic", result: "port" },
    { host: "127.0.0.1", port: ":5432", configuredPort: "5432", password: "other", result: "mismatch" },
  ];
  for (const scenario of cases) {
    const { root, workspaceRoot } = createWorkspace();
    const postgresPath = resolve(root, ".env.postgres.local");
    const connection = `postgres://local:${scenario.password}@${scenario.host}${scenario.port}`;
    const developmentUrl = `${connection}/awop_dev?schema=custom`;
    const testUrl = `${connection}/awop_test?schema=custom`;
    const contents = `AWOP_POSTGRES_USER=local\nAWOP_POSTGRES_PASSWORD=synthetic${scenario.password.includes("%3A") ? ":secret" : ""}\nAWOP_POSTGRES_HOST_PORT=${scenario.configuredPort}\nDATABASE_URL=${developmentUrl}\nTEST_DATABASE_URL=${testUrl}\n`;
    try {
      writeFileSync(postgresPath, contents, { mode: 0o600 });
      if (scenario.result === "created") {
        assert.equal(configureLocalEnvironment(root), "created");
        assert.equal(readFileSync(resolve(root, "../awop-control-plane/opt/database-url"), "utf8"), `${developmentUrl}\n`);
        assert.equal(configureLocalEnvironment(root), "validated");
      } else {
        const message = scenario.result === "port"
          ? ".env.postgres.local AWOP_POSTGRES_HOST_PORT must be a valid port."
          : ".env.postgres.local settings do not match the local PostgreSQL URLs.";
        assert.throws(() => configureLocalEnvironment(root), { message });
        assert.equal(existsSync(resolve(root, "../awop-control-plane/.env")), false);
        assert.equal(existsSync(resolve(root, "../awop-control-plane/opt")), false);
        assert.equal(existsSync(resolve(root, "../awop-web/.env.local")), false);
        assert.equal(existsSync(resolve(root, "../awop-runner/.env.runner.local")), false);
      }
      assert.equal(readFileSync(postgresPath, "utf8"), contents);
    } finally { rmSync(workspaceRoot, { recursive: true, force: true }); }
  }
});

test("replaces either or both copied templates only when no credentials exist", () => {
  for (const copiedPaths of [[".env.local"], [".env", ".env.local"]]) {
    const { root, workspaceRoot } = createWorkspace();
    const controlPlane = resolve(root, "../awop-control-plane");
    try {
      const template = readFileSync(resolve(controlPlane, ".env.example"), "utf8");
      for (const path of copiedPaths) writeFileSync(resolve(controlPlane, path), template, { mode: 0o644 });
      assert.equal(configureLocalEnvironment(root), "created");
      assert.equal(configureLocalEnvironment(root), "validated");
      for (const path of copiedPaths) assert.equal(statSync(resolve(controlPlane, path)).mode & 0o777, 0o600);
    } finally { rmSync(workspaceRoot, { recursive: true, force: true }); }
  }
});

test("preserves credential-only and copied-template partial setups with their error priority", () => {
  for (const copiedPaths of [[], [".env"], [".env.local"], [".env", ".env.local"]]) {
    const { root, workspaceRoot } = createWorkspace();
    const controlPlane = resolve(root, "../awop-control-plane");
    const credentialPath = resolve(controlPlane, "opt/existing");
    try {
      const template = readFileSync(resolve(controlPlane, ".env.example"), "utf8");
      mkdirSync(resolve(controlPlane, "opt"));
      writeFileSync(credentialPath, "synthetic-preserve\n", { mode: 0o600 });
      for (const path of copiedPaths) writeFileSync(resolve(controlPlane, path), template, { mode: 0o644 });
      const message = copiedPaths.length === 2
        ? "awop-control-plane/.env DATABASE_URL must point to local database awop_dev."
        : "Existing Control Plane configuration is incomplete; no local files were changed.";
      assert.throws(() => configureLocalEnvironment(root), { message });
      assert.equal(readFileSync(credentialPath, "utf8"), "synthetic-preserve\n");
      for (const path of copiedPaths) {
        assert.equal(readFileSync(resolve(controlPlane, path), "utf8"), template);
        assert.equal(statSync(resolve(controlPlane, path)).mode & 0o777, 0o644);
      }
      assert.equal(existsSync(resolve(root, ".env.postgres.local")), false);
      assert.equal(existsSync(resolve(root, "../awop-web/.env.local")), false);
      assert.equal(existsSync(resolve(root, "../awop-runner/.env.runner.local")), false);
    } finally { rmSync(workspaceRoot, { recursive: true, force: true }); }
  }
});
