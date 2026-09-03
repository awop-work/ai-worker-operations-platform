import assert from "node:assert/strict";
import {
  chmodSync,
  existsSync,
  mkdtempSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";

import {
  D3_ATTEMPT_TICKET_ID,
  D3_BROKER_SCRIPT,
  D3_BRIDGE_EXECUTABLE_NAME,
  D3_CHILD_EXECUTABLE_NAME,
  D3_HOST_BUNDLE_PATH_ENV,
  D3_HOST_EXECUTABLE_NAME,
  D3_HOST_OPERATION,
  D3_HOST_PROTOCOL_INFO_KEY,
  D3_HOST_PROTOCOL_VERSION,
  D3_HOST_REQUEST_SCHEMA_VERSION,
  D3_REASON_CODES,
  D3_SAFE_STATUSES,
  type D3HostFileSystem,
  type D3HostSafeResult,
  type D3ProcessRunner,
  buildD3BrokerEnvironment,
  buildD3HostEnvironment,
  createD3HostRequest,
  executeD3HostRequest,
  formatD3HostResultForWorker,
  isD3Attempt,
  parseD3HostRequest,
  parseD3HostSafeResult,
  runD3HostSideAttempt,
} from "@/scripts/agents/macos-d3-host-runner.js";
import {
  buildCodexExecInvocation,
  buildWorkerTicketPrompt,
  buildWorkerChildEnvironment,
} from "@/scripts/agents/worker-host.js";

const VALID_TEAM_IDENTIFIER = "TEAM123456";
const VALID_APPLICATION_IDENTIFIER_PREFIX = "PREF123456";
const VALID_BUNDLE_IDENTIFIER = "com.awop.sandboxhost";
const VALID_APPLICATION_IDENTIFIER = `${VALID_APPLICATION_IDENTIFIER_PREFIX}.${VALID_BUNDLE_IDENTIFIER}`;

const VALID_ENTITLEMENTS = `<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0"><dict>
<key>com.apple.security.app-sandbox</key><true/>
<key>com.apple.application-identifier</key><string>${VALID_APPLICATION_IDENTIFIER}</string>
<key>com.apple.developer.team-identifier</key><string>${VALID_TEAM_IDENTIFIER}</string>
<key>com.apple.security.inherit</key><true/>
</dict></plist>`;

const VALID_INFO_PLIST = `<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0"><dict>
<key>CFBundleIdentifier</key><string>${VALID_BUNDLE_IDENTIFIER}</string>
<key>CFBundleExecutable</key><string>${D3_HOST_EXECUTABLE_NAME}</string>
<key>${D3_HOST_PROTOCOL_INFO_KEY}</key><string>${D3_HOST_PROTOCOL_VERSION}</string>
</dict></plist>`;

const VALID_PROFILE = `<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0"><dict>
<key>ApplicationIdentifierPrefix</key><array><string>${VALID_APPLICATION_IDENTIFIER_PREFIX}</string></array>
<key>Entitlements</key><dict>
<key>com.apple.application-identifier</key><string>${VALID_APPLICATION_IDENTIFIER}</string>
<key>com.apple.developer.team-identifier</key><string>${VALID_TEAM_IDENTIFIER}</string>
</dict>
<key>TeamIdentifier</key><array><string>${VALID_TEAM_IDENTIFIER}</string></array>
</dict></plist>`;

const PASS_RESULT: D3HostSafeResult = Object.freeze({
  schemaVersion: D3_HOST_REQUEST_SCHEMA_VERSION,
  status: "PASS",
  reasonCode: "D3_EVIDENCE_CONFIRMED",
  matched: true,
  cleanup: "PASS",
});

type Fixture = Readonly<{
  sandbox: string;
  bundle: string;
  host: string;
  child: string;
  bridge: string;
}>;

function createBundleFixture(
  options: Readonly<{ bridgeName?: string; infoPlist?: string }> = {},
): Fixture {
  const sandbox = mkdtempSync(join(tmpdir(), "awop-d3-host-runner-test-"));
  const bundle = join(sandbox, "AWOPSandboxHost.app");
  const macOs = join(bundle, "Contents", "MacOS");
  mkdirSync(macOs, { recursive: true });

  const host = join(macOs, D3_HOST_EXECUTABLE_NAME);
  const child = join(macOs, D3_CHILD_EXECUTABLE_NAME);
  const bridge = join(macOs, options.bridgeName ?? D3_BRIDGE_EXECUTABLE_NAME);
  for (const executable of [host, child, bridge]) {
    writeFileSync(executable, "fixture", { encoding: "utf8", mode: 0o755 });
    chmodSync(executable, 0o755);
  }
  writeFileSync(
    join(bundle, "Contents", "Info.plist"),
    options.infoPlist ?? VALID_INFO_PLIST,
    "utf8",
  );
  writeFileSync(
    join(bundle, "Contents", "embedded.provisionprofile"),
    "fixture",
    "utf8",
  );
  return Object.freeze({ sandbox, bundle, host, child, bridge });
}

function removeFixture(fixture: Fixture): void {
  rmSync(fixture.sandbox, { force: true, recursive: true });
}

function environment(
  bundle: string,
  runtimeRoot = "/private/tmp/runtime-root",
): NodeJS.ProcessEnv {
  return {
    PATH: "caller-controlled-path",
    HOME: "/Users/tester",
    USER: "tester",
    LOGNAME: "tester",
    TMPDIR: "/private/tmp/tester",
    AWOP_RUNTIME_ROOT: runtimeRoot,
    AWOP_D3_HOST_BUNDLE_PATH: bundle,
    KEYCHAIN_PATH: "must-not-forward",
    SSH_AUTH_SOCK: "must-not-forward",
    CODE_SIGN_IDENTITY: "must-not-forward",
  };
}

function successfulPreflightRunner(
  calls: Array<Readonly<{ command: string; args: readonly string[]; env: NodeJS.ProcessEnv; input?: string }>>,
  hostResult: D3HostSafeResult = PASS_RESULT,
  hostOutput?: string,
  options: Readonly<{
    macosVersion?: string;
    macosVersionResult?: Readonly<{ status: number | null; stdout?: string }>;
    profile?: string;
    hostEntitlements?: string;
    childEntitlements?: string;
    bridgeEntitlements?: string;
  }> = {},
): D3ProcessRunner {
  return (command, args, processOptions) => {
    calls.push({ command, args: [...args], env: { ...processOptions.env }, input: processOptions.input });
    if (command === "/usr/bin/sw_vers") {
      if (options.macosVersionResult !== undefined) return options.macosVersionResult;
      return { status: 0, stdout: `${options.macosVersion ?? "26.6.2"}\n` };
    }
    if (command === "/usr/bin/security") {
      return { status: 0, stdout: options.profile ?? VALID_PROFILE };
    }
    if (args.length === 0) {
      return { status: 0, stdout: hostOutput ?? `${JSON.stringify(hostResult)}\n` };
    }
    if (command === "/usr/bin/plutil") {
      const infoPath = args.at(-1);
      return {
        status: 0,
        stdout: typeof infoPath === "string" ? readFileSync(infoPath, "utf8") : VALID_INFO_PLIST,
      };
    }
    if (command === "/usr/bin/codesign" && args.includes("--entitlements")) {
      const executablePath = args.at(-1);
      if (executablePath?.endsWith(D3_CHILD_EXECUTABLE_NAME)) {
        return { status: 0, stdout: options.childEntitlements ?? VALID_ENTITLEMENTS };
      }
      if (executablePath?.endsWith(D3_BRIDGE_EXECUTABLE_NAME)) {
        return { status: 0, stdout: options.bridgeEntitlements ?? VALID_ENTITLEMENTS };
      }
      return { status: 0, stdout: options.hostEntitlements ?? VALID_ENTITLEMENTS };
    }
    return { status: 0 };
  };
}

function temporaryFileSystem(
  removeDirectory: (path: string) => void = (path) => rmSync(path, { force: true, recursive: true }),
  directory = mkdtempSync(join(tmpdir(), "awop-d3-broker-files-")),
): Readonly<{ fileSystem: D3HostFileSystem; directory: string; writes: Map<string, string> }> {
  const writes = new Map<string, string>();
  const fileSystem: D3HostFileSystem = {
    realpath: realpathSync,
    stat: (path) => statSync(path),
    makeTemporaryDirectory: () => directory,
    writeFile: (path, content) => {
      writes.set(path, content);
      writeFileSync(path, content, { encoding: "utf8", mode: 0o600 });
    },
    readFile: (path) => readFileSync(path, { encoding: "utf8" }),
    removeDirectory,
    setPrivatePermissions: (path) => chmodSync(path, 0o700),
  };
  return Object.freeze({ fileSystem, directory, writes });
}

function makeAttempt(ticketId: string): {
  ticket_id: string;
  ticket_path: string;
  phase: "RUNNING";
  assigned_worker: "worker-1";
  attempt: number;
  outcome: null;
  last_report: null;
  feedback: null;
  environment_profile: "none";
  created_at: string;
  updated_at: string;
} {
  return {
    ticket_id: ticketId,
    ticket_path: ticketId === D3_ATTEMPT_TICKET_ID
      ? "implementation-tasks/05-local-runner/tickets/AWOP-05-03-D3-real-macos-evidence.md"
      : "implementation-tasks/05-local-runner/tickets/AWOP-05-03-D3-R1-macos-host-side-execution.md",
    phase: "RUNNING",
    assigned_worker: "worker-1",
    attempt: 1,
    outcome: null,
    last_report: null,
    feedback: null,
    environment_profile: "none",
    created_at: "2026-09-03T00:00:00.000Z",
    updated_at: "2026-09-03T00:00:00.000Z",
  };
}

test("only the exact D3 attempt selects Host-side routing", () => {
  assert.equal(isD3Attempt(D3_ATTEMPT_TICKET_ID), true);
  assert.equal(isD3Attempt("AWOP-05-03-D3-R1"), false);
  assert.equal(isD3Attempt("AWOP-05-03-D2"), false);
});

test("general Worker execution keeps workspace-write Codex and does not receive D3 configuration", () => {
  const sourceEnvironment = environment("/private/tmp/approved-host.app");
  const childEnvironment = buildWorkerChildEnvironment(
    "none",
    "worker-1",
    "/private/tmp/runtime-root",
    sourceEnvironment,
  );
  assert.equal(D3_HOST_BUNDLE_PATH_ENV in childEnvironment, false);
  assert.equal("KEYCHAIN_PATH" in childEnvironment, false);
  assert.equal("CODE_SIGN_IDENTITY" in childEnvironment, false);

  const invocation = buildCodexExecInvocation(
    makeAttempt("AWOP-05-03-D3-R1"),
    "worker-1",
    resolve(process.cwd()),
    "/private/tmp/runtime-root",
    sourceEnvironment,
    "/private/tmp/schema.json",
    "/private/tmp/result.json",
  );
  assert.deepEqual(
    invocation.args.slice(0, 6),
    ["exec", "--model", "gpt-5.6-luna", "--sandbox", "workspace-write", "--cd"],
  );
  assert.equal(invocation.args.includes("macos-d3-host-runner.js"), false);
});

test("Worker receives only the fixed safe D3 result context", () => {
  const prompt = buildWorkerTicketPrompt(
    makeAttempt(D3_ATTEMPT_TICKET_ID),
    "worker-1",
    "/private/tmp/runtime-root",
    resolve(process.cwd()),
    PASS_RESULT,
  );
  assert.match(prompt, /status=PASS reasonCode=D3_EVIDENCE_CONFIRMED matched=true cleanup=PASS/u);
  assert.doesNotMatch(prompt, /must-not-forward|must-not-return|approved-host\.app|keychainPath|accessGroup/iu);
});

test("Host environment is an explicit allowlist and broker configuration is not forwarded to signed Host", () => {
  const sourceEnvironment = environment("/private/tmp/approved-host.app");
  const hostEnvironment = buildD3HostEnvironment(sourceEnvironment);
  assert.deepEqual(Object.keys(hostEnvironment).sort(), [
    "HOME",
    "LOGNAME",
    "PATH",
    "TMPDIR",
    "USER",
  ]);
  assert.equal(hostEnvironment.PATH, "/usr/bin:/bin:/usr/sbin:/sbin");
  assert.equal(D3_HOST_BUNDLE_PATH_ENV in hostEnvironment, false);
  assert.equal("AWOP_RUNTIME_ROOT" in hostEnvironment, false);
  assert.equal("KEYCHAIN_PATH" in hostEnvironment, false);

  const brokerEnvironment = buildD3BrokerEnvironment(
    sourceEnvironment,
    "/private/tmp/approved-host.app",
  );
  assert.equal(brokerEnvironment[D3_HOST_BUNDLE_PATH_ENV], "/private/tmp/approved-host.app");
  assert.equal("KEYCHAIN_PATH" in brokerEnvironment, false);
  assert.equal("AWOP_RUNTIME_ROOT" in brokerEnvironment, false);
});

test("request and response schemas reject arbitrary operation, path, query, credential, and OS details", () => {
  const request = createD3HostRequest("requestid12345678");
  assert.deepEqual(request, {
    schemaVersion: D3_HOST_REQUEST_SCHEMA_VERSION,
    operation: D3_HOST_OPERATION,
    requestId: "requestid12345678",
  });
  assert.equal(parseD3HostRequest(request)?.operation, D3_HOST_OPERATION);
  assert.equal(parseD3HostRequest({ ...request, operation: "get" }), null);
  assert.equal(parseD3HostRequest({ ...request, keychainPath: "/private/keychain" }), null);
  assert.equal(parseD3HostRequest({ ...request, accessGroup: "arbitrary" }), null);

  assert.equal(parseD3HostSafeResult(PASS_RESULT)?.status, "PASS");
  assert.equal(
    parseD3HostSafeResult({
      ...PASS_RESULT,
      credential: "must-not-return",
    }),
    null,
  );
  assert.equal(
    parseD3HostSafeResult({
      ...PASS_RESULT,
      path: "/private/absolute/path",
    }),
    null,
  );
  assert.equal(
    parseD3HostSafeResult({
      ...PASS_RESULT,
      matched: false,
    }),
    null,
  );
  assert.equal(
    parseD3HostSafeResult({
      ...PASS_RESULT,
      reasonCode: "D3_SIGNATURE_INVALID",
    }),
    null,
  );
  assert.deepEqual(formatD3HostResultForWorker(PASS_RESULT),
    "status=PASS reasonCode=D3_EVIDENCE_CONFIRMED matched=true cleanup=PASS");
});

test("signed Host, Child, Bridge, profile, deep strict signature, and entitlements gate before fixed Host execution", () => {
  assert.equal(D3_BRIDGE_EXECUTABLE_NAME, "AWOPKeychainBridge");
  const fixture = createBundleFixture();
  try {
    const calls: Array<Readonly<{ command: string; args: readonly string[]; env: NodeJS.ProcessEnv; input?: string }>> = [];
    const result = executeD3HostRequest(
      createD3HostRequest("requestid12345678"),
      {
        env: environment(fixture.bundle),
        platform: "darwin",
        arch: "arm64",
        processRunner: successfulPreflightRunner(calls),
      },
    );

    assert.deepEqual(result, PASS_RESULT);
    assert.equal(
      calls.some((call) =>
        call.command === "/usr/bin/codesign" &&
        call.args.includes("--verify") &&
        call.args.includes("--deep") &&
        call.args.includes("--strict") &&
        call.args.some((arg) => arg.endsWith(".app")),
      ),
      true,
    );
    assert.equal(calls.some((call) => call.command === "/usr/bin/security"), true);
    assert.equal(calls.some((call) => call.command === "/usr/bin/plutil"), true);
    assert.equal(calls.some((call) => call.args.length === 0), true);
    const hostCall = calls.find((call) => call.args.length === 0);
    assert.ok(hostCall);
    assert.equal(hostCall.input, `${JSON.stringify(createD3HostRequest("requestid12345678"))}\n`);
    assert.equal(D3_HOST_BUNDLE_PATH_ENV in hostCall.env, false);
    assert.equal("KEYCHAIN_PATH" in hostCall.env, false);
    assert.equal("AWOP_RUNTIME_ROOT" in hostCall.env, false);
  } finally {
    removeFixture(fixture);
  }
});

test("macOS product version is Host-owned and unsupported versions stop before Host launch", () => {
  const fixture = createBundleFixture();
  const calls: Array<Readonly<{ command: string; args: readonly string[]; env: NodeJS.ProcessEnv; input?: string }>> = [];
  try {
    const result = executeD3HostRequest(
      createD3HostRequest("requestid12345678"),
      {
        env: environment(fixture.bundle),
        platform: "darwin",
        arch: "arm64",
        processRunner: successfulPreflightRunner(calls, PASS_RESULT, undefined, { macosVersion: "25.6.0" }),
      },
    );
    assert.deepEqual(result, {
      schemaVersion: D3_HOST_REQUEST_SCHEMA_VERSION,
      status: "NOT_RUN",
      reasonCode: "D3_UNSUPPORTED_PLATFORM",
      matched: false,
      cleanup: "NOT_RUN",
    });
    assert.equal(calls.some((call) => call.command === fixture.host), false);
  } finally {
    removeFixture(fixture);
  }
});

const INVALID_MACOS_VERSION_PROBES: readonly Readonly<{
  label: string;
  result: Readonly<{ status: number | null; stdout?: string }>;
}>[] = [
  { label: "non-zero exit status", result: { status: 1, stdout: "26.6.2\n" } },
  { label: "missing stdout", result: { status: 0 } },
  { label: "empty stdout", result: { status: 0, stdout: "" } },
  { label: "invalid version format", result: { status: 0, stdout: "macOS 26.6.2\n" } },
];

for (const probe of INVALID_MACOS_VERSION_PROBES) {
  test(`sw_vers ${probe.label} stops before the Host executable`, () => {
    const fixture = createBundleFixture();
    const calls: Array<Readonly<{ command: string; args: readonly string[]; env: NodeJS.ProcessEnv; input?: string }>> = [];
    try {
      const result = executeD3HostRequest(
        createD3HostRequest("requestid12345678"),
        {
          env: environment(fixture.bundle),
          platform: "darwin",
          arch: "arm64",
          processRunner: successfulPreflightRunner(calls, PASS_RESULT, undefined, {
            macosVersionResult: probe.result,
          }),
        },
      );
      assert.deepEqual(result, {
        schemaVersion: D3_HOST_REQUEST_SCHEMA_VERSION,
        status: "NOT_RUN",
        reasonCode: "D3_UNSUPPORTED_PLATFORM",
        matched: false,
        cleanup: "NOT_RUN",
      });
      assert.equal(calls.some((call) => call.command === fixture.host), false);
      assert.equal(calls.some((call) => call.args.length === 0), false);
    } finally {
      removeFixture(fixture);
    }
  });
}

test("decoded profile identity must match Info.plist and every signed Host, Child, and Bridge identity", () => {
  const fixture = createBundleFixture();
  const request = createD3HostRequest("requestid12345678");
  try {
    const profileMismatch = executeD3HostRequest(request, {
      env: environment(fixture.bundle),
      platform: "darwin",
      arch: "arm64",
      processRunner: successfulPreflightRunner([], PASS_RESULT, undefined, {
        profile: VALID_PROFILE.replace(
          VALID_APPLICATION_IDENTIFIER,
          `${VALID_APPLICATION_IDENTIFIER_PREFIX}.com.awop.other`,
        ),
      }),
    });
    assert.equal(profileMismatch.status, "NOT_RUN");
    assert.equal(profileMismatch.reasonCode, "D3_PROVISIONING_PROFILE_INVALID");

    const infoMismatchFixture = createBundleFixture({
      infoPlist: VALID_INFO_PLIST.replace(
        `<key>CFBundleIdentifier</key><string>${VALID_BUNDLE_IDENTIFIER}</string>`,
        "<key>CFBundleIdentifier</key><string>com.awop.other</string>",
      ),
    });
    try {
      const infoMismatch = executeD3HostRequest(request, {
        env: environment(infoMismatchFixture.bundle),
        platform: "darwin",
        arch: "arm64",
        processRunner: successfulPreflightRunner([]),
      });
      assert.equal(infoMismatch.status, "NOT_RUN");
      assert.equal(infoMismatch.reasonCode, "D3_PROVISIONING_PROFILE_INVALID");
    } finally {
      removeFixture(infoMismatchFixture);
    }

    const hostMismatch = executeD3HostRequest(request, {
      env: environment(fixture.bundle),
      platform: "darwin",
      arch: "arm64",
      processRunner: successfulPreflightRunner([], PASS_RESULT, undefined, {
        hostEntitlements: VALID_ENTITLEMENTS.replace(
          VALID_APPLICATION_IDENTIFIER,
          `${VALID_APPLICATION_IDENTIFIER_PREFIX}.com.awop.host`,
        ),
      }),
    });
    assert.equal(hostMismatch.status, "NOT_RUN");
    assert.equal(hostMismatch.reasonCode, "D3_ENTITLEMENTS_INVALID");

    const childMismatch = executeD3HostRequest(request, {
      env: environment(fixture.bundle),
      platform: "darwin",
      arch: "arm64",
      processRunner: successfulPreflightRunner([], PASS_RESULT, undefined, {
        childEntitlements: VALID_ENTITLEMENTS.replace(
          VALID_APPLICATION_IDENTIFIER,
          `${VALID_APPLICATION_IDENTIFIER_PREFIX}.com.awop.child`,
        ),
      }),
    });
    assert.equal(childMismatch.status, "NOT_RUN");
    assert.equal(childMismatch.reasonCode, "D3_ENTITLEMENTS_INVALID");

    const bridgeMismatch = executeD3HostRequest(request, {
      env: environment(fixture.bundle),
      platform: "darwin",
      arch: "arm64",
      processRunner: successfulPreflightRunner([], PASS_RESULT, undefined, {
        bridgeEntitlements: VALID_ENTITLEMENTS.replace(
          VALID_APPLICATION_IDENTIFIER,
          `${VALID_APPLICATION_IDENTIFIER_PREFIX}.com.awop.bridge`,
        ),
      }),
    });
    assert.equal(bridgeMismatch.status, "NOT_RUN");
    assert.equal(bridgeMismatch.reasonCode, "D3_ENTITLEMENTS_INVALID");
  } finally {
    removeFixture(fixture);
  }
});

test("Provisioning Profile TeamIdentifier must match its entitlement team identity", () => {
  const fixture = createBundleFixture();
  const calls: Array<Readonly<{ command: string; args: readonly string[]; env: NodeJS.ProcessEnv; input?: string }>> = [];
  try {
    const result = executeD3HostRequest(
      createD3HostRequest("requestid12345678"),
      {
        env: environment(fixture.bundle),
        platform: "darwin",
        arch: "arm64",
        processRunner: successfulPreflightRunner(calls, PASS_RESULT, undefined, {
          profile: VALID_PROFILE.replace(
            `<key>TeamIdentifier</key><array><string>${VALID_TEAM_IDENTIFIER}</string></array>`,
            "<key>TeamIdentifier</key><array><string>OTHER12345</string></array>",
          ),
        }),
      },
    );
    assert.deepEqual(result, {
      schemaVersion: D3_HOST_REQUEST_SCHEMA_VERSION,
      status: "NOT_RUN",
      reasonCode: "D3_PROVISIONING_PROFILE_INVALID",
      matched: false,
      cleanup: "NOT_RUN",
    });
    assert.equal(calls.some((call) => call.command === fixture.host), false);
    assert.equal(calls.some((call) => call.args.length === 0), false);
  } finally {
    removeFixture(fixture);
  }
});

test("Provisioning Profile ApplicationIdentifierPrefix must match its entitlement application identity", () => {
  const fixture = createBundleFixture();
  const calls: Array<Readonly<{ command: string; args: readonly string[]; env: NodeJS.ProcessEnv; input?: string }>> = [];
  try {
    const result = executeD3HostRequest(
      createD3HostRequest("requestid12345678"),
      {
        env: environment(fixture.bundle),
        platform: "darwin",
        arch: "arm64",
        processRunner: successfulPreflightRunner(calls, PASS_RESULT, undefined, {
          profile: VALID_PROFILE.replace(
            `<key>ApplicationIdentifierPrefix</key><array><string>${VALID_APPLICATION_IDENTIFIER_PREFIX}</string></array>`,
            "<key>ApplicationIdentifierPrefix</key><array><string>OTHER12345</string></array>",
          ),
        }),
      },
    );
    assert.deepEqual(result, {
      schemaVersion: D3_HOST_REQUEST_SCHEMA_VERSION,
      status: "NOT_RUN",
      reasonCode: "D3_PROVISIONING_PROFILE_INVALID",
      matched: false,
      cleanup: "NOT_RUN",
    });
    assert.equal(calls.some((call) => call.command === fixture.host), false);
    assert.equal(calls.some((call) => call.args.length === 0), false);
  } finally {
    removeFixture(fixture);
  }
});

test("Provisioning Profile rejects the legacy unqualified application identity key", () => {
  const fixture = createBundleFixture();
  const calls: Array<Readonly<{ command: string; args: readonly string[]; env: NodeJS.ProcessEnv; input?: string }>> = [];
  try {
    const result = executeD3HostRequest(
      createD3HostRequest("requestid12345678"),
      {
        env: environment(fixture.bundle),
        platform: "darwin",
        arch: "arm64",
        processRunner: successfulPreflightRunner(calls, PASS_RESULT, undefined, {
          profile: VALID_PROFILE.replace(
            "<key>com.apple.application-identifier</key>",
            "<key>application-identifier</key>",
          ),
        }),
      },
    );
    assert.deepEqual(result, {
      schemaVersion: D3_HOST_REQUEST_SCHEMA_VERSION,
      status: "NOT_RUN",
      reasonCode: "D3_PROVISIONING_PROFILE_INVALID",
      matched: false,
      cleanup: "NOT_RUN",
    });
    assert.equal(calls.some((call) => call.command === fixture.host), false);
    assert.equal(calls.some((call) => call.args.length === 0), false);
  } finally {
    removeFixture(fixture);
  }
});

test("signed Host team identity must match the Provisioning Profile team identity", () => {
  const fixture = createBundleFixture();
  const calls: Array<Readonly<{ command: string; args: readonly string[]; env: NodeJS.ProcessEnv; input?: string }>> = [];
  try {
    const result = executeD3HostRequest(
      createD3HostRequest("requestid12345678"),
      {
        env: environment(fixture.bundle),
        platform: "darwin",
        arch: "arm64",
        processRunner: successfulPreflightRunner(calls, PASS_RESULT, undefined, {
          hostEntitlements: VALID_ENTITLEMENTS.replace(
            `<key>com.apple.developer.team-identifier</key><string>${VALID_TEAM_IDENTIFIER}</string>`,
            "<key>com.apple.developer.team-identifier</key><string>HOST123456</string>",
          ),
        }),
      },
    );
    assert.deepEqual(result, {
      schemaVersion: D3_HOST_REQUEST_SCHEMA_VERSION,
      status: "NOT_RUN",
      reasonCode: "D3_ENTITLEMENTS_INVALID",
      matched: false,
      cleanup: "NOT_RUN",
    });
    assert.equal(calls.some((call) => call.command === fixture.host), false);
    assert.equal(calls.some((call) => call.args.length === 0), false);
  } finally {
    removeFixture(fixture);
  }
});

const INVALID_PROFILE_IDENTITY_SHAPES: readonly Readonly<{
  label: string;
  profile: string;
}>[] = [
  {
    label: "a scalar TeamIdentifier",
    profile: VALID_PROFILE.replace(
      `<key>TeamIdentifier</key><array><string>${VALID_TEAM_IDENTIFIER}</string></array>`,
      `<key>TeamIdentifier</key><string>${VALID_TEAM_IDENTIFIER}</string>`,
    ),
  },
  {
    label: "a scalar ApplicationIdentifierPrefix",
    profile: VALID_PROFILE.replace(
      `<key>ApplicationIdentifierPrefix</key><array><string>${VALID_APPLICATION_IDENTIFIER_PREFIX}</string></array>`,
      `<key>ApplicationIdentifierPrefix</key><string>${VALID_APPLICATION_IDENTIFIER_PREFIX}</string>`,
    ),
  },
  {
    label: "a non-Apple identity component",
    profile: VALID_PROFILE.replace(
      `<key>TeamIdentifier</key><array><string>${VALID_TEAM_IDENTIFIER}</string></array>`,
      "<key>TeamIdentifier</key><array><string>arbitrary</string></array>",
    ),
  },
];

for (const profileCase of INVALID_PROFILE_IDENTITY_SHAPES) {
  test(`Provisioning Profile rejects ${profileCase.label}`, () => {
    const fixture = createBundleFixture();
    const calls: Array<Readonly<{ command: string; args: readonly string[]; env: NodeJS.ProcessEnv; input?: string }>> = [];
    try {
      const result = executeD3HostRequest(
        createD3HostRequest("requestid12345678"),
        {
          env: environment(fixture.bundle),
          platform: "darwin",
          arch: "arm64",
          processRunner: successfulPreflightRunner(calls, PASS_RESULT, undefined, {
            profile: profileCase.profile,
          }),
        },
      );
      assert.deepEqual(result, {
        schemaVersion: D3_HOST_REQUEST_SCHEMA_VERSION,
        status: "NOT_RUN",
        reasonCode: "D3_PROVISIONING_PROFILE_INVALID",
        matched: false,
        cleanup: "NOT_RUN",
      });
      assert.equal(calls.some((call) => call.command === fixture.host), false);
      assert.equal(calls.some((call) => call.args.length === 0), false);
    } finally {
      removeFixture(fixture);
    }
  });
}

test("the legacy bridge product name is rejected even when the rest of the Bundle is present", () => {
  const fixture = createBundleFixture({ bridgeName: "keychain-bridge" });
  try {
    const result = executeD3HostRequest(
      createD3HostRequest("requestid12345678"),
      {
        env: environment(fixture.bundle),
        platform: "darwin",
        arch: "arm64",
        processRunner: successfulPreflightRunner([]),
      },
    );
    assert.equal(result.status, "NOT_RUN");
    assert.equal(result.reasonCode, "D3_HOST_LAYOUT_INVALID");
  } finally {
    removeFixture(fixture);
  }
});

test("a GUI-only or otherwise non-protocol Host response is never accepted as D3 success", () => {
  const fixture = createBundleFixture();
  try {
    const noResponse = executeD3HostRequest(
      createD3HostRequest("requestid12345678"),
      {
        env: environment(fixture.bundle),
        platform: "darwin",
        arch: "arm64",
        processRunner: successfulPreflightRunner([], PASS_RESULT, ""),
      },
    );
    assert.deepEqual(noResponse, {
      schemaVersion: D3_HOST_REQUEST_SCHEMA_VERSION,
      status: "RELEASE_BLOCKER",
      reasonCode: "D3_HOST_RESPONSE_INVALID",
      matched: false,
      cleanup: "NOT_RUN",
    });

    const guiOutput = executeD3HostRequest(
      createD3HostRequest("requestid12345678"),
      {
        env: environment(fixture.bundle),
        platform: "darwin",
        arch: "arm64",
        processRunner: successfulPreflightRunner([], PASS_RESULT, "GUI Host started Child\n"),
      },
    );
    assert.deepEqual(guiOutput, {
      schemaVersion: D3_HOST_REQUEST_SCHEMA_VERSION,
      status: "RELEASE_BLOCKER",
      reasonCode: "D3_HOST_RESPONSE_INVALID",
      matched: false,
      cleanup: "NOT_RUN",
    });
  } finally {
    removeFixture(fixture);
  }
});

test("a signed Bundle without the fixed Host protocol declaration is stopped before Host launch", () => {
  const fixture = createBundleFixture({
    infoPlist: `<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0"><dict>
<key>CFBundleExecutable</key><string>${D3_HOST_EXECUTABLE_NAME}</string>
</dict></plist>`,
  });
  const calls: Array<Readonly<{ command: string; args: readonly string[]; env: NodeJS.ProcessEnv }>> = [];
  try {
    const result = executeD3HostRequest(
      createD3HostRequest("requestid12345678"),
      {
        env: environment(fixture.bundle),
        platform: "darwin",
        arch: "arm64",
        processRunner: successfulPreflightRunner(calls),
      },
    );
    assert.deepEqual(result, {
      schemaVersion: D3_HOST_REQUEST_SCHEMA_VERSION,
      status: "NOT_RUN",
      reasonCode: "D3_HOST_PROTOCOL_UNAVAILABLE",
      matched: false,
      cleanup: "NOT_RUN",
    });
    assert.equal(calls.some((call) => call.args.length === 0), false);
  } finally {
    removeFixture(fixture);
  }
});

test("missing, unsupported, incomplete, signature-invalid, and entitlement-invalid contexts fail closed without starting Host", () => {
  const calls: string[] = [];
  const recordingRunner: D3ProcessRunner = (command) => {
    calls.push(command);
    return { status: 0, stdout: VALID_ENTITLEMENTS };
  };
  const request = createD3HostRequest("requestid12345678");

  const missing = executeD3HostRequest(request, {
    env: {},
    platform: "darwin",
    arch: "arm64",
    processRunner: recordingRunner,
  });
  assert.equal(missing.status, "NOT_RUN");
  assert.equal(missing.reasonCode, "D3_HOST_BUNDLE_NOT_CONFIGURED");

  const unsupported = executeD3HostRequest(request, {
    env: { [D3_HOST_BUNDLE_PATH_ENV]: "/private/tmp/does-not-matter.app" },
    platform: "linux",
    arch: "x64",
    processRunner: recordingRunner,
  });
  assert.equal(unsupported.reasonCode, "D3_UNSUPPORTED_PLATFORM");

  const fixture = createBundleFixture();
  try {
    rmSync(fixture.bridge, { force: true });
    const incomplete = executeD3HostRequest(request, {
      env: environment(fixture.bundle),
      platform: "darwin",
      arch: "arm64",
      processRunner: recordingRunner,
    });
    assert.equal(incomplete.reasonCode, "D3_HOST_LAYOUT_INVALID");
    assert.equal(calls.includes(fixture.host), false);
  } finally {
    removeFixture(fixture);
  }
});

test("signature, provisioning, and entitlement failures stop before the signed Host", () => {
  const fixture = createBundleFixture();
  const request = createD3HostRequest("requestid12345678");
  try {
    const signatureFailure = executeD3HostRequest(request, {
      env: environment(fixture.bundle),
      platform: "darwin",
      arch: "arm64",
      processRunner: (command, args) => {
        if (command === "/usr/bin/codesign" && args.includes("--verify")) return { status: 1 };
        if (command === "/usr/bin/sw_vers") return { status: 0, stdout: "26.6.2\n" };
        if (command === "/usr/bin/security") return { status: 0, stdout: VALID_PROFILE };
        return { status: 0, stdout: VALID_ENTITLEMENTS };
      },
    });
    assert.deepEqual(signatureFailure, {
      schemaVersion: D3_HOST_REQUEST_SCHEMA_VERSION,
      status: "NOT_RUN",
      reasonCode: "D3_SIGNATURE_INVALID",
      matched: false,
      cleanup: "NOT_RUN",
    });

    const profileFailure = executeD3HostRequest(request, {
      env: environment(fixture.bundle),
      platform: "darwin",
      arch: "arm64",
      processRunner: (command, args) => {
        if (command === "/usr/bin/security") return { status: 1 };
        if (command === "/usr/bin/sw_vers") return { status: 0, stdout: "26.6.2\n" };
        if (command === "/usr/bin/codesign" && args.includes("--entitlements")) {
          return { status: 0, stdout: VALID_ENTITLEMENTS };
        }
        return { status: 0 };
      },
    });
    assert.equal(profileFailure.reasonCode, "D3_PROVISIONING_PROFILE_INVALID");
    assert.equal(profileFailure.status, "NOT_RUN");

    const entitlementFailure = executeD3HostRequest(request, {
      env: environment(fixture.bundle),
      platform: "darwin",
      arch: "arm64",
      processRunner: (command, args) => {
        if (command === "/usr/bin/sw_vers") return { status: 0, stdout: "26.6.2\n" };
        if (command === "/usr/bin/security") return { status: 0, stdout: VALID_PROFILE };
        if (command === "/usr/bin/codesign" && args.includes("--entitlements")) {
          return { status: 0, stdout: "not-a-plist" };
        }
        if (command === "/usr/bin/plutil") return { status: 0, stdout: VALID_INFO_PLIST };
        return { status: 0 };
      },
    });
    assert.equal(entitlementFailure.reasonCode, "D3_ENTITLEMENTS_INVALID");
    assert.equal(entitlementFailure.status, "NOT_RUN");
  } finally {
    removeFixture(fixture);
  }
});

test("Host timeout and invalid response are safe results, and invalid response data is never persisted", () => {
  const fixture = createBundleFixture();
  try {
    const timeoutFiles = temporaryFileSystem();
    try {
      const timeout = runD3HostSideAttempt({
        env: environment(fixture.bundle, fixture.sandbox),
        fileSystem: timeoutFiles.fileSystem,
        requestIdFactory: () => "requestid12345678",
        processRunner: () => ({ status: null, error: { code: "ETIMEDOUT" } }),
      });
      assert.deepEqual(timeout, {
        schemaVersion: D3_HOST_REQUEST_SCHEMA_VERSION,
        status: "RELEASE_BLOCKER",
        reasonCode: "D3_HOST_TIMEOUT",
        matched: false,
        cleanup: "NOT_RUN",
      });
      assert.equal(timeoutFiles.writes.get(join(timeoutFiles.directory, "response.json"))?.includes("ETIMEDOUT"), false);
    } finally {
      rmSync(timeoutFiles.directory, { force: true, recursive: true });
    }

    const invalidResponseFiles = temporaryFileSystem();
    try {
      const invalid = runD3HostSideAttempt({
        env: environment(fixture.bundle, fixture.sandbox),
        fileSystem: invalidResponseFiles.fileSystem,
        requestIdFactory: () => "requestid12345678",
        processRunner: () => ({
          status: 0,
          stdout: JSON.stringify({ ...PASS_RESULT, credential: "must-not-persist" }),
        }),
      });
      assert.equal(invalid.status, "RELEASE_BLOCKER");
      assert.equal(invalid.reasonCode, "D3_HOST_RESPONSE_INVALID");
      assert.equal(JSON.stringify(invalid).includes("must-not-persist"), false);
      const persisted = invalidResponseFiles.writes.get(join(invalidResponseFiles.directory, "response.json"));
      assert.ok(persisted);
      assert.equal(persisted.includes("must-not-persist"), false);
    } finally {
      rmSync(invalidResponseFiles.directory, { force: true, recursive: true });
    }
  } finally {
    removeFixture(fixture);
  }
});

test("temporary request/response area is outside Runtime Root and cleanup failure overrides PASS", () => {
  const fixture = createBundleFixture();
  try {
    const runtimeRoot = fixture.sandbox;
    const files = temporaryFileSystem();
    const brokerCalls: Array<Readonly<{ command: string; args: readonly string[]; env: NodeJS.ProcessEnv; input?: string }>> = [];
    const result = runD3HostSideAttempt({
      env: {
        ...environment(fixture.bundle, runtimeRoot),
        AWOP_RUNTIME_ROOT: runtimeRoot,
      },
      fileSystem: files.fileSystem,
      requestIdFactory: () => "requestid12345678",
      processRunner: (command, args, options) => {
        brokerCalls.push({ command, args: [...args], env: { ...options.env }, input: options.input });
        return { status: 0, stdout: `${JSON.stringify(PASS_RESULT)}\n` };
      },
    });
    assert.deepEqual(result, PASS_RESULT);
    assert.equal(files.writes.has(join(files.directory, "request.json")), true);
    assert.equal(files.writes.has(join(files.directory, "response.json")), true);
    assert.equal(files.directory.startsWith(runtimeRoot), false);
    const brokerCall = brokerCalls[0];
    assert.ok(brokerCall);
    assert.equal(brokerCall.command, process.execPath);
    assert.deepEqual(brokerCall.args, [D3_BROKER_SCRIPT]);
    assert.equal(brokerCall.env[D3_HOST_BUNDLE_PATH_ENV], fixture.bundle);
    assert.equal("AWOP_RUNTIME_ROOT" in brokerCall.env, false);
    assert.equal(parseD3HostRequest(JSON.parse(brokerCall.input ?? "{}"))?.operation, D3_HOST_OPERATION);
    assert.equal(files.writes.get(join(files.directory, "request.json"))?.includes("keychainPath"), false);
    rmSync(files.directory, { force: true, recursive: true });

    const cleanupFailureFiles = temporaryFileSystem(() => {
      throw new Error("cleanup failure");
    });
    try {
      const cleanupFailure = runD3HostSideAttempt({
        env: environment(fixture.bundle, fixture.sandbox),
        fileSystem: cleanupFailureFiles.fileSystem,
        requestIdFactory: () => "requestid12345678",
        processRunner: () => ({ status: 0, stdout: JSON.stringify(PASS_RESULT) }),
      });
      assert.deepEqual(cleanupFailure, {
        schemaVersion: D3_HOST_REQUEST_SCHEMA_VERSION,
        status: "RELEASE_BLOCKER",
        reasonCode: "D3_CLEANUP_FAILED",
        matched: false,
        cleanup: "RELEASE_BLOCKER",
      });
    } finally {
      rmSync(cleanupFailureFiles.directory, { force: true, recursive: true });
    }
  } finally {
    removeFixture(fixture);
  }
});

test("temporary request/response area inside or unresolved Runtime Root is rejected before Broker launch and cleaned", () => {
  const fixture = createBundleFixture();
  const runtimeRoot = mkdtempSync(join(tmpdir(), "awop-d3-runtime-root-"));
  const insideDirectory = join(runtimeRoot, "temporary");
  mkdirSync(insideDirectory, { recursive: true });
  try {
    const insideFiles = temporaryFileSystem(
      (path) => rmSync(path, { force: true, recursive: true }),
      insideDirectory,
    );
    let cleanupAttempts = 0;
    let brokerStarts = 0;
    const insideFileSystem: D3HostFileSystem = {
      ...insideFiles.fileSystem,
      removeDirectory: (path) => {
        cleanupAttempts += 1;
        insideFiles.fileSystem.removeDirectory(path);
      },
    };
    const insideResult = runD3HostSideAttempt({
      env: environment(fixture.bundle, runtimeRoot),
      fileSystem: insideFileSystem,
      processRunner: () => {
        brokerStarts += 1;
        return { status: 0, stdout: JSON.stringify(PASS_RESULT) };
      },
    });
    assert.equal(insideResult.status, "RELEASE_BLOCKER");
    assert.equal(insideResult.reasonCode, "D3_TEMPORARY_AREA_UNAVAILABLE");
    assert.equal(brokerStarts, 0);
    assert.equal(cleanupAttempts, 1);
    assert.equal(existsSync(insideDirectory), false);

    const unresolvedFiles = temporaryFileSystem();
    try {
      brokerStarts = 0;
      let unresolvedCleanupAttempts = 0;
      const unresolvedFileSystem: D3HostFileSystem = {
        ...unresolvedFiles.fileSystem,
        removeDirectory: (path) => {
          unresolvedCleanupAttempts += 1;
          unresolvedFiles.fileSystem.removeDirectory(path);
        },
      };
      const unresolvedResult = runD3HostSideAttempt({
        env: environment(fixture.bundle, join(runtimeRoot, "missing")),
        fileSystem: unresolvedFileSystem,
        processRunner: () => {
          brokerStarts += 1;
          return { status: 0, stdout: JSON.stringify(PASS_RESULT) };
        },
      });
      assert.equal(unresolvedResult.status, "RELEASE_BLOCKER");
      assert.equal(unresolvedResult.reasonCode, "D3_TEMPORARY_AREA_UNAVAILABLE");
      assert.equal(brokerStarts, 0);
      assert.equal(unresolvedCleanupAttempts, 1);
      assert.equal(unresolvedFiles.writes.has(join(unresolvedFiles.directory, "request.json")), false);
    } finally {
      rmSync(unresolvedFiles.directory, { force: true, recursive: true });
    }
  } finally {
    removeFixture(fixture);
    rmSync(runtimeRoot, { force: true, recursive: true });
  }
});

test("exported protocol constants remain finite and safe", () => {
  assert.deepEqual(D3_SAFE_STATUSES, ["PASS", "NOT_RUN", "RELEASE_BLOCKER"]);
  assert.equal(D3_HOST_PROTOCOL_INFO_KEY, "AWOPD3HostProtocolVersion");
  assert.equal(D3_HOST_PROTOCOL_VERSION, "1");
  assert.equal(D3_BRIDGE_EXECUTABLE_NAME, "AWOPKeychainBridge");
  assert.equal(D3_REASON_CODES.includes("D3_CLEANUP_FAILED"), true);
  assert.equal(D3_REASON_CODES.includes("D3_HOST_PROTOCOL_UNAVAILABLE"), true);
  assert.equal(D3_REASON_CODES.includes("D3_HOST_TIMEOUT"), true);
  assert.equal(Object.isFrozen(D3_SAFE_STATUSES), true);
});
