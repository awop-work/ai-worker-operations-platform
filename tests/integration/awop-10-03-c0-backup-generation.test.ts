import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { PrismaClient } from "@prisma/client";

import {
  BACKUP_DESTINATION,
  BACKUP_EXTERNAL_DATA_SCOPE,
  BACKUP_GENERATION_INPUT_INVALID_CODE,
  BACKUP_GENERATION_PROJECT_SCOPE_VIOLATION_CODE,
  BackupGenerationError,
  createBackupGenerationRepository,
  type BackupGenerationDatabaseClient,
  type BackupGenerationInput,
} from "@/src/control-server/backup/backup-generation.js";
import {
  captureBackupData,
  createBackupCapturePort,
} from "@/src/control-server/backup/backup-capture.js";
import { createProjectContext } from "@/src/control-server/persistence/project-context.js";

const integrationOptIn = process.env.RUN_DATABASE_INTEGRATION === "1";
const testDatabaseUrl = process.env.TEST_DATABASE_URL?.trim();
const localHosts = new Set(["localhost", "127.0.0.1", "::1"]);

function isDedicatedTestDatabaseUrl(
  value: string | undefined,
): value is string {
  if (value === undefined || value.length === 0) return false;
  try {
    const parsed = new URL(value);
    const hostname = parsed.hostname.replace(/^\[|\]$/gu, "");
    const databaseName = decodeURIComponent(parsed.pathname.slice(1));
    return (
      ["postgres:", "postgresql:"].includes(parsed.protocol) &&
      localHosts.has(hostname) &&
      databaseName === "awop_test"
    );
  } catch {
    return false;
  }
}

const databaseConfigurationValid = isDedicatedTestDatabaseUrl(testDatabaseUrl);
const databaseIntegrationAvailable =
  integrationOptIn && databaseConfigurationValid;

let prisma: PrismaClient | undefined;
let fixtureUserId: string | undefined;
let fixtureProjectId: string | undefined;
let fixtureRestoreGeneration: bigint | undefined;
let fixtureSequence = 0;

function database(): PrismaClient {
  if (prisma === undefined) {
    throw new Error("Database integration is disabled.");
  }
  return prisma;
}

function nextId(kind: string): string {
  fixtureSequence += 1;
  return `awop-10-03-c0-${process.pid}-${Date.now()}-${fixtureSequence}-${kind}`;
}

function nextGithubId(): bigint {
  fixtureSequence += 1;
  return (
    BigInt(Date.now()) * 1_000_000n +
    BigInt(process.pid % 100_000) * 1_000n +
    BigInt(fixtureSequence)
  );
}

function digest(letter: string): string {
  return `sha256:${letter.repeat(64)}`;
}

async function baseInput(
  backupGenerationId: string,
  complete = true,
): Promise<BackupGenerationInput> {
  assert.ok(fixtureProjectId);
  assert.ok(fixtureRestoreGeneration !== undefined);
  const projectContext = createProjectContext(fixtureProjectId);
  const capturedAt = new Date("2026-09-08T00:00:00.000Z");
  const capturePort = createBackupCapturePort({
    database: {
      capture: async () => ({
        projectId: fixtureProjectId,
        snapshotId: `${backupGenerationId}-db`,
        checksum: digest("a"),
        byteSize: 999,
        version: "integration-version-1",
        consistencyPoint: "integration-consistency-point",
        complete,
        bytes: new Uint8Array([10, 20, 30]),
      }),
    },
    artifacts: {
      capture: async () => [
        {
          artifactId: `${backupGenerationId}-deleted-artifact`,
          projectId: fixtureProjectId,
          artifactKind: "STRUCTURED",
          contentDigest: digest("b"),
          byteSize: 999,
          bodyState: "DELETED",
          version: 1,
          createdAt: capturedAt,
          deletedAt: capturedAt,
          deletionReason: "RETENTION_EXPIRED",
          body: null,
          restoreGeneration: Number(fixtureRestoreGeneration),
          consistencyPoint: "integration-consistency-point",
          targetVersion: "integration-version-1",
        },
        {
          artifactId: `${backupGenerationId}-active-artifact`,
          projectId: fixtureProjectId,
          artifactKind: "STRUCTURED",
          contentDigest: digest("c"),
          byteSize: 999,
          bodyState: "ATTACHED",
          version: 1,
          createdAt: capturedAt,
          body: new Uint8Array([1, 2, 3, 4, 5]),
          restoreGeneration: Number(fixtureRestoreGeneration),
          consistencyPoint: "integration-consistency-point",
          targetVersion: "integration-version-1",
        },
      ],
    },
  });
  const capture = await captureBackupData({
    projectContext,
    restoreGeneration: Number(fixtureRestoreGeneration),
    targetVersion: "integration-version-1",
    capturePort,
  });
  return {
    projectContext,
    backupGenerationId,
    restoreGeneration: Number(fixtureRestoreGeneration),
    consistencyPoint: "integration-consistency-point",
    targetVersion: "integration-version-1",
    capturedAt,
    capture,
  };
}

