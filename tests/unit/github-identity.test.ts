import assert from "node:assert/strict";
import test from "node:test";
import type { PrismaClient } from "@prisma/client";

import { createGithubIdentityUpsert } from "../../src/auth/github-identity.js";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu;

type StoredUser = Readonly<{
  userId: string;
  githubNumericId: bigint;
  displayName: string | null;
  githubAccountName: string;
  version: number;
}>;

type UserUpsertArguments = Readonly<{
  where: Readonly<{ githubNumericId: bigint }>;
  create: Readonly<{
    userId: string;
    githubNumericId: bigint;
    displayName: null;
    githubAccountName: string;
    version: 0;
  }>;
  update: Readonly<{ githubAccountName: string }>;
  select: Readonly<{ userId: true }>;
}>;

class InMemoryUserClient {
  readonly rows = new Map<bigint, StoredUser>();
  readonly upsertCalls: UserUpsertArguments[] = [];

  readonly user = {
    upsert: async (
      arguments_: UserUpsertArguments,
    ): Promise<Readonly<{ userId: string }>> => {
      this.upsertCalls.push(arguments_);
      const existing = this.rows.get(arguments_.where.githubNumericId);
      if (existing === undefined) {
        const created: StoredUser = {
          userId: arguments_.create.userId,
          githubNumericId: arguments_.create.githubNumericId,
          displayName: arguments_.create.displayName,
          githubAccountName: arguments_.create.githubAccountName,
          version: arguments_.create.version,
        };
        this.rows.set(created.githubNumericId, created);
        return { userId: created.userId };
      }

      const updated: StoredUser = {
        ...existing,
        githubAccountName: arguments_.update.githubAccountName,
      };
      this.rows.set(updated.githubNumericId, updated);
      return { userId: updated.userId };
    },
  };

  asPrismaClient(): PrismaClient {
    return this as unknown as PrismaClient;
  }
}

test("creates a UUID-backed User with the approved initial values", async () => {
  const client = new InMemoryUserClient();
  const upsert = createGithubIdentityUpsert(client.asPrismaClient());

  const result = await upsert({
    githubNumericId: 42n,
    githubAccountName: "octocat",
  });

  assert.match(result.userId, UUID_PATTERN);
  assert.notEqual(result.userId, "42");
  assert.deepEqual(client.rows.get(42n), {
    userId: result.userId,
    githubNumericId: 42n,
    displayName: null,
    githubAccountName: "octocat",
    version: 0,
  });
  assert.deepEqual(client.upsertCalls[0], {
    where: { githubNumericId: 42n },
    create: {
      userId: result.userId,
      githubNumericId: 42n,
      githubAccountName: "octocat",
      displayName: null,
      version: 0,
    },
    update: { githubAccountName: "octocat" },
    select: { userId: true },
  });
});

test("reuses the User and synchronizes only githubAccountName", async () => {
  const client = new InMemoryUserClient();
  client.rows.set(42n, {
    userId: "2c9f0d89-31c6-4b9c-9367-f6f1f93bb8ad",
    githubNumericId: 42n,
    displayName: "Application display name",
    githubAccountName: "old-account",
    version: 7,
  });
  const upsert = createGithubIdentityUpsert(client.asPrismaClient());

  const result = await upsert({
    githubNumericId: 42n,
    githubAccountName: "new-account",
  });

  assert.equal(result.userId, "2c9f0d89-31c6-4b9c-9367-f6f1f93bb8ad");
  assert.deepEqual(client.rows.get(42n), {
    userId: "2c9f0d89-31c6-4b9c-9367-f6f1f93bb8ad",
    githubNumericId: 42n,
    displayName: "Application display name",
    githubAccountName: "new-account",
    version: 7,
  });
  assert.deepEqual(client.upsertCalls[0]?.update, {
    githubAccountName: "new-account",
  });
});

test("uses githubNumericId as the unique upsert key for repeated login", async () => {
  const client = new InMemoryUserClient();
  const upsert = createGithubIdentityUpsert(client.asPrismaClient());

  const first = await upsert({
    githubNumericId: 123n,
    githubAccountName: "first-account",
  });
  const second = await upsert({
    githubNumericId: 123n,
    githubAccountName: "second-account",
  });

  assert.equal(second.userId, first.userId);
  assert.equal(client.rows.size, 1);
  assert.deepEqual(client.upsertCalls.map((call) => call.where), [
    { githubNumericId: 123n },
    { githubNumericId: 123n },
  ]);
});
