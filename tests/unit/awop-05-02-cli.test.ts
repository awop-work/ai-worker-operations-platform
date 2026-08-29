import assert from "node:assert/strict";
import test from "node:test";

import {
  RUNNER_CLI_FAILURE_EXIT_CODE,
  RUNNER_CLI_USAGE_EXIT_CODE,
  RunnerCliError,
  parseRunnerCliArgs,
  runRunnerCli,
  type RunnerCliIo,
  type RunnerCliOperations,
} from "../../src/local-runner/cli.js";

function createIo(): RunnerCliIo & { stdoutLines: string[]; stderrLines: string[] } {
  const stdoutLines: string[] = [];
  const stderrLines: string[] = [];
  return {
    stdoutLines,
    stderrLines,
    stdout: (message) => stdoutLines.push(message),
    stderr: (message) => stderrLines.push(message),
  };
}

function operations(
  overrides: Partial<RunnerCliOperations> = {},
): RunnerCliOperations {
  return {
    register: async () => ({
      status: "registered",
      runnerId: "runner-1",
      ownerUserId: "owner-1",
      controlServerOrigin: "https://control.example.test",
    }),
    status: async () => ({
      status: "unregistered",
    }),
    unregister: async () => ({
      status: "unregistered",
    }),
    ...overrides,
  };
}

test("register accepts only the Server URL and Pairing Code flags", () => {
  const command = parseRunnerCliArgs([
    "register",
    "--server-url",
    "https://control.example.test/",
    "--pairing-code",
    "PAIRING-CODE-1",
  ]);

  assert.equal(command.kind, "register");
  if (command.kind === "register") {
    assert.deepEqual(command.request, {
      serverUrl: "https://control.example.test",
      pairingCode: "PAIRING-CODE-1",
    });
  }
});

test("register rejects unknown or sensitive-looking arguments without echoing them", () => {
  const secret = "do-not-print-this";
  assert.throws(
    () =>
      parseRunnerCliArgs([
        "register",
        "--server-url",
        "https://control.example.test",
        "--pairing-code",
        "PAIRING-CODE-1",
        "--owner",
        secret,
      ]),
    (error: unknown) =>
      error instanceof RunnerCliError &&
      error.message.includes("Runner CLI input is invalid") &&
      !error.message.includes(secret),
  );
});

test("register rejects URL credentials, paths, queries, fragments, and invalid codes", () => {
  for (const argv of [
    ["register", "--server-url", "https://user:password@control.example.test", "--pairing-code", "CODE"],
    ["register", "--server-url", "https://control.example.test/path", "--pairing-code", "CODE"],
    ["register", "--server-url", "https://control.example.test?token=secret", "--pairing-code", "CODE"],
    ["register", "--server-url", "https://control.example.test", "--pairing-code", "bad code"],
  ]) {
    assert.throws(() => parseRunnerCliArgs(argv));
  }
});

test("status and unregister have no client-selected identity arguments", () => {
  assert.deepEqual(parseRunnerCliArgs(["status"]), { kind: "status" });
  assert.deepEqual(parseRunnerCliArgs(["unregister"]), { kind: "unregister" });
  for (const argv of [
    ["status", "--runner-id", "runner-1"],
    ["unregister", "--owner", "owner-1"],
    ["unknown"],
  ]) {
    assert.throws(() => parseRunnerCliArgs(argv));
  }
});

test("successful register prints only the server binding result and invokes once", async () => {
  const io = createIo();
  let calls = 0;
  const exitCode = await runRunnerCli(
    [
      "register",
      "--server-url",
      "https://control.example.test",
      "--pairing-code",
      "PAIRING-CODE-1",
    ],
    operations({
      register: async (request) => {
        calls += 1;
        assert.deepEqual(request, {
          serverUrl: "https://control.example.test",
          pairingCode: "PAIRING-CODE-1",
        });
        return {
          status: "registered",
          runnerId: "runner-1",
          ownerUserId: "owner-1",
          controlServerOrigin: "https://control.example.test",
        };
      },
    }),
    io,
  );

  assert.equal(exitCode, 0);
  assert.equal(calls, 1);
  assert.deepEqual(io.stdoutLines, [
    '{"status":"registered","runnerId":"runner-1","ownerUserId":"owner-1","controlServerOrigin":"https://control.example.test"}\n',
  ]);
  assert.deepEqual(io.stderrLines, []);
});

test("pairing rejection fails once without retrying or exposing Pairing data", async () => {
  const io = createIo();
  let calls = 0;
  const secret = "PAIRING-CODE-1";
  const exitCode = await runRunnerCli(
    ["register", "--server-url", "https://control.example.test", "--pairing-code", secret],
    operations({
      register: async () => {
        calls += 1;
        throw new RunnerCliError("RUNNER_CLI_PAIRING_REJECTED");
      },
    }),
    io,
  );

  assert.equal(exitCode, RUNNER_CLI_FAILURE_EXIT_CODE);
  assert.equal(calls, 1);
  assert.equal(io.stdoutLines.length, 0);
  assert.deepEqual(io.stderrLines, ["Pairing Code was rejected.\n"]);
  assert.equal(io.stderrLines.join("").includes(secret), false);
});

test("a missing binding cannot become a successful registration", async () => {
  const io = createIo();
  const exitCode = await runRunnerCli(
    ["register", "--server-url", "https://control.example.test", "--pairing-code", "CODE"],
    operations({
      register: async () => ({
        status: "accepted",
        ownerUserId: "owner-1",
        canonicalOrigin: "https://control.example.test",
      }),
    }),
    io,
  );

  assert.equal(exitCode, RUNNER_CLI_FAILURE_EXIT_CODE);
  assert.equal(io.stdoutLines.length, 0);
  assert.deepEqual(io.stderrLines, ["Runner registration binding is invalid.\n"]);
});

test("status and unregister return safe logical contracts", async () => {
  const statusIo = createIo();
  assert.equal(
    await runRunnerCli(["status"], operations({
      status: async () => ({
        status: "registered",
        runnerId: "runner-1",
        ownerUserId: "owner-1",
        controlServerOrigin: "https://control.example.test",
      }),
    }), statusIo),
    0,
  );
  assert.match(statusIo.stdoutLines[0] ?? "", /"status":"registered"/);

  const unregisterIo = createIo();
  assert.equal(
    await runRunnerCli(["unregister"], operations(), unregisterIo),
    0,
  );
  assert.deepEqual(unregisterIo.stdoutLines, ["{\"status\":\"unregistered\"}\n"]);
});

test("invalid CLI input uses usage exit code and never calls an operation", async () => {
  const io = createIo();
  let called = false;
  const exitCode = await runRunnerCli(
    ["register", "--server-url", "https://control.example.test"],
    operations({
      register: async () => {
        called = true;
        return {};
      },
    }),
    io,
  );

  assert.equal(exitCode, RUNNER_CLI_USAGE_EXIT_CODE);
  assert.equal(called, false);
  assert.equal(io.stdoutLines.length, 0);
  assert.deepEqual(io.stderrLines, ["Runner CLI input is invalid.\n"]);
});
