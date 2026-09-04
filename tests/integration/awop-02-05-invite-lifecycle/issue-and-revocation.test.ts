// Scenario family extracted from the original suite.
import {
  assert,
  test,
  databaseIntegrationAvailable,
  database,
  safeJson,
  hashInviteToken,
  createProjectFixture,
  sessionHeaders,
  createHarness,
  itemRouteContext,
  tokenRouteContext,
  revokeRequest,
  declineRequest,
  bodyOf,
  issueInvite,
} from "./fixtures.js";

test(
  "the dedicated migration keeps Invite token material opaque",
  { skip: !databaseIntegrationAvailable },
  async () => {
    const migrations = await database().$queryRaw<
      Array<{ migration_name: string }>
    >`
      SELECT migration_name
      FROM "_prisma_migrations"
      WHERE migration_name IN (
        '00000000000007_awop_02_05_invite_persistence',
        '00000000000011_awop_02_06_confirmation_code'
      )
        AND finished_at IS NOT NULL
        AND rolled_back_at IS NULL
    `;
    assert.deepEqual(
      migrations.map(({ migration_name: migrationName }) => migrationName).sort(),
      [
        "00000000000007_awop_02_05_invite_persistence",
        "00000000000011_awop_02_06_confirmation_code",
      ],
    );
    const columns = await database().$queryRaw<
      Array<{ column_name: string }>
    >`
      SELECT column_name
      FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'invites'
      ORDER BY ordinal_position
    `;
    const names = columns.map(({ column_name: columnName }) => columnName);
    assert.equal(names.includes("token"), false);
    assert.equal(names.includes("token_hash"), true);
    assert.equal(names.includes("expires_at"), true);
  },
);

test(
  "Admin issue accepts an unregistered recipient and Token Read stays minimal",
  { skip: !databaseIntegrationAvailable },
  async () => {
    const fixture = await createProjectFixture();
    const recipientEmail = "unregistered@example.test";
    const harness = createHarness({
      materialToSession: new Map([
        [fixture.adminSession.material, fixture.adminSession.applicationSessionId],
      ]),
    });
    const issued = await issueInvite(
      harness,
      fixture,
      recipientEmail,
      "MEMBER",
    );

    const responseJson = safeJson(issued.body);
    assert.equal(responseJson.includes(fixture.projectId), false);
    assert.equal(responseJson.includes(fixture.projectName), false);
    assert.equal(responseJson.includes(issued.token), false);
    const mail = harness.mails.at(-1);
    assert.ok(mail);
    const mailJson = safeJson(mail);
    assert.equal(mailJson.includes(fixture.projectId), false);
    assert.equal(mailJson.includes(fixture.projectName), false);
    assert.equal(mailJson.includes("MEMBER"), false);
    assert.equal(typeof mail.token, "string");

    const stored = await database().invite.findUnique({
      where: { inviteId: issued.inviteId },
    });
    assert.ok(stored);
    assert.equal(stored.tokenHash, hashInviteToken(mail.token));
    assert.equal(stored.tokenHash.includes(mail.token), false);

    const readResponse = await harness.token.GET(
      new Request(`http://localhost/api/invites/${encodeURIComponent(issued.token)}`),
      tokenRouteContext(issued.token),
    );
    assert.equal(readResponse.status, 200);
    const readBody = await bodyOf(readResponse);
    assert.deepEqual(Object.keys(readBody).sort(), ["expiresAt", "status"]);
    assert.equal(readBody.status, "PENDING");
    const readJson = safeJson(readBody);
    assert.equal(readJson.includes(fixture.projectId), false);
    assert.equal(readJson.includes(fixture.projectName), false);
    assert.equal(readJson.includes(recipientEmail), false);
    assert.equal(readJson.includes("MEMBER"), false);
    assert.equal(readJson.includes(issued.token), false);
  },
);

