import { randomUUID } from "node:crypto";
import type { PrismaClient } from "@prisma/client";

export type GithubIdentityUpsertInput = Readonly<{
  githubNumericId: bigint;
  githubAccountName: string;
}>;

export type GithubIdentityUpsert = (
  input: GithubIdentityUpsertInput,
) => Promise<Readonly<{ userId: string }>>;

export function createGithubIdentityUpsert(
  prisma: PrismaClient,
): GithubIdentityUpsert {
  return async (input) => {
    const user = await prisma.user.upsert({
      where: {
        githubNumericId: input.githubNumericId,
      },
      create: {
        userId: randomUUID(),
        githubNumericId: input.githubNumericId,
        githubAccountName: input.githubAccountName,
        displayName: null,
        version: 0,
      },
      update: {
        githubAccountName: input.githubAccountName,
      },
      select: {
        userId: true,
      },
    });

    return Object.freeze({ userId: user.userId });
  };
}
