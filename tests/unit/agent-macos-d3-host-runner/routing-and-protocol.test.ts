// Scenario family extracted from the original suite.
import {
  assert,
  resolve,
  test,
  D3_ATTEMPT_TICKET_ID,
  D3_HOST_BUNDLE_PATH_ENV,
  D3_HOST_OPERATION,
  D3_HOST_REQUEST_SCHEMA_VERSION,
  buildD3BrokerEnvironment,
  buildD3HostEnvironment,
  createD3HostRequest,
  formatD3HostResultForWorker,
  isD3Attempt,
  parseD3HostRequest,
  parseD3HostSafeResult,
  buildCodexExecInvocation,
  buildWorkerTicketPrompt,
  buildWorkerChildEnvironment,
  PASS_RESULT,
  environment,
  makeAttempt,
} from "./fixtures.js";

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
