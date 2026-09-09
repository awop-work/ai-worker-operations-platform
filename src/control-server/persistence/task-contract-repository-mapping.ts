import type {
  ContractRepository as PrismaContractRepository,
  ContractRoot as PrismaContractRoot,
  ContractVersion as PrismaContractVersion,
  Evidence as PrismaEvidence,
  Prisma,
  Request as PrismaRequest,
  Repository as PrismaRepository,
} from "@prisma/client";

import { validateTaskContract } from "@/src/control-server/task-contract/task-contract-schema.js";
import type { ProjectId } from "@/src/awop-protocol/contracts";
import type {
  TaskContractRecord,
  TaskContractRepositoryRecord,
  TaskContractRepositoryField,
} from "./task-contract-repository.js";
import { isSafeOpaqueIdentifier } from "./task-contract-repository-input.js";

export type ContractVersionRow = Pick<
  PrismaContractVersion,
  | "contractVersionId"
  | "projectId"
  | "contractRootId"
  | "versionNumber"
  | "goal"
  | "acceptanceCriteria"
  | "scope"
  | "forbiddenScope"
  | "constraints"
  | "nonGoals"
  | "validationRequirements"
  | "knownRisks"
  | "humanGateConditions"
  | "evidenceRefs"
  | "contentDigest"
  | "createdByUserId"
  | "createdAt"
> & {
  root: Pick<
    PrismaContractRoot,
    "contractRootId" | "projectId" | "requestId" | "requesterUserId" | "createdAt"
  >;
  repositories: Array<
    Pick<
      PrismaContractRepository,
      | "projectId"
      | "contractVersionId"
      | "repositoryId"
      | "baseBranch"
      | "baseCommitSha"
      | "scopeDigest"
    >
  >;
};

export type RepositoryLookupRow = Pick<
  PrismaRepository,
  "projectId" | "repositoryId" | "baseBranch" | "currentCommitSha"
>;

export type EvidenceLookupRow = Pick<PrismaEvidence, "projectId" | "evidenceId">;

export type RequestLookupRow = Pick<
  PrismaRequest,
  "projectId" | "requestId" | "requesterUserId"
>;

export const REPOSITORY_SELECT = {
  projectId: true,
  repositoryId: true,
  baseBranch: true,
  currentCommitSha: true,
} as const satisfies Prisma.RepositorySelect;

export const EVIDENCE_SELECT = {
  projectId: true,
  evidenceId: true,
} as const satisfies Prisma.EvidenceSelect;

export const REQUEST_SELECT = {
  projectId: true,
  requestId: true,
  requesterUserId: true,
} as const satisfies Prisma.RequestSelect;

export const CONTRACT_VERSION_SELECT = {
  contractVersionId: true,
  projectId: true,
  contractRootId: true,
  versionNumber: true,
  goal: true,
  acceptanceCriteria: true,
  scope: true,
  forbiddenScope: true,
  constraints: true,
  nonGoals: true,
  validationRequirements: true,
  knownRisks: true,
  humanGateConditions: true,
  evidenceRefs: true,
  contentDigest: true,
  createdByUserId: true,
  createdAt: true,
  root: {
    select: {
      contractRootId: true,
      projectId: true,
      requestId: true,
      requesterUserId: true,
      createdAt: true,
    },
  },
  repositories: {
    orderBy: { repositoryId: "asc" },
    select: {
      projectId: true,
      contractVersionId: true,
      repositoryId: true,
      baseBranch: true,
      baseCommitSha: true,
      scopeDigest: true,
    },
  },
} as const satisfies Prisma.ContractVersionSelect;

export type TaskContractRepositoryMappingFailures = Readonly<{
  input(field?: TaskContractRepositoryField): never;
  invariant(): never;
}>;

export type TaskContractRepositoryMapping = Readonly<{
  cloneDate(value: Date): Date;
  toJsonValue(value: unknown): Prisma.InputJsonValue;
  toTaskContractRecord(
    row: ContractVersionRow,
    expectedProjectId: ProjectId,
  ): TaskContractRecord;
}>;

