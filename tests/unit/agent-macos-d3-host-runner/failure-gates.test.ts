// Scenario family extracted from the original suite.
import {
  assert,
  rmSync,
  join,
  test,
  D3_HOST_BUNDLE_PATH_ENV,
  D3_HOST_EXECUTABLE_NAME,
  D3_HOST_REQUEST_SCHEMA_VERSION,
  createD3HostRequest,
  executeD3HostRequest,
  runD3HostSideAttempt,
  VALID_ENTITLEMENTS,
  VALID_INFO_PLIST,
  VALID_PROFILE,
  PASS_RESULT,
  createBundleFixture,
  removeFixture,
  environment,
  successfulPreflightRunner,
  temporaryFileSystem,
  type D3ProcessRunner,
} from "./fixtures.js";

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
