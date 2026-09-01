import assert from "node:assert/strict";
import test from "node:test";
import type { PrismaClient } from "@prisma/client";

import type {
  InviteAuditAppendPort,
} from "@/src/control-server/audit/audit-event-contract.js";
import {
  createProjectContext,
  projectScopeWhere,
} from "@/src/control-server/persistence/project-context.js";
import type { InviteRecord } from "@/src/control-server/invite/invite-contract.js";
import {
  InviteLifecycle,
  INVITE_LIFECYCLE_MAIL_FAILED_CODE,
  INVITE_MAIL_DELIVERY_CONFIRMATION_CODE,
  INVITE_MAIL_DELIVERY_FAILED,
  INVITE_MAIL_DELIVERY_SENT,
  type InviteConfirmationCodeMailPayload,
  type InviteMailAdapter,
  type InviteMailDeliveryAttempt,
} from "@/src/control-server/invite/invite-lifecycle.js";
import type { InviteRepositoryPort } from "@/src/control-server/persistence/invite-repository.js";

type MailHarness = Readonly<{
  service: InviteLifecycle;
  confirmationMails: InviteConfirmationCodeMailPayload[];
  deliveryAttempts: InviteMailDeliveryAttempt[];
  repositoryCalls: string[];
  setFailures(value: number): void;
  setDeliveryRecordFailure(value: boolean): void;
}>;

type SharedProviderState = {
  sentKeys: Set<string>;
  confirmationDeliveries: InviteConfirmationCodeMailPayload[];
};

const inviteProjectContext = createProjectContext("project-integration");
const inviteNow = new Date("2026-08-31T00:00:00.000Z");
const inviteRecord: InviteRecord = Object.freeze({
  inviteId: "invite-integration-1",
  projectId: "project-integration",
  recipientEmail: "invitee@example.test",
  roleKey: "MEMBER",
  issuedByUserId: "admin-integration",
  tokenHash: "a".repeat(64),
  status: "PENDING",
  issuedAt: new Date("2026-08-31T00:00:00.000Z"),
  expiresAt: new Date("2026-09-07T00:00:00.000Z"),
  version: 0,
  createdAt: new Date("2026-08-31T00:00:00.000Z"),
  updatedAt: new Date("2026-08-31T00:00:00.000Z"),
});

function createHarness(
  providerState: SharedProviderState = {
    sentKeys: new Set<string>(),
    confirmationDeliveries: [],
  },
): MailHarness {
  const confirmationMails: InviteConfirmationCodeMailPayload[] = [];
  const deliveryAttempts: InviteMailDeliveryAttempt[] = [];
  const repositoryCalls: string[] = [];
  let failuresRemaining = 0;
  let deliveryRecordFailure = false;

  const mailAdapter: InviteMailAdapter = {
    send: async (_input, _options) => {
      throw new Error("invitation sender is not used by this scenario");
    },
    sendConfirmationCode: async (
      input: InviteConfirmationCodeMailPayload,
      options: { idempotencyKey: string },
    ): Promise<void> => {
      if (failuresRemaining > 0) {
        failuresRemaining -= 1;
        throw new Error("provider failure includes the transient code");
      }
      if (!providerState.sentKeys.has(options.idempotencyKey)) {
        providerState.sentKeys.add(options.idempotencyKey);
        confirmationMails.push(input);
        providerState.confirmationDeliveries.push(input);
      }
    },
  };

  const repository: InviteRepositoryPort = {
    issue: async () => {
      repositoryCalls.push("issue");
      throw new Error("unexpected Invite mutation");
    },
    create: async () => {
      repositoryCalls.push("create");
      throw new Error("unexpected Invite mutation");
    },
    read: async (input) => {
      repositoryCalls.push("read");
      try {
        return projectScopeWhere(input.projectContext).projectId ===
            inviteRecord.projectId &&
          input.inviteId === inviteRecord.inviteId
          ? inviteRecord
          : null;
      } catch {
        return null;
      }
    },
    findByTokenHash: async () => {
      repositoryCalls.push("findByTokenHash");
      return null;
    },
    accept: async () => {
      repositoryCalls.push("accept");
      return null;
    },
    decline: async () => {
      repositoryCalls.push("decline");
      return null;
    },
    revoke: async () => {
      repositoryCalls.push("revoke");
      return null;
    },
    expire: async () => {
      repositoryCalls.push("expire");
      return null;
    },
  };

  const auditAppendPort: InviteAuditAppendPort = {
    append: async () => {
      repositoryCalls.push("audit");
      return undefined as never;
    },
  };

  const service = new InviteLifecycle({} as PrismaClient, {
    auditAppendPort,
    mailAdapter,
    tokenIssuer: {
      issue: async () => {
        repositoryCalls.push("token");
        throw new Error("unexpected Token issuance");
      },
    },
    inviteRepository: repository,
    now: () => new Date(inviteNow.getTime()),
    mailDeliveryRecorder: {
      record: async (input: InviteMailDeliveryAttempt): Promise<void> => {
        if (deliveryRecordFailure) {
          throw new Error("delivery record failure includes transient material");
        }
        deliveryAttempts.push(input);
      },
    },
  });

  return {
    service,
    confirmationMails,
    deliveryAttempts,
    repositoryCalls,
    setFailures: (value) => {
      failuresRemaining = value;
    },
    setDeliveryRecordFailure: (value) => {
      deliveryRecordFailure = value;
    },
  };
}

