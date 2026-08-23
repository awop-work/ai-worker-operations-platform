import assert from "node:assert/strict";
import test from "node:test";

import {
  VERSION_GUARD_CONFLICT_CODE,
  updateWithExpectedVersion,
  VersionGuardInvariantError,
  type VersionGuardExecutor,
  type VersionGuardMutation,
} from "../../src/control-server/persistence/version-guard.js";

type ProjectState = {
  id: string;
  version: number;
  name: string;
  updatedAt: Date;
};

function createProjectStore(initialVersion = 0): {
  state: ProjectState;
  mutations: VersionGuardMutation[];
  execute: VersionGuardExecutor;
} {
  const state: ProjectState = {
    id: "project-a",
    version: initialVersion,
    name: "before",
    updatedAt: new Date("2026-01-01T00:00:00.000Z"),
  };
  const mutations: VersionGuardMutation[] = [];

  const execute: VersionGuardExecutor = async (mutation) => {
    mutations.push(mutation);

    if (mutation.where.id !== state.id || mutation.where.version !== state.version) {
      return 0;
    }

    const name = mutation.data.name;
    if (typeof name !== "string") {
      throw new Error("test mutation must contain a project name");
    }

    assert.deepEqual(mutation.data.version, { increment: 1 });
    const updatedAt = mutation.data.updatedAt;
    assert.ok(updatedAt instanceof Date);

    state.name = name;
    state.version += 1;
    state.updatedAt = updatedAt;
    return 1;
  };

  return { state, mutations, execute };
}

test("the common entry allows one winner for concurrent equal-version updates", async () => {
  const store = createProjectStore();
  const updatedAt = new Date("2026-01-02T00:00:00.000Z");

  const results = await Promise.all([
    updateWithExpectedVersion(store.execute, {
      where: { id: store.state.id },
      expectedVersion: 0,
      data: { name: "first" },
      updatedAt,
    }),
    updateWithExpectedVersion(store.execute, {
      where: { id: store.state.id },
      expectedVersion: 0,
      data: { name: "second" },
      updatedAt,
    }),
  ]);

  assert.equal(results.filter((result) => result.status === "updated").length, 1);
  assert.equal(results.filter((result) => result.status === "rejected").length, 1);
  assert.equal(store.state.version, 1);
  assert.equal(store.mutations.length, 2);
  assert.equal(store.mutations[0]?.where.version, 0);
  assert.equal(store.mutations[1]?.where.version, 0);
});

test("stale, future, and missing records share a side-effect-free conflict result", async () => {
  const store = createProjectStore(1);
  const before = structuredClone(store.state);

  const [stale, future, missing] = await Promise.all([
    updateWithExpectedVersion(store.execute, {
      where: { id: store.state.id },
      expectedVersion: 0,
      data: { name: "stale" },
    }),
    updateWithExpectedVersion(store.execute, {
      where: { id: store.state.id },
      expectedVersion: 2,
      data: { name: "future" },
    }),
    updateWithExpectedVersion(store.execute, {
      where: { id: "other-project" },
      expectedVersion: 1,
      data: { name: "missing" },
    }),
  ]);

  const expectedConflict = {
    status: "rejected" as const,
    code: VERSION_GUARD_CONFLICT_CODE,
  };
  assert.deepEqual(stale, expectedConflict);
  assert.deepEqual(future, expectedConflict);
  assert.deepEqual(missing, expectedConflict);
  assert.deepEqual(store.state, before);
  assert.equal(JSON.stringify(expectedConflict).includes("project"), false);
});

test("only a successful update receives the version increment and timestamp", async () => {
  const store = createProjectStore();
  const updatedAt = new Date("2026-01-03T00:00:00.000Z");

  const result = await updateWithExpectedVersion(store.execute, {
    where: { id: store.state.id },
    expectedVersion: 0,
    data: { name: "after" },
    updatedAt,
  });

  assert.deepEqual(result, {
    status: "updated",
    version: 1,
    updatedAt,
  });
  assert.equal(store.state.version, 1);
  assert.equal(store.state.updatedAt, updatedAt);
  assert.equal(store.state.name, "after");
});

test("the guard owns version and updatedAt fields and validates its scope", async () => {
  const store = createProjectStore();

  await assert.rejects(
    updateWithExpectedVersion(store.execute, {
      where: { id: store.state.id },
      expectedVersion: 0,
      data: { name: "invalid", version: 99 },
    }),
    TypeError,
  );
  await assert.rejects(
    updateWithExpectedVersion(store.execute, {
      where: {},
      expectedVersion: 0,
      data: { name: "invalid" },
    }),
    TypeError,
  );
  assert.equal(store.mutations.length, 0);
});

test("an unexpected affected-row count fails closed", async () => {
  const execute: VersionGuardExecutor = async () => 2;

  await assert.rejects(
    updateWithExpectedVersion(execute, {
      where: { id: "project-a" },
      expectedVersion: 0,
      data: { name: "invalid" },
    }),
    (error: unknown) => {
      assert.ok(error instanceof VersionGuardInvariantError);
      assert.equal(error.code, "VERSION_GUARD_INVARIANT");
      return true;
    },
  );
});
