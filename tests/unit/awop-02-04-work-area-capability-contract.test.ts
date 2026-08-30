import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

import {
  MAX_PERSISTED_VERSION,
  STANDARD_WORK_AREA_NAMES,
  WORK_AREA_CAPABILITY_CONTRACT_INPUT_INVALID_CODE,
  WORK_AREA_CAPABILITY_CONTRACT_PROJECT_SCOPE_VIOLATION_CODE,
  WORK_AREA_STATUSES,
  WorkAreaCapabilityContractError,
  assertWorkAreaRelation,
  validateCapabilityProfile,
  validateCapabilitySet,
  validateStandaloneCapability,
  validateWorkArea,
} from "@/src/control-server/persistence/work-area-capability-contract.js";
import { createProjectContext } from "@/src/control-server/persistence/project-context.js";

function findRepositoryRoot(startDirectory: string): string {
  let candidate = resolve(startDirectory);
  while (true) {
    if (
      existsSync(join(candidate, "package.json")) &&
      existsSync(join(candidate, "requirements"))
    ) {
      return candidate;
    }

    const parent = dirname(candidate);
    if (parent === candidate) break;
    candidate = parent;
  }

  throw new Error("unable to determine the repository root");
}

function modelBlock(schema: string, modelName: string): string {
  const start = schema.indexOf(`model ${modelName} {`);
  assert.notEqual(start, -1, `missing Prisma model ${modelName}`);
  const end = schema.indexOf("\n}\n", start);
  assert.notEqual(end, -1, `unterminated Prisma model ${modelName}`);
  return schema.slice(start, end + 2);
}

function readPrismaSources(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true })
    .sort((left, right) =>
      left.name < right.name ? -1 : left.name > right.name ? 1 : 0,
    )
    .flatMap((entry) => {
      const entryPath = join(directory, entry.name);
      if (entry.isDirectory()) {
        return readPrismaSources(entryPath);
      }
      return entry.isFile() && entry.name.endsWith(".prisma")
        ? [readFileSync(entryPath, "utf8")]
        : [];
    });
}

const testDirectory = dirname(fileURLToPath(import.meta.url));
const projectRoot = findRepositoryRoot(testDirectory);
const schema = readPrismaSources(join(projectRoot, "prisma")).join("\n");
const migration = readFileSync(
  join(
    projectRoot,
    "prisma",
    "migrations",
    "00000000000008_awop_02_04_work_area_capability_contract",
    "migration.sql",
  ),
  "utf8",
);

const projectAContext = createProjectContext("project-a");

function expectContractError(
  operation: () => unknown,
  code: string = WORK_AREA_CAPABILITY_CONTRACT_INPUT_INVALID_CODE,
): void {
  assert.throws(operation, (error: unknown) => {
    assert.ok(error instanceof WorkAreaCapabilityContractError);
    assert.equal(error.code, code);
    return true;
  });
}

function workArea(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    projectId: "project-a",
    workAreaId: "area-frontend",
    name: "Frontend",
    status: "ACTIVE",
    version: 0,
    ...overrides,
  };
}

function standalone(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    projectId: "project-a",
    userId: "user-a",
    workAreaId: "area-frontend",
    version: 0,
    ...overrides,
  };
}

function capabilitySet(
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    projectId: "project-a",
    userId: "user-a",
    capabilitySetId: "set-frontend-backend",
    workAreas: [
      { projectId: "project-a", workAreaId: "area-frontend" },
      { projectId: "project-a", workAreaId: "area-backend" },
    ],
    version: 0,
    ...overrides,
  };
}