function repository() {
  return createBackupGenerationRepository(
    database() as unknown as BackupGenerationDatabaseClient,
  );
}

before(async () => {
  if (!databaseIntegrationAvailable) return;

  prisma = new PrismaClient({
    datasources: { db: { url: testDatabaseUrl } },
  });
  await prisma.$connect();
  fixtureUserId = nextId("user");
  fixtureProjectId = nextId("project");
  fixtureRestoreGeneration =
    BigInt(Date.now()) * 1_000n + BigInt(process.pid % 1_000);

  await prisma.user.create({
    data: {
      userId: fixtureUserId,
      githubNumericId: nextGithubId(),
      githubAccountName: nextId("github"),
      displayName: "AWOP backup integration",
    },
  });
  await prisma.project.create({
    data: {
      projectId: fixtureProjectId,
      name: "AWOP backup integration",
      createdByUserId: fixtureUserId,
    },
  });
  await prisma.restoreGeneration.create({
    data: {
      generation: fixtureRestoreGeneration,
      activatedAt: new Date("2026-09-08T00:00:00.000Z"),
      reasonCode: "AWOP_10_03_C0_INTEGRATION",
    },
  });
});

after(async () => {
  if (prisma === undefined) return;
  try {
    if (fixtureProjectId !== undefined) {
      await prisma.$executeRaw`
        DELETE FROM "backup_generations"
        WHERE "project_id" = ${fixtureProjectId}
      `;
    }
    if (fixtureRestoreGeneration !== undefined) {
      await prisma.restoreGeneration.delete({
        where: { generation: fixtureRestoreGeneration },
      });
    }
    if (fixtureProjectId !== undefined) {
      await prisma.project.delete({ where: { projectId: fixtureProjectId } });
    }
    if (fixtureUserId !== undefined) {
      await prisma.user.delete({ where: { userId: fixtureUserId } });
    }
  } finally {
    await prisma.$disconnect();
    prisma = undefined;
  }
});

test(
  "dedicated integration requires the loopback awop_test database",
  { skip: !integrationOptIn },
  () => {
    assert.equal(databaseConfigurationValid, true);
  },
);

test(
  "the forward migrations install backup generation metadata and payloads",
  { skip: !databaseIntegrationAvailable },
  async () => {
    const migrations = await database().$queryRaw<
      Array<{ migration_name: string }>
    >`
      SELECT migration_name
      FROM "_prisma_migrations"
      WHERE migration_name IN (
        '00000000000025_awop_10_03_backup_generation',
        '00000000000026_awop_10_03_backup_payloads'
      )
        AND finished_at IS NOT NULL
        AND rolled_back_at IS NULL
      ORDER BY migration_name
    `;
    assert.deepEqual(
      migrations.map(({ migration_name: migrationName }) => migrationName),
      [
        "00000000000025_awop_10_03_backup_generation",
        "00000000000026_awop_10_03_backup_payloads",
      ],
    );
  },
);

