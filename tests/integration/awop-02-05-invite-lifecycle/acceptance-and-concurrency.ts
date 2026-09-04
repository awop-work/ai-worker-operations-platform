// Scenario family extracted from the original suite.
import {
  assert,
  test,
  databaseIntegrationAvailable,
  loadedRuntime,
  database,
  cloneDate,
  safeJson,
  hashInviteToken,
  FailingInviteAuditPort,
  createProjectFixture,
  createHarness,
  projectRouteContext,
  tokenRouteContext,
  issueRequest,
  acceptRequest,
  bodyOf,
  issueInvite,
  issueConfirmationCode,
} from "./fixtures.js";

test(
  "Accept consumes the Code, creates one Membership, and returns a minimal result",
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
      "accept@example.test",
      "MEMBER",
    );
    const code = await issueConfirmationCode(fixture, issued.inviteId);

    const response = await harness.accept.POST(
      acceptRequest(issued.token, fixture.inviteeSession.material, code),
      tokenRouteContext(issued.token),
    );
    assert.equal(response.status, 200);
    assert.deepEqual(await bodyOf(response), { status: "ACCEPTED" });
    const row = await database().invite.findUnique({
      where: { inviteId: issued.inviteId },
    });
    assert.equal(row?.status, "ACCEPTED");
    const membership = await database().membership.findUnique({
      where: {
        projectId_userId: {
          projectId: fixture.projectId,
          userId: fixture.inviteeUserId,
        },
      },
    });
    assert.equal(membership?.roleKey, "MEMBER");
    assert.equal(membership?.status, "ACTIVE");
    assert.equal(
      await database().membership.count({
        where: { projectId: fixture.projectId, userId: fixture.inviteeUserId },
      }),
      1,
    );
    const codeRow = await database().confirmationCode.findFirst({
      where: { projectId: fixture.projectId, inviteId: issued.inviteId },
      orderBy: { generation: "desc" },
    });
    assert.equal(codeRow?.status, "CONSUMED");
    const responseText = safeJson({ status: "ACCEPTED" });
    assert.equal(responseText.includes(fixture.projectId), false);
    assert.equal(responseText.includes(issued.token), false);
    assert.equal(responseText.includes(code), false);

    const replay = await harness.accept.POST(
      acceptRequest(issued.token, fixture.inviteeSession.material, code),
      tokenRouteContext(issued.token),
    );
    assert.equal(replay.status, 404);
    assert.deepEqual(
      harness.inviteAudits.inputs.map((input) => input.eventKind),
      ["INVITE_ISSUED", "INVITE_ACCEPTED"],
    );
  },
);

test(
  "Accept denies when the issuing Admin is no longer an Admin before verification",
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
      "issuer-demoted@example.test",
      "MEMBER",
    );
    const code = await issueConfirmationCode(fixture, issued.inviteId);
    await database().membership.update({
      where: {
        projectId_userId: {
          projectId: fixture.projectId,
          userId: fixture.adminUserId,
        },
      },
      data: { roleKey: "MEMBER" },
    });

    const response = await harness.accept.POST(
      acceptRequest(issued.token, fixture.inviteeSession.material, code),
      tokenRouteContext(issued.token),
    );
    assert.equal(response.status, 404);
    const invite = await database().invite.findUnique({
      where: { inviteId: issued.inviteId },
    });
    assert.equal(invite?.status, "PENDING");
    const confirmation = await database().confirmationCode.findFirst({
      where: { projectId: fixture.projectId, inviteId: issued.inviteId },
    });
    assert.equal(confirmation?.status, "PENDING");
    assert.equal(
      await database().membership.count({
        where: { projectId: fixture.projectId, userId: fixture.inviteeUserId },
      }),
      0,
    );
    assert.equal(
      harness.inviteAudits.inputs.some(
        (input) => input.eventKind === "INVITE_ACCEPTED",
      ),
      false,
    );
  },
);