export function createTaskContractRepositoryMapping(
  failures: TaskContractRepositoryMappingFailures,
): TaskContractRepositoryMapping {
  function cloneDate(value: Date): Date {
    return new Date(value.getTime());
  }

  function toJsonValue(value: unknown): Prisma.InputJsonValue {
    try {
      return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
    } catch {
      return failures.input("contract");
    }
  }

  function parsePersistedIdentifier(value: unknown): string {
    if (!isSafeOpaqueIdentifier(value)) return failures.invariant();
    return value;
  }

  function parsePersistedText(value: unknown): string {
    if (
      typeof value !== "string" ||
      value.length === 0 ||
      value.length > 8192 ||
      value !== value.trim() ||
      /[\u0000-\u001f\u007f]/u.test(value)
    ) {
      return failures.invariant();
    }
    return value;
  }

  function parsePersistedDate(value: unknown): Date {
    if (!(value instanceof Date)) return failures.invariant();

    let timestamp: number;
    try {
      timestamp = Date.prototype.getTime.call(value);
    } catch {
      return failures.invariant();
    }
    if (!Number.isFinite(timestamp)) return failures.invariant();
    return new Date(timestamp);
  }

  function parsePersistedVersion(value: unknown): number {
    if (
      typeof value !== "number" ||
      !Number.isSafeInteger(value) ||
      value < 1 ||
      value > 2_147_483_647
    ) {
      return failures.invariant();
    }
    return value;
  }

  function toRepositoryRecord(
    row: ContractVersionRow["repositories"][number],
    expectedProjectId: ProjectId,
    expectedContractVersionId: string,
  ): TaskContractRepositoryRecord {
    if (
      row.projectId !== expectedProjectId ||
      row.contractVersionId !== expectedContractVersionId
    ) {
      return failures.invariant();
    }

    const repositoryId = parsePersistedIdentifier(row.repositoryId);
    const baseBranch = parsePersistedText(row.baseBranch);
    const baseCommitSha =
      row.baseCommitSha === null
        ? null
        : parsePersistedText(row.baseCommitSha);
    const scopeDigest = parsePersistedText(row.scopeDigest);

    return Object.freeze({
      projectId: expectedProjectId,
      contractVersionId: expectedContractVersionId,
      repositoryId,
      baseBranch,
      baseCommitSha,
      scopeDigest,
    });
  }

  function toTaskContractRecord(
    row: ContractVersionRow,
    expectedProjectId: ProjectId,
  ): TaskContractRecord {
    if (
      row.projectId !== expectedProjectId ||
      row.root.projectId !== expectedProjectId ||
      row.root.contractRootId !== row.contractRootId
    ) {
      return failures.invariant();
    }

    const contractVersionId = parsePersistedIdentifier(row.contractVersionId);
    const contractRootId = parsePersistedIdentifier(row.contractRootId);
    const requestId = parsePersistedIdentifier(row.root.requestId);
    const requesterUserId = parsePersistedIdentifier(row.root.requesterUserId);
    const versionNumber = parsePersistedVersion(row.versionNumber);
    const contentDigest = parsePersistedText(row.contentDigest);
    const createdByUserId =
      row.createdByUserId === null
        ? null
        : parsePersistedIdentifier(row.createdByUserId);
    const rootCreatedAt = parsePersistedDate(row.root.createdAt);
    const createdAt = parsePersistedDate(row.createdAt);

    const repositories = row.repositories.map((repository) =>
      toRepositoryRecord(repository, expectedProjectId, contractVersionId),
    );
    if (repositories.length === 0) return failures.invariant();

    const rawContract: Record<string, unknown> = {
      goal: row.goal,
      acceptanceCriteria: row.acceptanceCriteria,
      projectId: row.projectId,
      repositoryIds: repositories.map((repository) => repository.repositoryId),
      scope: row.scope,
      forbiddenScope: row.forbiddenScope,
      constraints: row.constraints,
      nonGoals: row.nonGoals,
      validationRequirements: row.validationRequirements,
      knownRisks: row.knownRisks,
      humanGateConditions: row.humanGateConditions,
      evidenceRefs: row.evidenceRefs,
    };

    let contract: TaskContractRecord["contract"];
    try {
      contract = validateTaskContract(rawContract);
    } catch {
      return failures.invariant();
    }
    if (contract.projectId !== expectedProjectId) return failures.invariant();

    return Object.freeze({
      projectId: expectedProjectId,
      contractRootId,
      requestId,
      requesterUserId,
      rootCreatedAt: cloneDate(rootCreatedAt),
      contractVersionId,
      versionNumber,
      contract,
      contentDigest,
      createdByUserId,
      createdAt: cloneDate(createdAt),
      repositories: Object.freeze(repositories),
    });
  }

  return Object.freeze({
    cloneDate,
    toJsonValue,
    toTaskContractRecord,
  });
}
