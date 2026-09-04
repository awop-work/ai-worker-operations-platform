// Scenario family extracted from the original suite.
import {
  assert,
  test,
  RunnerTransportSession,
  RUNNER_ID,
  deferred,
  createSession,
  transportError,
} from "./fixtures.js";

test("connects over HTTPS and negotiates the shared schema version", async () => {
  const { session, connector, credential } = createSession();

  const result = await session.connect();

  assert.equal(result.outcome, "CONNECTED");
  assert.equal(result.protocol, "https");
  assert.equal(result.schemaVersion, 1);
  assert.equal(result.runnerId, RUNNER_ID);
  assert.equal(result.restoreGeneration, 0);
  assert.equal(result.sessionId, "session-transport-1");
  assert.equal(session.session?.sessionId, result.sessionId);
  assert.equal(credential.inspectCalls, 1);
  assert.deepEqual(connector.requests[0], {
    protocol: "https",
    controlServerOrigin: "https://control.example.test",
    runnerId: RUNNER_ID,
    sessionId: "session-transport-1",
    restoreGeneration: 0,
    supportedSchemaVersions: [1],
  });
});

test("supports WSS through the same injected transport boundary", async () => {
  const { session, connector } = createSession({
    protocol: "wss",
    createSessionId: () => "session-wss-1",
  });

  const result = await session.connect();

  assert.equal(result.protocol, "wss");
  assert.equal(connector.requests[0]?.protocol, "wss");
});

test("does not promote a Session before asynchronous credential inspection completes", async () => {
  const fixture = createSession();
  const gate = deferred<void>();
  fixture.credential.inspectGate = gate.promise;

  const connectPromise = fixture.session.connect();
  await new Promise<void>((resolve) => setImmediate(resolve));

  assert.equal(fixture.credential.inspectCalls, 1);
  assert.equal(fixture.connector.requests.length, 0);
  assert.equal(fixture.session.connected, false);

  gate.resolve(undefined);
  const connected = await connectPromise;
  assert.equal(connected.sessionId, "session-transport-1");
  assert.equal(fixture.session.connected, true);
});

test("does not issue a Session when credential inspection is unavailable", async () => {
  const fixture = createSession();
  fixture.credential.available = false;

  await assert.rejects(
    () => fixture.session.connect(),
    transportError("CREDENTIAL_UNAVAILABLE"),
  );
  assert.equal(fixture.connector.requests.length, 0);
  assert.equal(fixture.session.connected, false);
});

test("reconnection promotes a new Session and invalidates old Command and Result frames", async () => {
  const fixture = createSession();
  const first = await fixture.session.connect();
  const second = await fixture.session.connect();

  assert.notEqual(first.sessionId, second.sessionId);
  assert.equal(first.sessionId, "session-transport-1");
  assert.equal(second.sessionId, "session-transport-2");
  assert.equal(fixture.connector.channels[0]?.closed, true);
  assert.equal(fixture.connector.requests[1]?.previousSessionId, first.sessionId);

  await assert.rejects(
    () => fixture.session.acceptCommand({ sessionId: first.sessionId }),
    transportError("STALE_SESSION"),
  );
  await assert.rejects(
    () => fixture.session.acceptResult({ sessionId: first.sessionId }),
    transportError("STALE_SESSION"),
  );
  assert.equal(fixture.session.session?.sessionId, second.sessionId);
  assert.equal(fixture.credential.inspectCalls, 2);
});

test("rejects an unsupported negotiated schema and closes the candidate channel", async () => {
  const { session, connector } = createSession();
  connector.negotiatedSchemaVersion = 2;

  await assert.rejects(
    () => session.connect(),
    transportError("UNSUPPORTED_SCHEMA_VERSION"),
  );
  assert.equal(session.connected, false);
  assert.equal(connector.channels[0]?.closed, true);
});

test("closes a candidate channel when the handshake response is malformed", async () => {
  const { session, connector } = createSession();
  connector.malformedResponse = true;

  await assert.rejects(
    () => session.connect(),
    transportError("TRANSPORT_CONNECT_FAILED"),
  );
  assert.equal(connector.channels[0]?.closed, true);
  assert.equal(session.connected, false);
});

test("rejects malformed protocol and insecure origins before opening a channel", () => {
  const dependencies = createSession();

  assert.throws(
    () =>
      new RunnerTransportSession({
        controlServerOrigin: "https://control.example.test",
        protocol: "tcp",
        restoreGeneration: 0,
        credentialLifecycle: dependencies.credential,
        projectScopeAuthorization: dependencies.projectScope,
        connector: dependencies.connector,
      }),
    transportError("UNSUPPORTED_PROTOCOL"),
  );
  assert.throws(
    () =>
      new RunnerTransportSession({
        controlServerOrigin: "http://control.example.test",
        protocol: "https",
        restoreGeneration: 0,
        credentialLifecycle: dependencies.credential,
        projectScopeAuthorization: dependencies.projectScope,
        connector: dependencies.connector,
      }),
    transportError("INVALID_CONTROL_SERVER_ORIGIN"),
  );
});