test(
  "Invite acceptance Audit failure rolls back Invite, Code, and Membership",
  { skip: !databaseIntegrationAvailable },
  async () => {
    const fixture = await createProjectFixture();
    const materialToSession = new Map([
      [fixture.adminSession.material, fixture.adminSession.applicationSessionId],
      [fixture.inviteeSession.material, fixture.inviteeSession.applicationSessionId],
    ]);
    const issueHarness = createHarness({ materialToSession });
    const issued = await issueInvite(
      issueHarness,
      fixture,
      "rollback@example.test",
      "MEMBER",
    );
    const code = await issueConfirmationCode(fixture, issued.inviteId);
    const rollbackHarness = createHarness({
      materialToSession,
      acceptanceAuditAppendPort: new FailingInviteAuditPort(),
    });

    const response = await rollbackHarness.accept.POST(
      acceptRequest(issued.token, fixture.inviteeSession.material, code),
      tokenRouteContext(issued.token),
    );
    assert.equal(response.status, 503);
    const errorBody = await bodyOf(response);
    assert.deepEqual(errorBody, { error: "INVITE_UNAVAILABLE" });
    const errorText = safeJson(errorBody);
    assert.equal(errorText.includes(fixture.projectId), false);
    assert.equal(errorText.includes(issued.token), false);
    assert.equal(errorText.includes(code), false);
    const invite = await database().invite.findUnique({
      where: { inviteId: issued.inviteId },
    });
    assert.equal(invite?.status, "PENDING");
    const confirmation = await database().confirmationCode.findFirst({
      where: { projectId: fixture.projectId, inviteId: issued.inviteId },
    });
    assert.equal(confirmation?.status, "PENDING");
    assert.equal(
      await database().membership.count({
        where: { projectId: fixture.projectId, userId: fixture.inviteeUserId },
      }),
      0,
    );
  },
);

test(
  "concurrent Accept requests create exactly one Membership",
  { skip: !databaseIntegrationAvailable },
  async () => {
    const fixture = await createProjectFixture();
    const materialToSession = new Map([
      [fixture.adminSession.material, fixture.adminSession.applicationSessionId],
      [fixture.inviteeSession.material, fixture.inviteeSession.applicationSessionId],
    ]);
    const firstHarness = createHarness({ materialToSession });
    const secondHarness = createHarness({ materialToSession });
    const issued = await issueInvite(
      firstHarness,
      fixture,
      "concurrent@example.test",
      "MEMBER",
    );
    const code = await issueConfirmationCode(fixture, issued.inviteId);

    const responses = await Promise.all([
      firstHarness.accept.POST(
        acceptRequest(issued.token, fixture.inviteeSession.material, code),
        tokenRouteContext(issued.token),
      ),
      secondHarness.accept.POST(
        acceptRequest(issued.token, fixture.inviteeSession.material, code),
        tokenRouteContext(issued.token),
      ),
    ]);
    const statuses = responses.map(({ status }) => status);
    assert.equal(statuses.filter((status) => status === 200).length, 1);
    assert.equal(
      statuses.filter((status) => status === 404 || status === 409).length,
      1,
    );
    assert.equal(
      await database().membership.count({
        where: { projectId: fixture.projectId, userId: fixture.inviteeUserId },
      }),
      1,
    );
    assert.equal(
      (
        await database().invite.findUnique({
          where: { inviteId: issued.inviteId },
        })
      )?.status,
      "ACCEPTED",
    );
    assert.equal(
      (
        await database().confirmationCode.findFirst({
          where: { projectId: fixture.projectId, inviteId: issued.inviteId },
        })
      )?.status,
      "CONSUMED",
    );
  },
);

test(
  "expiry equality and cross-Project selectors fail closed",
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
      "boundary@example.test",
      "MEMBER",
    );
    const row = await database().invite.findUnique({
      where: { inviteId: issued.inviteId },
      select: { expiresAt: true },
    });
    assert.ok(row);
    const expiryRoute = loadedRuntime().token.createInviteTokenReadRoute({
      hashToken: hashInviteToken,
      readByTokenHash: (input) => harness.inviteLifecycle.readByTokenHash(input),
      now: () => cloneDate(row.expiresAt),
    });
    const expired = await expiryRoute.GET(
      new Request(`http://localhost/api/invites/${encodeURIComponent(issued.token)}`),
      tokenRouteContext(issued.token),
    );
    assert.equal(expired.status, 404);

    const foreignFixture = await createProjectFixture();
    const foreignResponse = await harness.collection.POST(
      issueRequest(foreignFixture.projectId, fixture.adminSession.material, {
        recipientEmail: "foreign@example.test",
        roleKey: "MEMBER",
      }),
      projectRouteContext(foreignFixture.projectId),
    );
    assert.equal(foreignResponse.status, 403);
    const foreignText = safeJson(await bodyOf(foreignResponse));
    assert.equal(foreignText.includes(foreignFixture.projectId), false);
    assert.equal(foreignText.includes(foreignFixture.projectName), false);

    const unknownToken = "unknown-token";
    const unknown = await harness.token.GET(
      new Request(`http://localhost/api/invites/${unknownToken}`),
      tokenRouteContext(unknownToken),
    );
    assert.equal(unknown.status, 404);
  },
);
