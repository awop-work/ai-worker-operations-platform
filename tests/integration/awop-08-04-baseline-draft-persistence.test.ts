import assert from "node:assert/strict";
import test from "node:test";
import type { Prisma, PrismaClient } from "@prisma/client";

import {
  BASELINE_DRAFT_REPOSITORY_VERSION_CONFLICT_CODE,
  BaselineDraftRepositoryError,
  createBaselineDraftRepository,
} from "@/src/control-server/persistence/baseline-draft-repository.js";
import { createProjectContext } from "@/src/control-server/persistence/project-context.js";

const CREATED_AT = new Date("2026-09-03T00:00:00.000Z");
const context = createProjectContext("project-a");

type StoredDraft = Record<string, unknown>;
type StoredHistory = Record<string, unknown>;

class TransactionalDraftDatabase {
  readonly drafts = new Map<string, StoredDraft>();
  readonly histories: StoredHistory[] = [];
  readonly baselineDraft = {
    create: async (args: { data: StoredDraft }) => {
      const key = `${args.data.projectId}\u0000${args.data.baselineDraftId}`;
      if (this.drafts.has(key)) throw { code: "P2002" };
      const row = { ...args.data };
      this.drafts.set(key, row);
      return row;
    },
    findFirst: async (args: { where: { projectId: string; baselineDraftId: string } }) =>
      this.drafts.get(`${args.where.projectId}\u0000${args.where.baselineDraftId}`) ?? null,
    updateMany: async (args: { where: StoredDraft; data: StoredDraft }) => {
      const key = `${args.where.projectId}\u0000${args.where.baselineDraftId}`;
      const current = this.drafts.get(key);
      if (current === undefined || current.version !== args.where.version || current.status !== args.where.status) return { count: 0 };
      const nextVersion = Number(current.version) + 1;
      const next = { ...current, ...args.data, version: nextVersion };
      this.drafts.set(key, next);
      return { count: 1 };
    },
  };
  readonly baselineDraftHistory = {
    create: async (args: { data: StoredHistory }) => {
      const row = { ...args.data };
      this.histories.push(row);
      return row;
    },
    findMany: async () => this.histories.slice(),
  };
  async $transaction<T>(callback: (transaction: Prisma.TransactionClient) => Promise<T>): Promise<T> {
    return callback(this as unknown as Prisma.TransactionClient);
  }
  asPrismaClient(): PrismaClient { return this as unknown as PrismaClient; }
}

function input(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    projectContext: context,
    baselineDraftId: "draft-a",
    actorUserId: "member-a",
    ...overrides,
  };
}

test("Draft and every lifecycle change are persisted in the Project-scoped transaction", async () => {
  const database = new TransactionalDraftDatabase();
  const repository = createBaselineDraftRepository(database.asPrismaClient(), { idFactory: (() => { let n = 0; return () => `history-${++n}`; })(), now: () => CREATED_AT });

  const created = await repository.create(input({ content: { displayName: "Initial" }, reason: "Analyzer result" }));
  const edited = await repository.edit(input({ expectedVersion: 0, content: { displayName: "Renamed" }, reason: "Name correction" }));
  const submitted = await repository.submit(input({ expectedVersion: 1 }));
  const confirmed = await repository.confirm(input({ expectedVersion: 2 }));

  assert.equal(created.draft.status, "DRAFT");
  assert.equal(edited.draft.version, 1);
  assert.equal(submitted.draft.status, "SUBMITTED");
  assert.equal(confirmed.draft.status, "CONFIRMED");
  assert.equal(confirmed.draft.confirmedByUserId, "member-a");
  assert.equal(database.histories.length, 4);
  assert.deepEqual(database.histories.map((row) => row.action), ["CREATED", "EDITED", "SUBMITTED", "CONFIRMED"]);
  assert.deepEqual(database.histories.map((row) => row.draftVersion), [0, 1, 2, 3]);
  assert.equal(database.drafts.size, 1);
});

test("Concurrent edits use the database version predicate and reject the stale writer", async () => {
  const database = new TransactionalDraftDatabase();
  const repository = createBaselineDraftRepository(database.asPrismaClient(), { idFactory: (() => { let n = 0; return () => `history-${++n}`; })(), now: () => CREATED_AT });
  await repository.create(input({ content: { displayName: "Initial" } }));

  const first = await repository.edit(input({ expectedVersion: 0, content: { displayName: "First" } }));
  assert.equal(first.draft.version, 1);
  await assert.rejects(
    repository.edit(input({ expectedVersion: 0, content: { displayName: "Stale" } })),
    (error: unknown) => error instanceof BaselineDraftRepositoryError && error.code === BASELINE_DRAFT_REPOSITORY_VERSION_CONFLICT_CODE,
  );
  assert.deepEqual((await repository.read({ projectContext: context, baselineDraftId: "draft-a" }))?.content, { displayName: "First" });
  assert.equal((await repository.history({ projectContext: context, baselineDraftId: "draft-a" })).length, 2);
});
