// Scenario family extracted from the original suite.
import {
  assert,
  existsSync,
  mkdtempSync,
  mkdirSync,
  rmSync,
  tmpdir,
  join,
  test,
  D3_BROKER_SCRIPT,
  D3_BRIDGE_EXECUTABLE_NAME,
  D3_HOST_BUNDLE_PATH_ENV,
  D3_HOST_OPERATION,
  D3_HOST_PROTOCOL_INFO_KEY,
  D3_HOST_PROTOCOL_VERSION,
  D3_HOST_REQUEST_SCHEMA_VERSION,
  D3_REASON_CODES,
  D3_SAFE_STATUSES,
  parseD3HostRequest,
  runD3HostSideAttempt,
  PASS_RESULT,
  createBundleFixture,
  removeFixture,
  environment,
  temporaryFileSystem,
  type D3HostFileSystem,
} from "./fixtures.js";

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
