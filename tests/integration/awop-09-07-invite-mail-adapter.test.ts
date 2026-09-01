import assert from "node:assert/strict";
import test from "node:test";
import type { PrismaClient } from "@prisma/client";

import type {
  InviteAuditAppendPort,
} from "@/src/control-server/audit/audit-event-contract.js";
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
import type {
  InviteRepositoryPort,
} from "@/src/control-server/persistence/invite-repository.js";

type MailHarness = Readonly<{
  service: InviteLifecycle;
  confirmationMails: InviteConfirmationCodeMailPayload[];
  deliveryAttempts: InviteMailDeliveryAttempt[];
  repositoryCalls: string[];
  setFailures(value: number): void;
  setDeliveryRecordFailure(value: boolean): void;
}>;

function createHarness(): MailHarness {
  const confirmationMails: InviteConfirmationCodeMailPayload[] = [];
  const deliveryAttempts: InviteMailDeliveryAttempt[] = [];
  const repositoryCalls: string[] = [];
  let failuresRemaining = 0;
  let deliveryRecordFailure = false;

  const mailAdapter: InviteMailAdapter = {
    send: async () => {
      throw new Error("invitation sender is not used by this scenario");
    },
    sendConfirmationCode: async (
      input: InviteConfirmationCodeMailPayload,
    ): Promise<void> => {
      if (failuresRemaining > 0) {
        failuresRemaining -= 1;
        throw new Error("provider failure includes the transient code");
      }
      confirmationMails.push(input);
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
    read: async () => {
      repositoryCalls.push("read");
      return null;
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
  assert.deepEqual(harness.repositoryCalls, []);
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
  assert.deepEqual(harness.repositoryCalls, []);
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
  assert.deepEqual(harness.repositoryCalls, []);
});