test("Work Area names are rows, so standard and future areas need no schema enum", () => {
  const workAreaModel = modelBlock(schema, "WorkArea");
  const projectModel = modelBlock(schema, "Project");

  assert.deepEqual(STANDARD_WORK_AREA_NAMES, [
    "Frontend",
    "Backend",
    "Database",
    "Infrastructure",
  ]);
  assert.deepEqual(WORK_AREA_STATUSES, ["ACTIVE", "DISABLED"]);
  assert.match(workAreaModel, /name\s+String/);
  assert.match(workAreaModel, /status\s+String/);
  assert.match(workAreaModel, /project\s+Project\s+@relation\("ProjectWorkAreas"/);
  assert.match(workAreaModel, /@@unique\(\[projectId, name\]\)/);
  assert.doesNotMatch(schema, /enum\s+WorkArea/);
  assert.match(projectModel, /workAreas\s+WorkArea\[\]/);

  const future = validateWorkArea(
    projectAContext,
    workArea({ workAreaId: "area-custom", name: "Test and Documentation" }),
  );
  assert.equal(future.name, "Test and Documentation");
  assert.equal(Object.isFrozen(future), true);
});

test("Work Area records accept only finite state and non-negative persisted Version", () => {
  for (const status of WORK_AREA_STATUSES) {
    assert.equal(validateWorkArea(projectAContext, workArea({ status })).status, status);
  }

  assert.equal(
    validateWorkArea(
      projectAContext,
      workArea({ version: MAX_PERSISTED_VERSION }),
    ).version,
    MAX_PERSISTED_VERSION,
  );
  expectContractError(() => validateWorkArea(projectAContext, workArea({ status: "UNKNOWN" })));
  expectContractError(() => validateWorkArea(projectAContext, workArea({ version: -1 })));
  expectContractError(() => validateWorkArea(projectAContext, workArea({ version: 0.5 })));
  expectContractError(() =>
    validateWorkArea(
      projectAContext,
      workArea({ roleKey: "PROJECT_ADMIN" }),
    ),
  );
});

test("standalone and combined capability records expose the same Project boundary", () => {
  const parsedStandalone = validateStandaloneCapability(
    projectAContext,
    standalone({
      workArea: {
        projectId: "project-a",
        workAreaId: "area-frontend",
      },
    }),
  );
  assert.equal(parsedStandalone.projectId, "project-a");
  assert.equal(parsedStandalone.userId, "user-a");
  assert.equal(parsedStandalone.workAreaId, "area-frontend");
  assert.deepEqual(parsedStandalone.workArea, {
    projectId: "project-a",
    workAreaId: "area-frontend",
  });
  assert.equal(Object.isFrozen(parsedStandalone.workArea), true);

  const parsedCombined = validateCapabilitySet(
    projectAContext,
    capabilitySet(),
  );
  assert.equal(parsedCombined.capabilitySetId, "set-frontend-backend");
  assert.deepEqual(
    parsedCombined.workAreas.map((reference) => reference.workAreaId),
    ["area-frontend", "area-backend"],
  );
  assert.equal(Object.isFrozen(parsedCombined.workAreas), true);

  const profile = validateCapabilityProfile(projectAContext, {
    projectId: "project-a",
    userId: "user-a",
    standalone: [standalone()],
    combined: [capabilitySet()],
  });
  assert.equal(profile.standalone.length, 1);
  assert.equal(profile.combined.length, 1);
  assert.equal(Object.isFrozen(profile), true);
});

test("D0 normalizes capability relations but leaves subset policy to D2", () => {
  const profile = validateCapabilityProfile(projectAContext, {
    projectId: "project-a",
    userId: "user-a",
    standalone: [standalone()],
    combined: [
      capabilitySet({
        workAreas: [
          { projectId: "project-a", workAreaId: "area-frontend" },
          { projectId: "project-a", workAreaId: "area-database" },
        ],
      }),
    ],
  });

  assert.equal(profile.combined[0]?.workAreas[1]?.workAreaId, "area-database");
});

test("cross-Project, mismatched, duplicate, and empty relations fail closed", () => {
  const crossProjectContext = createProjectContext("project-b");
  expectContractError(
    () => validateWorkArea(projectAContext, workArea({ projectId: "project-b" })),
    WORK_AREA_CAPABILITY_CONTRACT_PROJECT_SCOPE_VIOLATION_CODE,
  );
  expectContractError(
    () => validateCapabilitySet(projectAContext, capabilitySet({
      workAreas: [{ projectId: "project-b", workAreaId: "area-frontend" }],
    })),
    WORK_AREA_CAPABILITY_CONTRACT_PROJECT_SCOPE_VIOLATION_CODE,
  );
  expectContractError(
    () => validateWorkArea(crossProjectContext, workArea()),
    WORK_AREA_CAPABILITY_CONTRACT_PROJECT_SCOPE_VIOLATION_CODE,
  );
  expectContractError(() =>
    validateStandaloneCapability(
      projectAContext,
      standalone({
        workArea: {
          projectId: "project-a",
          workAreaId: "area-backend",
        },
      }),
    ),
  );
  expectContractError(() =>
    validateCapabilitySet(
      projectAContext,
      capabilitySet({
        workAreas: [
          { projectId: "project-a", workAreaId: "area-frontend" },
          { projectId: "project-a", workAreaId: "area-frontend" },
        ],
      }),
    ),
  );
  expectContractError(() =>
    validateCapabilitySet(projectAContext, capabilitySet({ workAreas: [] })),
  );
  expectContractError(() =>
    validateCapabilityProfile(projectAContext, {
      projectId: "project-a",
      userId: "user-a",
      standalone: [standalone({ userId: "user-b" })],
      combined: [],
    }),
  );

  const secretLikeProjectId = "project-secret-value";
  assert.throws(
    () => validateWorkArea(projectAContext, workArea({ projectId: secretLikeProjectId })),
    (error: unknown) => {
      assert.ok(error instanceof WorkAreaCapabilityContractError);
      assert.equal(error.message.includes(secretLikeProjectId), false);
      assert.equal(error.message.includes("project-a"), false);
      return true;
    },
  );
});

test("untrusted context, accessors, and extra Role fields are rejected", () => {
  expectContractError(
    () => validateWorkArea({ projectId: "project-a" }, workArea()),
    WORK_AREA_CAPABILITY_CONTRACT_PROJECT_SCOPE_VIOLATION_CODE,
  );

  const accessor = {} as Record<string, unknown>;
  Object.defineProperty(accessor, "projectId", {
    enumerable: true,
    get: () => "project-a",
  });
  for (const [field, value] of Object.entries(workArea())) {
    if (field !== "projectId") accessor[field] = value;
  }
  expectContractError(() => validateWorkArea(projectAContext, accessor));

  expectContractError(() =>
    validateCapabilityProfile(projectAContext, {
      projectId: "project-a",
      userId: "user-a",
      standalone: [],
      combined: [],
      roleKey: "PROJECT_ADMIN",
    }),
  );
  expectContractError(() =>
    validateCapabilitySet(projectAContext, {
      ...capabilitySet(),
      workAreas: [
        {
          projectId: "project-a",
          workAreaId: "area-frontend",
          roleKey: "PROJECT_ADMIN",
        },
      ],
    }),
  );

  const relation = assertWorkAreaRelation(
    projectAContext,
    "project-a",
    "area-frontend",
    { projectId: "project-a", workAreaId: "area-frontend" },
  );
  assert.deepEqual(relation, {
    projectId: "project-a",
    workAreaId: "area-frontend",
  });
});

test("schema and migration preserve relational Project/User boundaries without Role or defaults", () => {
  const standaloneModel = modelBlock(schema, "UserCapability");
  const combinedModel = modelBlock(schema, "CapabilitySet");
  const joinModel = modelBlock(schema, "CapabilitySetWorkArea");

  assert.match(standaloneModel, /membership\s+Membership\s+@relation\("MembershipUserCapabilities"/);
  assert.match(standaloneModel, /workArea\s+WorkArea\s+@relation\("WorkAreaUserCapabilities",\s+fields:\s+\[projectId, workAreaId\]/s);
  assert.match(combinedModel, /membership\s+Membership\s+@relation\("MembershipCapabilitySets"/);
  assert.match(joinModel, /capabilitySet\s+CapabilitySet\s+@relation\("CapabilitySetWorkAreas",\s+fields:\s+\[projectId, capabilitySetId\]/s);
  assert.match(joinModel, /workArea\s+WorkArea\s+@relation\("WorkAreaCapabilitySetWorkAreas",\s+fields:\s+\[projectId, workAreaId\]/s);

  for (const table of [
    "work_areas",
    "user_capabilities",
    "capability_sets",
    "capability_set_work_areas",
  ]) {
    assert.match(migration, new RegExp(`CREATE TABLE "${table}"`));
  }
  assert.match(migration, /work_areas_status_check/);
  assert.match(migration, /"status" IN \('ACTIVE', 'DISABLED'\)/);
  assert.match(migration, /work_areas_version_nonnegative/);
  assert.match(migration, /user_capabilities_project_id_user_id_fkey/);
  assert.match(migration, /user_capabilities_project_id_work_area_id_fkey/);
  assert.match(migration, /capability_set_work_areas_project_id_capability_set_id_fkey/);
  assert.match(migration, /capability_set_work_areas_project_id_work_area_id_fkey/);
  assert.doesNotMatch(migration, /ON DELETE CASCADE/);
  assert.doesNotMatch(migration, /role_key|project_roles/);
  assert.doesNotMatch(migration, /Frontend|Backend|Database|Infrastructure/);
});
