import assert from "node:assert/strict";
import test from "node:test";
import type { Prisma } from "@prisma/client";

import {
  DEFAULT_PROJECT_PERMISSION_MATRIX,
  PROJECT_OPERATIONS,
  PROJECT_ROLES,
  parseProjectPermissionMatrix,
  type ProjectOperation,
  type ProjectPermissionMatrix,
  type ProjectRole,
} from "@/src/control-server/authorization/role-permissions-contract.js";
import {
  parseEventId,
  parseRestoreGeneration,
  type EventId,
} from "@/src/shared/contracts.js";
import {
  MembershipRepository,
  type MembershipAuditAppendInput,
  type MembershipAuditAppendPort,
} from "@/src/control-server/persistence/membership-repository.js";
import { createProjectContext } from "@/src/control-server/persistence/project-context.js";
import {
  ProjectAccessMutation,
  PROJECT_ACCESS_EVENT_REPLAY_CONFLICT_REASON,
  PROJECT_ACCESS_MEMBERSHIP_REVOKED_REASON,
  PROJECT_ACCESS_PERMISSION_REVOKED_REASON,
  PROJECT_ACCESS_ROLE_PERMISSION_REVOKED_REASON,
  PROJECT_ACCESS_STATE_UNDEFINED_REASON,
  type ProjectAccessAuditAppendInput,
  type ProjectAccessAuditAppendPort,
  type ProjectAccessTaskReader,
  type ProjectRunnerBindingRevocationPort,
  type ProjectTaskWaitingEvent,
  type ProjectTaskWaitingEventPort,
} from "@/src/control-server/project-access/project-access-mutation.js";
import {
  revokeProjectRunnerBindingsInTransaction,
  type ProjectRunnerBindingRevocationInput,
} from "@/src/control-server/persistence/repository-runner-binding.js";

const PROJECT_ID = "project-a";
const OTHER_PROJECT_ID = "project-b";
const USER_ID = "user-a";
const ADMIN_ID = "admin-a";
const RUNNER_ID = "runner-a";
const TASK_ID = "task-a";
const FIXED_TIME = new Date("2026-09-08T00:00:00.000Z");
const PROJECT_CONTEXT = createProjectContext(PROJECT_ID);

function eventId(value: string): EventId {
  return parseEventId(value);
}

type FakeTask = {
  projectId: string;
  taskId: string;
  displayState: "IN_PROGRESS" | "WAITING" | "REVIEW" | "DONE";
  assigneeUserId: string | null;
  roleKey?: ProjectRole;
  requiredOperation?: ProjectOperation;
};

function matrixWith(
  role: ProjectRole,
  operation: ProjectOperation,
  enabled: boolean,
): ProjectPermissionMatrix {
  return parseProjectPermissionMatrix({
    PROJECT_ADMIN: { ...DEFAULT_PROJECT_PERMISSION_MATRIX.PROJECT_ADMIN },
    MEMBER: { ...DEFAULT_PROJECT_PERMISSION_MATRIX.MEMBER },
    VIEWER: { ...DEFAULT_PROJECT_PERMISSION_MATRIX.VIEWER },
    [role]: {
      ...DEFAULT_PROJECT_PERMISSION_MATRIX[role],
      [operation]: enabled,
    },
  });
}

function taskReader(tasks: readonly FakeTask[]): ProjectAccessTaskReader {
  return {
    listActiveTasks: (_transaction, input) =>
      tasks.filter(
        (task) =>
          task.projectId === input.projectContext.projectId &&
          (input.assigneeUserId === undefined ||
            task.assigneeUserId === input.assigneeUserId),
      ),
  };
}

class RecordingWaitingEvents implements ProjectTaskWaitingEventPort {
  readonly events: ProjectTaskWaitingEvent[] = [];
  private readonly identities = new Map<string, string>();

