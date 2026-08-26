import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
import { PrismaClient } from "@prisma/client";

import { createGithubIdentityUpsert } from "../../src/auth/github-identity.js";

const configuredDatabaseUrl = process.env.TEST_DATABASE_URL?.trim();
const localHosts = new Set(["localhost", "127.0.0.1", "::1"]);

function isDedicatedDatabaseUrl(value: string | undefined): value is string {
  if (value === undefined) {
    return false;
  }

  try {
    const parsed = new URL(value);
    return (
      ["postgres:", "postgresql:"].includes(parsed.protocol) &&
      localHosts.has(parsed.hostname) &&
      parsed.pathname.slice(1) === "awop_test"
    );
  } catch {
    return false;
  }
}

const integrationEnabled =
  process.env.RUN_DATABASE_INTEGRATION === "1" &&
  isDedicatedDatabaseUrl(configuredDatabaseUrl);

let prisma: PrismaClient | undefined;
let identitySequence = 0;

function database(): PrismaClient {
  if (prisma === undefined) {
    throw new Error("database integration is not enabled");
  }

  return prisma;
}

function nextGithubNumericId(): bigint {
  identitySequence += 1;
  return (
    BigInt(Date.now()) * 1_000_000n +
    BigInt(process.pid % 1000) * 1_000n +
    BigInt(identitySequence)
  );
}

before(async () => {
  if (!integrationEnabled) {
    return;
  }

  assert.ok(configuredDatabaseUrl);
  prisma = new PrismaClient({
    datasources: { db: { url: configuredDatabaseUrl } },
  });
  await prisma.$connect();
});

after(async () => {
  await prisma?.$disconnect();
});

test(
  "Prisma User upsert creates, reuses, and connects the same identity",
  { skip: !integrationEnabled },
  async () => {
    const client = database();
    const githubNumericId = nextGithubNumericId();
    const differentGithubNumericId = nextGithubNumericId();
    const userIds: string[] = [];
    const upsert = createGithubIdentityUpsert(client);

    try {
      const first = await upsert({
        githubNumericId,
        githubAccountName: "first-account",
      });
      userIds.push(first.userId);

      const created = await client.user.findUnique({
        where: { githubNumericId },
      });
      assert.ok(created);
      assert.equal(created.userId, first.userId);
      assert.equal(created.githubNumericId, githubNumericId);
      assert.equal(created.githubAccountName, "first-account");
      assert.equal(created.displayName, null);
      assert.equal(created.version, 0);

      const second = await upsert({
        githubNumericId,
        githubAccountName: "updated-account",
      });
      assert.equal(second.userId, first.userId);

      const updated = await client.user.findUnique({
        where: { githubNumericId },
      });
      assert.ok(updated);
      assert.equal(updated.userId, first.userId);
      assert.equal(updated.githubAccountName, "updated-account");
      assert.equal(updated.displayName, null);
      assert.equal(updated.version, 0);
      assert.equal(
        await client.user.count({ where: { githubNumericId } }),
        1,
      );

      const different = await upsert({
        githubNumericId: differentGithubNumericId,
        githubAccountName: "different-account",
      });
      userIds.push(different.userId);
      assert.notEqual(different.userId, first.userId);
      assert.equal(
        await client.user.count({
          where: { githubNumericId: differentGithubNumericId },
        }),
        1,
      );

      const currentGeneration = await client.restoreGeneration.findFirst({
        where: { isCurrent: true },
        select: { generation: true },
      });
      assert.ok(currentGeneration);

      const now = new Date();
      const applicationSessionId = randomUUID();
      await client.applicationSession.create({
        data: {
          applicationSessionId,
          materialDigest: `identity-adapter-${applicationSessionId}`,
          hmacEnvironment: "identity-adapter-test",
          hmacPurpose: "application-session",
          digestVersion: 1,
          userId: first.userId,
          restoreGeneration: currentGeneration.generation,
          status: "ACTIVE",
          issuedAt: now,
          lastActivityAt: now,
          idleExpiresAt: new Date(now.getTime() + 30 * 60 * 1000),
          absoluteExpiresAt: new Date(now.getTime() + 24 * 60 * 60 * 1000),
          version: 0,
        },
      });

      const session = await client.applicationSession.findUnique({
        where: { applicationSessionId },
        select: { userId: true },
      });
      assert.deepEqual(session, { userId: first.userId });
    } finally {
      await client.applicationSession.deleteMany({
        where: { userId: { in: userIds } },
      });
      await client.user.deleteMany({
        where: { userId: { in: userIds } },
      });
    }
  },
);
