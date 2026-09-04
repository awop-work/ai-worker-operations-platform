import type { Prisma } from "@prisma/client";

import type {
  RepositoryRunnerBindingRecord,
  RepositoryRunnerBindingStatus,
  RepositoryStatus,
  RunnerBindingStatus,
  RunnerStatus,
} from "./repository-runner-binding.js";
import type { PreparedIdentity } from "./repository-runner-binding-input.js";

export type ProjectRow = Readonly<{
  projectId: string;
  version: number;
}>;

export type RepositoryRow = Readonly<{
  repositoryId: string;
  projectId: string;
  status: string;
  version: number;
}>;

export type RunnerRow = Readonly<{
  runnerId: string;
  ownerUserId: string;
  status: string;
  version: number;
}>;

export type RunnerBindingRow = Readonly<{
  runnerBindingId: string;
  projectId: string;
  runnerId: string;
  status: string;
  version: number;
}>;

export type OwnerRow = Readonly<{
  userId: string;
  version: number;
}>;

export type RepositoryRunnerBindingRow = Readonly<{
  repositoryRunnerBindingId: string;
  projectId: string;
  repositoryId: string;
  runnerId: string;
  status: string;
  authorizedByUserId: string;
  authorizedAt: Date;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}>;

export type BindingSnapshot = Readonly<{
  project: ProjectRow;
  repository: RepositoryRow;
  runner: RunnerRow;
  owner: OwnerRow;
  runnerBinding: RunnerBindingRow;
  repositoryRunnerBinding: RepositoryRunnerBindingRow;
}>;

export type RepositoryRunnerBindingMappingFailures = Readonly<{
  invariant: () => never;
}>;

export type RepositoryRunnerBindingMapping = Readonly<{
  projectSelect: Prisma.ProjectSelect;
  repositorySelect: Prisma.RepositorySelect;
  runnerSelect: Prisma.RunnerSelect;
  runnerBindingSelect: Prisma.RunnerBindingSelect;
  ownerSelect: Prisma.UserSelect;
  repositoryRunnerBindingSelect: Prisma.RepositoryRunnerBindingSelect;
  parseDate(value: unknown): Date;
  parseVersion(value: unknown): number;
  parsePersistedIdentifier(value: unknown, expected: string): string;
  parseStatus<T extends string>(value: unknown, allowed: readonly T[]): T;
  snapshotRecord(snapshot: BindingSnapshot): RepositoryRunnerBindingRecord;
  loadSnapshot(
    transaction: Prisma.TransactionClient,
    identity: PreparedIdentity,
  ): Promise<BindingSnapshot | null>;
}>;