  publish(
    _transaction: Prisma.TransactionClient,
    input: ProjectTaskWaitingEvent,
  ): "EMITTED" | "REPLAY" | "CONFLICT" {
    const identity = `${input.projectContext.projectId}\u0000${input.taskId}\u0000${input.reason}`;
    const existing = this.identities.get(input.eventId);
    if (existing !== undefined) {
      return existing === identity ? "REPLAY" : "CONFLICT";
    }
    this.identities.set(input.eventId, identity);
    this.events.push(input);
    return "EMITTED";
  }
}

class RecordingProjectAccessAudit implements ProjectAccessAuditAppendPort {
  readonly events: ProjectAccessAuditAppendInput[] = [];

  append(
    _transaction: Prisma.TransactionClient,
    input: ProjectAccessAuditAppendInput,
  ): void {
    this.events.push(input);
  }
}

class RecordingMembershipAudit implements MembershipAuditAppendPort {
  readonly events: MembershipAuditAppendInput[] = [];

  append(
    _transaction: Prisma.TransactionClient,
    input: MembershipAuditAppendInput,
  ): void {
    this.events.push(input);
  }
}

function baseAccessInput(): {
  projectContext: ReturnType<typeof createProjectContext>;
  actorKind: "USER" | "SYSTEM";
  actorId: string;
    restoreGeneration: ReturnType<typeof parseRestoreGeneration>;
  createdAt: Date;
} {
  return {
    projectContext: PROJECT_CONTEXT,
    actorKind: "USER",
    actorId: ADMIN_ID,
    restoreGeneration: parseRestoreGeneration(0),
    createdAt: new Date(FIXED_TIME.getTime()),
  };
}

test("Project exit revokes only target-project bindings and emits one WAITING linkage per active task", async () => {
  const waiting = new RecordingWaitingEvents();
  const audits = new RecordingProjectAccessAudit();
  const revoked: string[] = [];
  const browserRevocations: string[] = [];
  const mutation = new ProjectAccessMutation({
    taskReader: taskReader([
      {
        projectId: PROJECT_ID,
        taskId: TASK_ID,
        displayState: "IN_PROGRESS",
        assigneeUserId: USER_ID,
        roleKey: "MEMBER",
      },
      {
        projectId: OTHER_PROJECT_ID,
        taskId: "task-other",
        displayState: "IN_PROGRESS",
        assigneeUserId: USER_ID,
        roleKey: "MEMBER",
      },
    ]),
    runnerBindingRevocationPort: {
      revokeInTransaction: (_transaction, input) => {
        revoked.push(`${input.projectContext.projectId}:${input.ownerUserId}`);
        return {
          projectId: input.projectContext.projectId,
          ownerUserId: input.ownerUserId,
          runnerIds: [RUNNER_ID],
          runnerBindingCount: 1,
          repositoryRunnerBindingCount: 1,
        };
      },
    } satisfies ProjectRunnerBindingRevocationPort,
    browserProjectAccessRevocationPort: {
      revokeProjectAccess: (_transaction, input) => {
        browserRevocations.push(
          `${input.projectContext.projectId}:${input.userId}`,
        );
      },
    },
    waitingEventPort: waiting,
    auditAppendPort: audits,
  });

  const input = {
    ...baseAccessInput(),
    userId: USER_ID,
    previousRole: "MEMBER" as const,
    eventId: eventId("project-exit-event"),
  };
  const first = await mutation.onMembershipLeave(
    {} as Prisma.TransactionClient,
    input,
  );
  const replay = await mutation.onMembershipLeave(
    {} as Prisma.TransactionClient,
    input,
  );

  assert.equal(first.outcome, "STOP_WAITING");
  assert.equal(first.reason, PROJECT_ACCESS_MEMBERSHIP_REVOKED_REASON);
  assert.deepEqual(replay, first);
  assert.deepEqual(revoked, [`${PROJECT_ID}:${USER_ID}`]);
  assert.deepEqual(browserRevocations, [`${PROJECT_ID}:${USER_ID}`]);
  assert.equal(waiting.events.length, 1);
  assert.equal(waiting.events[0]?.taskId, TASK_ID);
  assert.equal(waiting.events[0]?.outcome, "STOP_WAITING");
  assert.equal(audits.events.length, 1);
  assert.equal(audits.events[0]?.outcome, "STOP_WAITING");
});