test(
  "reissue revokes the old Token and item DELETE revokes only the current Invite",
  { skip: !databaseIntegrationAvailable },
  async () => {
    const fixture = await createProjectFixture();
    const harness = createHarness({
      materialToSession: new Map([
        [fixture.adminSession.material, fixture.adminSession.applicationSessionId],
      ]),
    });
    const first = await issueInvite(
      harness,
      fixture,
      "reissue@example.test",
      "MEMBER",
    );
    const replacement = await issueInvite(
      harness,
      fixture,
      "REISSUE@example.test",
      "VIEWER",
      true,
    );

    const oldRow = await database().invite.findUnique({
      where: { inviteId: first.inviteId },
    });
    const replacementRow = await database().invite.findUnique({
      where: { inviteId: replacement.inviteId },
    });
    assert.equal(oldRow?.status, "REVOKED");
    assert.equal(replacementRow?.status, "PENDING");
    assert.equal(replacementRow?.version, 0);

    const oldRead = await harness.token.GET(
      new Request(`http://localhost/api/invites/${encodeURIComponent(first.token)}`),
      tokenRouteContext(first.token),
    );
    assert.equal(oldRead.status, 404);
    const itemRead = await harness.item.GET(
      new Request("http://localhost/api/projects/item", {
        headers: sessionHeaders(fixture.adminSession.material),
      }),
      itemRouteContext(fixture.projectId, replacement.inviteId),
    );
    assert.equal(itemRead.status, 200);
    assert.deepEqual(await bodyOf(itemRead), {
      inviteId: replacement.inviteId,
      recipientEmail: "reissue@example.test",
      roleKey: "VIEWER",
      status: "PENDING",
      expiresAt: replacement.body.expiresAt,
      version: 0,
    });

    const revoked = await harness.item.DELETE(
      revokeRequest(
        fixture.projectId,
        replacement.inviteId,
        fixture.adminSession.material,
        0,
      ),
      itemRouteContext(fixture.projectId, replacement.inviteId),
    );
    assert.equal(revoked.status, 200);
    assert.equal((await bodyOf(revoked)).status, "REVOKED");
    const replacementRead = await harness.token.GET(
      new Request(
        `http://localhost/api/invites/${encodeURIComponent(replacement.token)}`,
      ),
      tokenRouteContext(replacement.token),
    );
    assert.equal(replacementRead.status, 404);
    assert.deepEqual(
      harness.inviteAudits.inputs.map((input) => input.eventKind),
      ["INVITE_ISSUED", "INVITE_REISSUED", "INVITE_REVOKED"],
    );
  },
);

test(
  "Decline transitions a matching Invite once and does not expose Project data",
  { skip: !databaseIntegrationAvailable },
  async () => {
    const fixture = await createProjectFixture();
    const materialToSession = new Map([
      [fixture.adminSession.material, fixture.adminSession.applicationSessionId],
      [fixture.inviteeSession.material, fixture.inviteeSession.applicationSessionId],
    ]);
    const harness = createHarness({ materialToSession });
    const issued = await issueInvite(
      harness,
      fixture,
      "decline@example.test",
      "MEMBER",
    );

    const response = await harness.decline.POST(
      declineRequest(issued.token, fixture.inviteeSession.material),
      tokenRouteContext(issued.token),
    );
    assert.equal(response.status, 200);
    const responseBody = await bodyOf(response);
    assert.deepEqual(responseBody, { status: "DECLINED" });
    const responseText = safeJson(responseBody);
    assert.equal(responseText.includes(fixture.projectId), false);
    const row = await database().invite.findUnique({
      where: { inviteId: issued.inviteId },
    });
    assert.equal(row?.status, "DECLINED");

    const replay = await harness.decline.POST(
      declineRequest(issued.token, fixture.inviteeSession.material),
      tokenRouteContext(issued.token),
    );
    assert.equal(replay.status, 404);
    assert.equal(
      harness.inviteAudits.inputs.filter(
        (input) => input.eventKind === "INVITE_DECLINED",
      ).length,
      1,
    );
  },
);