const codeInput = Object.freeze({
  inviteId: "invite-integration-1",
  projectContext: inviteProjectContext,
  recipientEmail: " Invitee@Example.test ",
  confirmationCode: "abcd-efgh-jkmn",
});

test("Fake Adapter receives only the approved confirmation-code fields", async () => {
  const harness = createHarness();
  await harness.service.sendConfirmationCode(codeInput);

  assert.deepEqual(harness.confirmationMails, [
    {
      recipientEmail: "invitee@example.test",
      confirmationCode: "ABCDEFGHJKMN",
    },
  ]);
  assert.deepEqual(Object.keys(harness.confirmationMails[0] ?? {}).sort(), [
    "confirmationCode",
    "recipientEmail",
  ]);
  assert.equal("projectId" in (harness.confirmationMails[0] ?? {}), false);
  assert.equal("projectName" in (harness.confirmationMails[0] ?? {}), false);
  assert.equal("inviteUrl" in (harness.confirmationMails[0] ?? {}), false);
  assert.equal("token" in (harness.confirmationMails[0] ?? {}), false);
  assert.deepEqual(harness.deliveryAttempts, [
    {
      inviteId: "invite-integration-1",
      kind: INVITE_MAIL_DELIVERY_CONFIRMATION_CODE,
      status: INVITE_MAIL_DELIVERY_SENT,
    },
  ]);
  assert.doesNotMatch(
    JSON.stringify(harness.deliveryAttempts),
    /ABCDEFGHJKMN|abcd-efgh-jkmn/u,
  );
  assert.deepEqual(harness.repositoryCalls, ["read"]);
});

test("a destination claim that differs from the server-owned Invite is rejected before provider delivery", async () => {
  const harness = createHarness();

  await assert.rejects(
    () =>
      harness.service.sendConfirmationCode({
        ...codeInput,
        recipientEmail: "attacker@example.test",
      }),
    (error: unknown) => {
      assert.equal(
        (error as { code?: unknown }).code,
        INVITE_LIFECYCLE_MAIL_FAILED_CODE,
      );
      return true;
    },
  );
  assert.equal(harness.confirmationMails.length, 0);
  assert.deepEqual(harness.repositoryCalls, ["read"]);
});

test("provider failure and retry are recorded without reviving the old code or mutating Invite state", async () => {
  const harness = createHarness();
  harness.setFailures(1);

  await assert.rejects(
    () => harness.service.sendConfirmationCode(codeInput),
    (error: unknown) => {
      assert.equal(
        (error as { code?: unknown }).code,
        INVITE_LIFECYCLE_MAIL_FAILED_CODE,
      );
      assert.doesNotMatch(String((error as Error).message), /ABCDEFGHJKMN/u);
      return true;
    },
  );
  assert.deepEqual(harness.deliveryAttempts, [
    {
      inviteId: "invite-integration-1",
      kind: INVITE_MAIL_DELIVERY_CONFIRMATION_CODE,
      status: INVITE_MAIL_DELIVERY_FAILED,
    },
  ]);

  await harness.service.sendConfirmationCode(codeInput);
  assert.deepEqual(harness.deliveryAttempts, [
    {
      inviteId: "invite-integration-1",
      kind: INVITE_MAIL_DELIVERY_CONFIRMATION_CODE,
      status: INVITE_MAIL_DELIVERY_FAILED,
    },
    {
      inviteId: "invite-integration-1",
      kind: INVITE_MAIL_DELIVERY_CONFIRMATION_CODE,
      status: INVITE_MAIL_DELIVERY_SENT,
    },
  ]);
  assert.equal(harness.confirmationMails.length, 1);
  assert.deepEqual(harness.repositoryCalls, ["read", "read"]);
});

test("delivery record failure is surfaced and retry does not duplicate provider delivery", async () => {
  const harness = createHarness();
  harness.setDeliveryRecordFailure(true);

  await assert.rejects(
    () => harness.service.sendConfirmationCode(codeInput),
    (error: unknown) => {
      assert.equal(
        (error as { code?: unknown }).code,
        INVITE_LIFECYCLE_MAIL_FAILED_CODE,
      );
      assert.doesNotMatch(String((error as Error).message), /ABCDEFGHJKMN/u);
      return true;
    },
  );
  assert.equal(harness.confirmationMails.length, 1);
  assert.deepEqual(harness.deliveryAttempts, []);

  harness.setDeliveryRecordFailure(false);
  await harness.service.sendConfirmationCode(codeInput);
  assert.equal(harness.confirmationMails.length, 1);
  assert.deepEqual(harness.deliveryAttempts, [
    {
      inviteId: "invite-integration-1",
      kind: INVITE_MAIL_DELIVERY_CONFIRMATION_CODE,
      status: INVITE_MAIL_DELIVERY_SENT,
    },
  ]);
  assert.deepEqual(harness.repositoryCalls, ["read", "read"]);
});

test("the stable provider key deduplicates concurrent and restarted lifecycle instances", async () => {
  const providerState: SharedProviderState = {
    sentKeys: new Set<string>(),
    confirmationDeliveries: [],
  };
  const first = createHarness(providerState);
  const second = createHarness(providerState);

  await Promise.all([
    first.service.sendConfirmationCode(codeInput),
    second.service.sendConfirmationCode(codeInput),
  ]);
  await second.service.sendConfirmationCode(codeInput);

  assert.deepEqual(providerState.confirmationDeliveries, [
    {
      recipientEmail: "invitee@example.test",
      confirmationCode: "ABCDEFGHJKMN",
    },
  ]);
});