test("Project exit does not re-emit WAITING for already stopped or review tasks", async () => {
  const waiting = new RecordingWaitingEvents();
  const audits = new RecordingProjectAccessAudit();
  const mutation = new ProjectAccessMutation({
    taskReader: taskReader([
      {
        projectId: PROJECT_ID,
        taskId: "already-waiting",
        displayState: "WAITING",
        assigneeUserId: USER_ID,
      },
      {
        projectId: PROJECT_ID,
        taskId: "under-review",
        displayState: "REVIEW",
        assigneeUserId: USER_ID,
      },
    ]),
    waitingEventPort: waiting,
    auditAppendPort: audits,
  });

  const result = await mutation.onMembershipLeave(
    {} as Prisma.TransactionClient,
    {
      ...baseAccessInput(),
      userId: USER_ID,
      previousRole: "MEMBER",
      eventId: eventId("project-exit-non-running-tasks"),
    },
  );

  assert.equal(result.outcome, "CONTINUE");
  assert.equal(result.reason, "NO_ACTIVE_TASK");
  assert.equal(waiting.events.length, 0);
  assert.equal(audits.events[0]?.outcome, "CONTINUE");
});

test("last-admin self-exit is rejected before project access side effects", async () => {
  let runnerRevocations = 0;
  let browserRevocations = 0;
  const audits = new RecordingProjectAccessAudit();
  const mutation = new ProjectAccessMutation({
    runnerBindingRevocationPort: {
      revokeInTransaction: () => {
        runnerRevocations += 1;
        return {
          projectId: PROJECT_ID,
          ownerUserId: USER_ID,
          runnerIds: [],
          runnerBindingCount: 0,
          repositoryRunnerBindingCount: 0,
        };
      },
    },
    browserProjectAccessRevocationPort: {
      revokeProjectAccess: () => {
        browserRevocations += 1;
      },
    },
    auditAppendPort: audits,
  });

  const result = await mutation.onMembershipLeave(
    {} as Prisma.TransactionClient,
    {
      ...baseAccessInput(),
      actorId: USER_ID,
      userId: USER_ID,
      previousRole: "PROJECT_ADMIN",
      eventId: eventId("last-admin-self-exit-event"),
    },
  );

  assert.equal(result.outcome, "REJECT_NO_SIDE_EFFECT");
  assert.equal(result.reason, "ADMIN_SELF_EXIT");
  assert.equal(runnerRevocations, 0);
  assert.equal(browserRevocations, 0);
  assert.equal(audits.events[0]?.auditOutcome, "REJECTED");
});

test("Role downgrade uses the next role's Action Matrix and stops the affected task", async () => {
  const waiting = new RecordingWaitingEvents();
  const audits = new RecordingProjectAccessAudit();
  const mutation = new ProjectAccessMutation({
    taskReader: taskReader([
      {
        projectId: PROJECT_ID,
        taskId: TASK_ID,
        displayState: "IN_PROGRESS",
        assigneeUserId: USER_ID,
        roleKey: "MEMBER",
      },
    ]),
    waitingEventPort: waiting,
    auditAppendPort: audits,
  });

  const result = await mutation.onRoleChange(
    {} as Prisma.TransactionClient,
    {
      ...baseAccessInput(),
      userId: USER_ID,
      previousRole: "MEMBER",
      nextRole: "VIEWER",
      nextMatrix: matrixWith("VIEWER", "TASK_EXECUTE", false),
      eventId: eventId("role-change-event"),
    },
  );

  assert.equal(result.outcome, "STOP_WAITING");
  assert.equal(result.reason, PROJECT_ACCESS_ROLE_PERMISSION_REVOKED_REASON);
  assert.equal(waiting.events.length, 1);
  assert.equal(audits.events[0]?.action, "ROLE_CHANGE");
});

