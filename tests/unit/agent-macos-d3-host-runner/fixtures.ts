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















const INVALID_MACOS_VERSION_PROBES: readonly Readonly<{
  label: string;
  result: Readonly<{ status: number | null; stdout?: string }>;
}>[] = [
  { label: "non-zero exit status", result: { status: 1, stdout: "26.6.2\n" } },
  { label: "missing stdout", result: { status: 0 } },
  { label: "empty stdout", result: { status: 0, stdout: "" } },
  { label: "invalid version format", result: { status: 0, stdout: "macOS 26.6.2\n" } },
];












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


export { assert, chmodSync, existsSync, mkdtempSync, mkdirSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync, tmpdir, join, resolve, test, D3_ATTEMPT_TICKET_ID, D3_BROKER_SCRIPT, D3_BRIDGE_EXECUTABLE_NAME, D3_CHILD_EXECUTABLE_NAME, D3_HOST_BUNDLE_PATH_ENV, D3_HOST_EXECUTABLE_NAME, D3_HOST_OPERATION, D3_HOST_PROTOCOL_INFO_KEY, D3_HOST_PROTOCOL_VERSION, D3_HOST_REQUEST_SCHEMA_VERSION, D3_REASON_CODES, D3_SAFE_STATUSES, buildD3BrokerEnvironment, buildD3HostEnvironment, createD3HostRequest, executeD3HostRequest, formatD3HostResultForWorker, isD3Attempt, parseD3HostRequest, parseD3HostSafeResult, runD3HostSideAttempt, buildCodexExecInvocation, buildWorkerTicketPrompt, buildWorkerChildEnvironment, VALID_TEAM_IDENTIFIER, VALID_APPLICATION_IDENTIFIER_PREFIX, VALID_BUNDLE_IDENTIFIER, VALID_APPLICATION_IDENTIFIER, VALID_ENTITLEMENTS, VALID_INFO_PLIST, VALID_PROFILE, PASS_RESULT, createBundleFixture, removeFixture, environment, successfulPreflightRunner, temporaryFileSystem, makeAttempt, INVALID_MACOS_VERSION_PROBES, INVALID_PROFILE_IDENTITY_SHAPES };
export type { D3HostFileSystem, D3HostSafeResult, D3ProcessRunner, Fixture };
