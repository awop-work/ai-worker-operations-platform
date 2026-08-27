import assert from "node:assert/strict";
import { after, before, test } from "node:test";

import {
  classifyDatabaseError,
  connectDatabase,
  createConfigurationError,
  DATABASE_CONFIGURATION_ERROR_CODE,
  DATABASE_CONFIGURATION_ERROR_MESSAGE,
  DATABASE_OPERATION_ERROR_MESSAGE,
  disconnectDatabase,
  integrationOptIn,
  database,
  SafeConfigurationError,
  SafeDatabaseError,
} from "./awop-08-01-map-integrity/database.js";
import {
  assertDomainInputsBeforePersistence,
  assertMigrationAndVersionZero,
  assertPersistedMapGraph,
} from "./awop-08-01-map-integrity/assertions.js";
import { assertNegativeCases } from "./awop-08-01-map-integrity/negative-cases.js";
import {
  cleanupFixtures,
  createFixtures,
  insertBaseFixtures,
  insertMapFixtures,
} from "./awop-08-01-map-integrity/fixtures.js";

test("database rejection normalization is fail-closed and safe", () => {
  assert.equal(
    classifyDatabaseError({ code: "P2010", meta: { code: "23503", message: "sensitive" } }),
    "POSTGRES_23503",
  );
  assert.equal(
    classifyDatabaseError({ code: "P2010", meta: { code: "23514", message: "sensitive" } }),
    "POSTGRES_23514",
  );
  assert.equal(
    classifyDatabaseError({ code: "P2010", meta: { code: "42P01", message: "sensitive" } }),
    "DATABASE_MIGRATION_MISSING",
  );
  assert.equal(
    classifyDatabaseError({ code: "P2010", meta: { code: "42601", message: "sensitive" } }),
    "DATABASE_SQL_SYNTAX",
  );
  assert.equal(
    classifyDatabaseError({ code: "P2010", meta: { code: "23505", message: "sensitive" } }),
    "DATABASE_UNEXPECTED",
  );
  assert.equal(classifyDatabaseError({ code: "P1001" }), "DATABASE_CONNECTION_FAILED");
  assert.equal(classifyDatabaseError({ code: "P2003" }), "PRISMA_P2003");
  assert.equal(classifyDatabaseError({ code: "P2004" }), "PRISMA_P2004");
  assert.equal(classifyDatabaseError({ code: "P2014" }), "PRISMA_P2014");
  assert.equal(classifyDatabaseError(new Error("sensitive")), "DATABASE_UNEXPECTED");

  const safeError = new SafeDatabaseError("POSTGRES_23503");
  assert.equal(safeError.message, DATABASE_OPERATION_ERROR_MESSAGE);
  assert.equal(safeError.message.includes("sensitive"), false);
});

test("unsafe opt-in database targets produce a fixed configuration error", () => {
  const invalidValues: readonly (string | undefined)[] = [
    undefined,
    "not-a-url",
    "mysql://127.0.0.1/awop_test",
    "postgresql://example.invalid/awop_test",
    "postgresql://127.0.0.1/other",
  ];

  for (const value of invalidValues) {
    const error = createConfigurationError(value);
    assert.ok(error instanceof SafeConfigurationError);
    assert.equal(error.code, DATABASE_CONFIGURATION_ERROR_CODE);
    assert.equal(error.message, DATABASE_CONFIGURATION_ERROR_MESSAGE);
  }

  assert.equal(createConfigurationError("postgresql://127.0.0.1/awop_test"), undefined);
});

before(connectDatabase);
after(disconnectDatabase);

test(
  "C0 migration and C1 validators enforce Project-scoped Map integrity",
  { skip: !integrationOptIn },
  async () => {
    const fixtures = createFixtures();
    try {
      await insertBaseFixtures(database(), fixtures);
      assertDomainInputsBeforePersistence(fixtures);
      await insertMapFixtures(database(), fixtures);
      await assertMigrationAndVersionZero(database(), fixtures);
      await assertPersistedMapGraph(database(), fixtures);
      await assertNegativeCases(database(), fixtures);
    } finally {
      await cleanupFixtures(database(), fixtures.prefix);
    }
  },
);