test("Permission disable stops only matching role/operation tasks and an enable continues", async () => {
  const waiting = new RecordingWaitingEvents();
  const audits = new RecordingProjectAccessAudit();
  const mutation = new ProjectAccessMutation({
    taskReader: taskReader([
      {
        projectId: PROJECT_ID,
        taskId: TASK_ID,
        displayState: "IN_PROGRESS",
        assigneeUserId: USER_ID,
        roleKey: "MEMBER",
      },
      {
        projectId: PROJECT_ID,
        taskId: "viewer-task",
        displayState: "IN_PROGRESS",
        assigneeUserId: "viewer-a",
        roleKey: "VIEWER",
      },
    ]),
    waitingEventPort: waiting,
    auditAppendPort: audits,
  });
  const disabledMatrix = matrixWith("MEMBER", "TASK_EXECUTE", false);

  const stopped = await mutation.onPermissionChange(
    {} as Prisma.TransactionClient,
    {
      ...baseAccessInput(),
      roleKey: "MEMBER",
      operationKey: "TASK_EXECUTE",
      previousEnabled: true,
      enabled: false,
      currentMatrix: DEFAULT_PROJECT_PERMISSION_MATRIX,
      nextMatrix: disabledMatrix,
      eventId: eventId("permission-disable-event"),
    },
  );
  assert.equal(stopped.outcome, "STOP_WAITING");
  assert.equal(stopped.reason, PROJECT_ACCESS_PERMISSION_REVOKED_REASON);
  assert.equal(waiting.events.length, 1);
  assert.equal(waiting.events[0]?.taskId, TASK_ID);

  const enabledMatrix = matrixWith("MEMBER", "TASK_EXECUTE", true);
  const continued = await mutation.onPermissionChange(
    {} as Prisma.TransactionClient,
    {
      ...baseAccessInput(),
      roleKey: "MEMBER",
      operationKey: "TASK_EXECUTE",
      previousEnabled: false,
      enabled: true,
      currentMatrix: disabledMatrix,
      nextMatrix: enabledMatrix,
      eventId: eventId("permission-enable-event"),
    },
  );
  assert.equal(continued.outcome, "CONTINUE");
  assert.equal(continued.reason, "PROJECT_PERMISSION_RETAINED");
  assert.equal(waiting.events.length, 1);
  assert.equal(audits.events.length, 2);
});

test("undefined Action Matrix or task role fails closed, and Event ID input conflict is rejected", async () => {
  const waiting = new RecordingWaitingEvents();
  const audits = new RecordingProjectAccessAudit();
  const mutation = new ProjectAccessMutation({
    taskReader: taskReader([
      {
        projectId: PROJECT_ID,
        taskId: TASK_ID,
        displayState: "IN_PROGRESS",
        assigneeUserId: USER_ID,
      },
    ]),
    waitingEventPort: waiting,
    auditAppendPort: audits,
  });

  const undefinedMatrix = await mutation.onPermissionChange(
    {} as Prisma.TransactionClient,
    {
      ...baseAccessInput(),
      roleKey: "MEMBER",
      operationKey: "TASK_EXECUTE",
      previousEnabled: true,
      enabled: false,
      nextMatrix: {} as ProjectPermissionMatrix,
      eventId: eventId("undefined-matrix-event"),
    },
  );
  assert.equal(undefinedMatrix.outcome, "STOP_WAITING");
  assert.equal(undefinedMatrix.reason, PROJECT_ACCESS_STATE_UNDEFINED_REASON);
  assert.equal(waiting.events.length, 0);

  const first = await mutation.onPermissionChange(
    {} as Prisma.TransactionClient,
    {
      ...baseAccessInput(),
      roleKey: "MEMBER",
      operationKey: "TASK_EXECUTE",
      previousEnabled: true,
      enabled: false,
      currentMatrix: DEFAULT_PROJECT_PERMISSION_MATRIX,
      nextMatrix: matrixWith("MEMBER", "TASK_EXECUTE", false),
      eventId: eventId("conflict-event"),
    },
  );
  const conflict = await mutation.onPermissionChange(
    {} as Prisma.TransactionClient,
    {
      ...baseAccessInput(),
      roleKey: "MEMBER",
      operationKey: "TASK_EXECUTE",
      previousEnabled: true,
      enabled: true,
      currentMatrix: DEFAULT_PROJECT_PERMISSION_MATRIX,
      nextMatrix: DEFAULT_PROJECT_PERMISSION_MATRIX,
      eventId: eventId("conflict-event"),
    },
  );
  assert.equal(first.outcome, "STOP_WAITING");
  assert.equal(conflict.outcome, "REJECT_NO_SIDE_EFFECT");
  assert.equal(conflict.reason, PROJECT_ACCESS_EVENT_REPLAY_CONFLICT_REASON);
  assert.equal(waiting.events.length, 0);
});

