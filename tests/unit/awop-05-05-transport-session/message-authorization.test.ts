// Scenario family extracted from the original suite.
import {
  assert,
  test,
  RunnerTransportError,
  deferred,
  scope,
  envelope,
  createSession,
  message,
  transportError,
} from "./fixtures.js";

test("authorizes a Versioned Command before accepting it and sends a Result only after both gates", async () => {
  const fixture = createSession();
  const connected = await fixture.session.connect();
  const command = await message(connected.sessionId, "command");
  const result = await message(connected.sessionId, "result");

  const acceptedCommand = await fixture.session.acceptCommand(command);
  const acceptedResult = await fixture.session.sendResult(result);

  assert.equal(acceptedCommand.outcome, "ACCEPTED");
  assert.equal(acceptedCommand.direction, "INBOUND");
  assert.equal(acceptedResult.direction, "OUTBOUND");
  assert.deepEqual(fixture.credential.authorizeCalls, ["TASK", "RESULT"]);
  assert.equal(fixture.projectScope.calls.length, 2);
  assert.equal(fixture.connector.channels[0]?.sent.length, 1);
  assert.equal(fixture.connector.channels[0]?.sent[0]?.kind, "result");
});

test("waits for async credential authorization before channel send", async () => {
  const fixture = createSession();
  const connected = await fixture.session.connect();
  const gate = deferred<void>();
  fixture.credential.authorizeGate = gate.promise;

  const resultPromise = fixture.session.sendResult(
    await message(connected.sessionId, "result"),
  );
  await Promise.resolve();
  assert.equal(fixture.connector.channels[0]?.sent.length, 0);

  gate.resolve(undefined);
  await resultPromise;
  assert.equal(fixture.connector.channels[0]?.sent.length, 1);
});

test("credential revocation closes the Session and blocks further domain messages", async () => {
  const fixture = createSession();
  const connected = await fixture.session.connect();
  fixture.credential.available = false;

  await assert.rejects(
    async () =>
      fixture.session.sendResult(
        await message(connected.sessionId, "result"),
      ),
    transportError("CREDENTIAL_UNAVAILABLE"),
  );
  assert.equal(fixture.session.connected, false);
  assert.equal(fixture.connector.channels[0]?.closed, true);
  assert.equal(fixture.connector.channels[0]?.sent.length, 0);

  await assert.rejects(
    async () =>
      fixture.session.acceptCommand(
        await message(connected.sessionId, "command"),
      ),
    transportError("SESSION_NOT_CONNECTED"),
  );
});

test("Project permission loss rejects the message without allowing a channel send", async () => {
  const fixture = createSession();
  const connected = await fixture.session.connect();
  fixture.projectScope.allowed = false;

  await assert.rejects(
    async () =>
      fixture.session.sendEvent(
        await message(connected.sessionId, "event"),
      ),
    transportError("PROJECT_SCOPE_DENIED"),
  );
  assert.equal(fixture.session.connected, true);
  assert.equal(fixture.connector.channels[0]?.sent.length, 0);
});

test("rejects stale generation, unsupported message version, missing scope, and cross-Project mismatch", async () => {
  let generation = 0;
  const fixture = createSession({
    getRestoreGeneration: () => generation,
    restoreGeneration: undefined,
  });
  const connected = await fixture.session.connect();

  generation = 1;
  await assert.rejects(
    async () =>
      fixture.session.acceptCommand(
        await message(connected.sessionId, "command"),
      ),
    transportError("RESTORE_GENERATION_MISMATCH"),
  );
  assert.equal(fixture.session.connected, false);

  const second = createSession();
  const secondConnected = await second.session.connect();
  await assert.rejects(
    async () =>
      second.session.acceptCommand(
        await message(secondConnected.sessionId, "command", {
          envelope: { schemaVersion: 2 },
        }),
      ),
    transportError("UNSUPPORTED_SCHEMA_VERSION"),
  );
  await assert.rejects(
    async () =>
      second.session.acceptCommand({
        sessionId: secondConnected.sessionId,
        kind: "command",
        envelope: await envelope("command"),
      }),
    transportError("INVALID_MESSAGE"),
  );
  await assert.rejects(
    async () =>
      second.session.acceptCommand(
        await message(secondConnected.sessionId, "command", {
          scope: scope({ projectId: "project-other" }),
        }),
      ),
    transportError("PROJECT_SCOPE_DENIED"),
  );
});

test("channel send failure invalidates the Session without exposing adapter errors", async () => {
  const fixture = createSession();
  const connected = await fixture.session.connect();
  fixture.connector.channels[0]!.failSend = true;

  await assert.rejects(
    async () =>
      fixture.session.sendResult(
        await message(connected.sessionId, "result"),
      ),
    (error: unknown) => {
      assert.ok(error instanceof RunnerTransportError);
      assert.equal(error.code, "TRANSPORT_SEND_FAILED");
      assert.doesNotMatch(error.message, /synthetic channel failure/u);
      return true;
    },
  );
  assert.equal(fixture.session.connected, false);
});

test("does not accept a heartbeat with a Project scope or a malformed Session ID", async () => {
  const fixture = createSession();
  const connected = await fixture.session.connect();

  await assert.rejects(
    async () =>
      fixture.session.acceptMessage({
        sessionId: connected.sessionId,
        kind: "heartbeat",
        envelope: await envelope("heartbeat"),
        scope: scope(),
      }),
    transportError("INVALID_MESSAGE"),
  );
  await assert.rejects(
    () => fixture.session.acceptMessage({ sessionId: "/tmp/session" }),
    transportError("INVALID_SESSION_ID"),
  );
});