test(
  "persists only a complete same-point generation as a restore candidate",
  { skip: !databaseIntegrationAvailable },
  async () => {
    assert.ok(fixtureProjectId);
    const projectContext = createProjectContext(fixtureProjectId);
    const completeId = nextId("complete-generation");
    const incompleteId = nextId("incomplete-generation");
    const complete = await repository().create(await baseInput(completeId));
    const incomplete = await repository().create(
      await baseInput(incompleteId, false),
    );

    assert.equal(complete.status, "SUCCEEDED");
    assert.equal(complete.verificationResult, "PASSED");
    assert.equal(complete.artifactManifest.length, 1);
    assert.equal(complete.deletionRecords.length, 1);
    assert.equal(incomplete.status, "FAILED");
    assert.equal(incomplete.verificationResult, "FAILED");

    const candidates = await repository().listRestoreCandidates(projectContext);
    assert.deepEqual(
      candidates.map((candidate) => candidate.backupGenerationId),
      [completeId],
    );

    const stored = await database().$queryRaw<
      Array<{
        backup_generation_id: string;
        consistency_point: string;
        target_version: string;
        backup_checksum: string;
        destination_region: string;
        destination_public: boolean;
        backup_encryption_algorithm: string;
        backup_encryption_required: boolean;
        db_snapshot_payload: Buffer | null;
        artifact_manifest: unknown;
        deletion_records: unknown;
        artifact_payloads: unknown;
      }>
    >`
      SELECT
        "backup_generation_id",
        "consistency_point",
        "target_version",
        "backup_checksum",
        "destination_region",
        "destination_public",
        "backup_encryption_algorithm",
        "backup_encryption_required",
        "db_snapshot_payload",
        "artifact_manifest",
        "deletion_records",
        "artifact_payloads"
      FROM "backup_generations"
      WHERE "backup_generation_id" = ${completeId}
    `;
    assert.equal(stored.length, 1);
    assert.equal(stored[0]?.consistency_point, "integration-consistency-point");
    assert.equal(stored[0]?.target_version, "integration-version-1");
    assert.match(stored[0]?.backup_checksum ?? "", /^sha256:[0-9a-f]{64}$/u);
    assert.equal(stored[0]?.destination_region, BACKUP_DESTINATION.region);
    assert.equal(stored[0]?.destination_public, false);
    assert.equal(
      stored[0]?.backup_encryption_algorithm,
      "AES-256-GCM",
    );
    assert.equal(stored[0]?.backup_encryption_required, true);
    assert.deepEqual(
      stored[0]?.db_snapshot_payload,
      new Uint8Array([10, 20, 30]),
    );
    assert.deepEqual(
      (stored[0]?.artifact_manifest as Array<{ artifactId: string }>).map(
        (artifact) => artifact.artifactId,
      ),
      [`${completeId}-active-artifact`],
    );
    assert.deepEqual(
      (stored[0]?.deletion_records as Array<{ artifactId: string }>).map(
        (record) => record.artifactId,
      ),
      [`${completeId}-deleted-artifact`],
    );
    assert.deepEqual(
      (stored[0]?.artifact_payloads as Array<{ artifactId: string }>).map(
        (payload) => payload.artifactId,
      ),
      [`${completeId}-active-artifact`],
    );
    const payload = await repository().readPayload({
      projectContext,
      backupGenerationId: completeId,
    });
    assert.ok(payload);
    assert.deepEqual(payload.dbSnapshot.bytes, new Uint8Array([10, 20, 30]));
    assert.deepEqual(payload.artifacts[0]?.body, new Uint8Array([1, 2, 3, 4, 5]));
  },
);

test(
  "keeps backup reads inside the trusted project context",
  { skip: !databaseIntegrationAvailable },
  async () => {
    assert.ok(fixtureProjectId);
    const completeId = nextId("scope-generation");
    await repository().create(await baseInput(completeId));

    await assert.rejects(
      () =>
        repository().findById({
          projectContext: createProjectContext("different-project"),
          backupGenerationId: completeId,
        }),
      (error: unknown) =>
        error instanceof BackupGenerationError &&
        error.code === BACKUP_GENERATION_PROJECT_SCOPE_VIOLATION_CODE,
    );
  },
);

test(
  "rejects a plain capture object before creating a database row",
  { skip: !databaseIntegrationAvailable },
  async () => {
    const backupGenerationId = nextId("plain-capture");
    const trustedInput = await baseInput(backupGenerationId);
    const plainInput: BackupGenerationInput = {
      ...trustedInput,
      capture: {
        ...(trustedInput.capture as Record<string, unknown>),
      },
    };

    await assert.rejects(
      () => repository().create(plainInput),
      (error: unknown) =>
        error instanceof BackupGenerationError &&
        error.code === BACKUP_GENERATION_INPUT_INVALID_CODE,
    );
    const rows = await database().$queryRaw<Array<{ count: bigint }>>`
      SELECT COUNT(*)::bigint AS count
      FROM "backup_generations"
      WHERE "backup_generation_id" = ${backupGenerationId}
    `;
    assert.equal(rows[0]?.count, 0n);
  },
);

test(
  "external destination metadata remains approval-only",
  { skip: !databaseIntegrationAvailable },
  async () => {
    assert.ok(fixtureProjectId);
    const row = await repository().create(
      await baseInput(nextId("metadata-generation")),
    );
    assert.equal(row.externalWriteStatus, "NOT_APPROVED");
    assert.equal(
      BACKUP_EXTERNAL_DATA_SCOPE,
      "DB_SNAPSHOT_PAYLOAD_ARTIFACT_BODY_PAYLOAD_MANIFEST_CHECKSUM_AND_DELETION_RECORDS",
    );
    assert.equal(row.destination.provider, "AMAZON_S3");
    assert.equal(row.destination.region, "ap-northeast-1");
    assert.equal(row.destination.publicAccess, false);
  },
);