test("MembershipRepository calls Project Access in the same leave transaction", async () => {
  const membershipRow = {
    projectId: PROJECT_ID,
    userId: USER_ID,
    roleKey: "MEMBER",
    status: "ACTIVE",
    joinedAt: new Date(FIXED_TIME.getTime()),
    leftAt: null as Date | null,
    changedByUserId: null as string | null,
    version: 0,
    createdAt: new Date(FIXED_TIME.getTime()),
    updatedAt: new Date(FIXED_TIME.getTime()),
  };
  const waiting = new RecordingWaitingEvents();
  const audits = new RecordingProjectAccessAudit();
  const membershipAudits = new RecordingMembershipAudit();
  const mutation = new ProjectAccessMutation({
    taskReader: taskReader([
      {
        projectId: PROJECT_ID,
        taskId: TASK_ID,
        displayState: "IN_PROGRESS",
        assigneeUserId: USER_ID,
        roleKey: "MEMBER",
      },
    ]),
    runnerBindingRevocationPort: {
      revokeInTransaction: () => ({
        projectId: PROJECT_ID,
        ownerUserId: USER_ID,
        runnerIds: [RUNNER_ID],
        runnerBindingCount: 1,
        repositoryRunnerBindingCount: 1,
      }),
    },
    waitingEventPort: waiting,
    auditAppendPort: audits,
  });
  const transaction = {
    membership: {
      findUnique: async () => ({ ...membershipRow }),
      updateMany: async (args: {
        where: Record<string, unknown>;
        data: Record<string, unknown>;
      }) => {
        if (
          args.where.status !== membershipRow.status ||
          args.where.version !== membershipRow.version
        ) {
          return { count: 0 };
        }
        membershipRow.status = String(args.data.status);
        membershipRow.leftAt = args.data.leftAt as Date;
        membershipRow.version += 1;
        membershipRow.updatedAt = args.data.updatedAt as Date;
        return { count: 1 };
      },
    },
    restoreGeneration: {
      findFirst: async () => ({ generation: 0n }),
    },
  } as unknown as Prisma.TransactionClient;
  const client = {
    $transaction: async <T>(callback: (tx: Prisma.TransactionClient) => Promise<T>) =>
      callback(transaction),
  } as unknown as import("@prisma/client").PrismaClient;
  const repository = new MembershipRepository(
    client,
    membershipAudits,
    mutation,
  );

  const result = await repository.leave({
    projectContext: PROJECT_CONTEXT,
    actorKind: "SYSTEM",
    actorId: "control-server",
    restoreGeneration: 0,
    createdAt: new Date(FIXED_TIME.getTime()),
    userId: USER_ID,
    expectedVersion: 0,
    eventId: eventId("membership-leave-event"),
  });

  assert.equal(result.status, "LEFT");
  assert.equal(membershipRow.status, "LEFT");
  assert.equal(waiting.events.length, 1);
  assert.equal(audits.events[0]?.action, "PROJECT_EXIT");
  assert.equal(membershipAudits.events[0]?.action, "LEAVE");
});

