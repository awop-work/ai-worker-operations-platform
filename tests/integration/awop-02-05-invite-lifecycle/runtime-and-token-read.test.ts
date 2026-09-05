// Scenario family extracted from the original suite.
import {
  assert,
  test,
  PrismaClient,
  integrationOptIn,
  allowedOrigin,
  futureAbsoluteExpiry,
  keyResolver,
  databaseConfigurationValid,
  runtime,
  loadRuntime,
  cloneDate,
  now,
  tokenRouteContext,
  type AuthServerInviteRouteDependencies,
} from "./fixtures.js";

test(
  "dedicated integration requires the loopback awop_test database",
  { skip: !integrationOptIn },
  () => {
    assert.equal(databaseConfigurationValid, true);
  },
);

test("process-owned runtime forwards Invite bridge to exported Token Read", async () => {
  const currentRuntime = runtime ?? loadRuntime();
  const inviteView = Object.freeze({
    inviteId: "composition-invite",
    recipientEmail: "recipient@example.test",
    roleKey: "MEMBER" as const,
    status: "PENDING" as const,
    expiresAt: cloneDate(futureAbsoluteExpiry),
  });
  const denied = Object.freeze({ outcome: "DENIED" as const });
  let readCalls = 0;
  const invite: AuthServerInviteRouteDependencies = Object.freeze({
    admin: Object.freeze({
      authenticate: async () => null,
      authorize: async () => denied,
      issue: async () => denied,
      reissue: async () => denied,
      read: async () => null,
      revoke: async () => denied,
      allowedOrigin,
    }),
    token: Object.freeze({
      authenticate: async () => null,
      hashToken: () => "composition-token-hash",
      readByTokenHash: async (input: Readonly<{ tokenHash: string }>) => {
        readCalls += 1;
        assert.deepEqual(input, { tokenHash: "composition-token-hash" });
        return inviteView;
      },
      now,
      resolveTarget: async () => null,
      accept: async () => denied,
      decline: async () => denied,
      allowedOrigin,
    }),
  });
  const ownerClient = {
    $disconnect: async () => undefined,
  } as PrismaClient;
  const owner = currentRuntime.serverRuntimeOwner.createAuthServerRuntimeOwner({
    createPrismaClient: () => ownerClient,
    hmacEnvironment: "test",
    keyResolver,
    appBaseUrl: allowedOrigin,
    secure: false,
    now,
    invite,
  });

  currentRuntime.instrumentation.configureAuthServerRuntimeOwner(owner);

  try {
    const route = await owner.start();
    assert.equal(route.invite, invite);

    const response = await currentRuntime.token.GET(
      new Request("http://localhost/api/invites/composition-token"),
      tokenRouteContext("composition-token"),
    );
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
      status: "PENDING",
      expiresAt: futureAbsoluteExpiry.toISOString(),
    });
    assert.equal(readCalls, 1);
  } finally {
    await owner.stop();
  }
});