export function createRepositoryRunnerBindingMapping(
  failures: RepositoryRunnerBindingMappingFailures,
  statuses: Readonly<{
    binding: readonly RepositoryRunnerBindingStatus[];
    repository: readonly RepositoryStatus[];
    runner: readonly RunnerStatus[];
    runnerBinding: readonly RunnerBindingStatus[];
  }>,
): RepositoryRunnerBindingMapping {
  const projectSelect = {
    projectId: true,
    version: true,
  } satisfies Prisma.ProjectSelect;

  const repositorySelect = {
    repositoryId: true,
    projectId: true,
    status: true,
    version: true,
  } satisfies Prisma.RepositorySelect;

  const runnerSelect = {
    runnerId: true,
    ownerUserId: true,
    status: true,
    version: true,
  } satisfies Prisma.RunnerSelect;

  const runnerBindingSelect = {
    runnerBindingId: true,
    projectId: true,
    runnerId: true,
    status: true,
    version: true,
  } satisfies Prisma.RunnerBindingSelect;

  const ownerSelect = {
    userId: true,
    version: true,
  } satisfies Prisma.UserSelect;

  const repositoryRunnerBindingSelect = {
    repositoryRunnerBindingId: true,
    projectId: true,
    repositoryId: true,
    runnerId: true,
    status: true,
    authorizedByUserId: true,
    authorizedAt: true,
    version: true,
    createdAt: true,
    updatedAt: true,
  } satisfies Prisma.RepositoryRunnerBindingSelect;

  function parseDate(value: unknown): Date {
    if (!(value instanceof Date)) {
      return failures.invariant();
    }

    let timestamp: number;
    try {
      timestamp = value.getTime();
    } catch {
      return failures.invariant();
    }
    if (!Number.isFinite(timestamp)) {
      return failures.invariant();
    }
    return new Date(timestamp);
  }

  function parseVersion(value: unknown): number {
    if (
      typeof value !== "number" ||
      !Number.isSafeInteger(value) ||
      value < 0
    ) {
      return failures.invariant();
    }
    return value;
  }

  function parsePersistedIdentifier(
    value: unknown,
    expected: string,
  ): string {
    if (
      typeof value !== "string" ||
      value.length === 0 ||
      value.length > 512 ||
      value !== value.trim() ||
      /[\s\u0000-\u001f\u007f\\/]/u.test(value) ||
      value !== expected
    ) {
      return failures.invariant();
    }
    return value;
  }

  function parseStatus<T extends string>(
    value: unknown,
    allowed: readonly T[],
  ): T {
    if (typeof value !== "string" || !allowed.includes(value as T)) {
      return failures.invariant();
    }
    return value as T;
  }

  function snapshotRecord(
    snapshot: BindingSnapshot,
  ): RepositoryRunnerBindingRecord {
    const projectId = parsePersistedIdentifier(
      snapshot.project.projectId,
      snapshot.repositoryRunnerBinding.projectId,
    );
    const repositoryId = parsePersistedIdentifier(
      snapshot.repository.repositoryId,
      snapshot.repositoryRunnerBinding.repositoryId,
    );
    if (snapshot.repository.projectId !== projectId) {
      return failures.invariant();
    }
    const runnerId = parsePersistedIdentifier(
      snapshot.runner.runnerId,
      snapshot.repositoryRunnerBinding.runnerId,
    );
    if (
      snapshot.runnerBinding.projectId !== projectId ||
      snapshot.runnerBinding.runnerId !== runnerId
    ) {
      return failures.invariant();
    }

    const ownerUserId = parsePersistedIdentifier(
      snapshot.runner.ownerUserId,
      snapshot.owner.userId,
    );
    const authorizedByUserId = parsePersistedIdentifier(
      snapshot.repositoryRunnerBinding.authorizedByUserId,
      ownerUserId,
    );
    const repositoryRunnerBindingId = parsePersistedIdentifier(
      snapshot.repositoryRunnerBinding.repositoryRunnerBindingId,
      snapshot.repositoryRunnerBinding.repositoryRunnerBindingId,
    );

    return Object.freeze({
      repositoryRunnerBindingId,
      projectId,
      repositoryId,
      runnerId,
      ownerUserId,
      authorizedByUserId,
      status: parseStatus(
        snapshot.repositoryRunnerBinding.status,
        statuses.binding,
      ),
      projectVersion: parseVersion(snapshot.project.version),
      repositoryStatus: parseStatus(
        snapshot.repository.status,
        statuses.repository,
      ),
      repositoryVersion: parseVersion(snapshot.repository.version),
      runnerStatus: parseStatus(snapshot.runner.status, statuses.runner),
      runnerVersion: parseVersion(snapshot.runner.version),
      runnerBindingStatus: parseStatus(
        snapshot.runnerBinding.status,
        statuses.runnerBinding,
      ),
      runnerBindingVersion: parseVersion(snapshot.runnerBinding.version),
      ownerVersion: parseVersion(snapshot.owner.version),
      version: parseVersion(snapshot.repositoryRunnerBinding.version),
      authorizedAt: parseDate(snapshot.repositoryRunnerBinding.authorizedAt),
      createdAt: parseDate(snapshot.repositoryRunnerBinding.createdAt),
      updatedAt: parseDate(snapshot.repositoryRunnerBinding.updatedAt),
    });
  }

  async function loadSnapshot(
    transaction: Prisma.TransactionClient,
    identity: PreparedIdentity,
  ): Promise<BindingSnapshot | null> {
    const repositoryRunnerBinding =
      await transaction.repositoryRunnerBinding.findUnique({
        where: {
          projectId_repositoryId_runnerId: {
            projectId: identity.projectId,
            repositoryId: identity.repositoryId,
            runnerId: identity.runnerId,
          },
        },
        select: repositoryRunnerBindingSelect,
      });

    if (repositoryRunnerBinding === null) {
      return null;
    }

    const project = await transaction.project.findUnique({
      where: { projectId: identity.projectId },
      select: projectSelect,
    });
    const repository = await transaction.repository.findUnique({
      where: {
        projectId_repositoryId: {
          projectId: identity.projectId,
          repositoryId: identity.repositoryId,
        },
      },
      select: repositorySelect,
    });
    const runner = await transaction.runner.findUnique({
      where: { runnerId: identity.runnerId },
      select: runnerSelect,
    });
    const runnerBinding = await transaction.runnerBinding.findUnique({
      where: {
        projectId_runnerId: {
          projectId: identity.projectId,
          runnerId: identity.runnerId,
        },
      },
      select: runnerBindingSelect,
    });

    if (
      project === null ||
      repository === null ||
      runner === null ||
      runnerBinding === null
    ) {
      return null;
    }

    const owner = await transaction.user.findUnique({
      where: { userId: runner.ownerUserId },
      select: ownerSelect,
    });
    if (owner === null) {
      return null;
    }

    return {
      project,
      repository,
      runner,
      owner,
      runnerBinding,
      repositoryRunnerBinding,
    };
  }

  return Object.freeze({
    projectSelect,
    repositorySelect,
    runnerSelect,
    runnerBindingSelect,
    ownerSelect,
    repositoryRunnerBindingSelect,
    parseDate,
    parseVersion,
    parsePersistedIdentifier,
    parseStatus,
    snapshotRecord,
    loadSnapshot,
  });
}