test("Project runner binding helper is project-scoped and idempotent", async () => {
  type RunnerBinding = {
    runnerBindingId: string;
    projectId: string;
    runnerId: string;
    status: "ACTIVE" | "REVOKED";
    version: number;
  };
  type RepositoryBinding = {
    repositoryRunnerBindingId: string;
    projectId: string;
    repositoryId: string;
    runnerId: string;
    status: "ALLOWED" | "REVOKED";
    version: number;
  };
  const runnerBinding: RunnerBinding = {
    runnerBindingId: "runner-binding-a",
    projectId: PROJECT_ID,
    runnerId: RUNNER_ID,
    status: "ACTIVE",
    version: 2,
  };
  const otherProjectBinding: RunnerBinding = {
    runnerBindingId: "runner-binding-other",
    projectId: OTHER_PROJECT_ID,
    runnerId: RUNNER_ID,
    status: "ACTIVE",
    version: 4,
  };
  const repositoryBinding: RepositoryBinding = {
    repositoryRunnerBindingId: "repository-binding-a",
    projectId: PROJECT_ID,
    repositoryId: "repository-a",
    runnerId: RUNNER_ID,
    status: "ALLOWED",
    version: 3,
  };
  const transaction = {
    runner: {
      findMany: async () => [
        { runnerId: RUNNER_ID, ownerUserId: USER_ID, status: "AVAILABLE", version: 0 },
      ],
    },
    runnerBinding: {
      findMany: async (args: { where: { projectId: string } }) =>
        args.where.projectId === PROJECT_ID
          ? [runnerBinding]
          : [otherProjectBinding],
      updateMany: async (args: { where: { projectId: string; status: string; version: number } }) => {
        const row = args.where.projectId === PROJECT_ID ? runnerBinding : otherProjectBinding;
        if (row.status !== args.where.status || row.version !== args.where.version) return { count: 0 };
        row.status = "REVOKED";
        row.version += 1;
        return { count: 1 };
      },
    },
    repositoryRunnerBinding: {
      findMany: async () => [repositoryBinding],
      updateMany: async (args: { where: { status: string; version: number } }) => {
        if (repositoryBinding.status !== args.where.status || repositoryBinding.version !== args.where.version) return { count: 0 };
        repositoryBinding.status = "REVOKED";
        repositoryBinding.version += 1;
        return { count: 1 };
      },
    },
  } as unknown as Prisma.TransactionClient;
  const input: ProjectRunnerBindingRevocationInput = {
    projectContext: PROJECT_CONTEXT,
    ownerUserId: USER_ID,
    changedByUserId: ADMIN_ID,
    revokedAt: FIXED_TIME,
  };

  const first = await revokeProjectRunnerBindingsInTransaction(transaction, input);
  const second = await revokeProjectRunnerBindingsInTransaction(transaction, input);

  assert.equal(first.runnerBindingCount, 1);
  assert.equal(first.repositoryRunnerBindingCount, 1);
  assert.equal(second.runnerBindingCount, 0);
  assert.equal(second.repositoryRunnerBindingCount, 0);
  assert.equal(runnerBinding.status, "REVOKED");
  assert.equal(repositoryBinding.status, "REVOKED");
  assert.equal(otherProjectBinding.status, "ACTIVE");
});

test("all Action Matrix roles and operations remain finite at the integration boundary", () => {
  assert.equal(PROJECT_ROLES.length, 3);
  assert.equal(PROJECT_OPERATIONS.length, 8);
  assert.ok(PROJECT_OPERATIONS.includes("TASK_EXECUTE"));
});
