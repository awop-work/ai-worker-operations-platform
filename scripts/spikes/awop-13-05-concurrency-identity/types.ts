import type { Prisma, PrismaClient } from "@prisma/client";

export const RESTORE_GENERATION = 0n;
export const ACTIVE_CLAIM_STATUSES = ["ACTIVE", "WAITING"] as const;

export type DatabaseClient = PrismaClient | Prisma.TransactionClient;

export type ContentIdentityField =
  | "snapshotDigest"
  | "commitSha"
  | "remoteCommitSha"
  | "mapVersionId"
  | "mapSourceDigest";

export interface ContentIdentity {
  snapshotDigest: string;
  commitSha: string;
  remoteCommitSha: string;
  mapVersionId: string;
  mapSourceDigest: string;
}

export interface Fixture {
  ownerUserId: string;
  projectId: string;
  repositoryId: string;
  requestId: string;
  contractRootId: string;
  contractVersionId: string;
  taskPlanId: string;
  taskGroupId: string;
  taskIds: [string, string];
  runnerIds: [string, string];
  runnerSessionIds: [string, string];
}

export interface Barrier {
  wait(): Promise<void>;
}

export type ClaimAttempt =
  | { status: "claimed"; claimId: string; reservationId: string }
  | { status: "rejected"; reason: "claim-exists" };

export type GroupClaimAttempt =
  | {
      status: "claimed";
      assignmentId: string;
      claims: Array<{ taskId: string; claimId: string; reservationId: string }>;
    }
  | { status: "rejected"; reason: "group-reserved" };

export type LeaseAttempt =
  | { status: "leased"; leaseId: string }
  | { status: "rejected"; reason: "lease-held" | "claim-not-active" };

export interface OperationInput {
  operationId: string;
  payloadDigest: string;
  executionId: string;
}

export type OperationAttempt =
  | { status: "accepted"; commandId: string }
  | { status: "replay"; commandId: string }
  | {
      status: "rejected" | "mismatch";
      reason: "execution-sequence-conflict" | "command-identity-conflict" | "operation-payload-mismatch";
    };

export interface EventInput {
  executionId: string;
  operationId: string;
  sequence: number | bigint;
  eventKind: string;
  payloadDigest: string;
}

export type EventAttempt =
  | { status: "accepted" | "replay" }
  | { status: "rejected"; reason: "stale-event" | "out-of-order-event" | "done-task-event" };

export type ContentIdentityDecision = "new" | "replay" | "mismatch";

export interface Row {
  [key: string]: unknown;
}
