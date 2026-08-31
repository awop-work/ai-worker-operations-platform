import assert from "node:assert/strict";
import test from "node:test";

import {
  CONFIRMATION_CODE_TTL_MS,
  deriveConfirmationCodeDigest,
  type ConfirmationCodeRecord,
} from "@/src/control-server/confirmation-code/confirmation-code-contract.js";
import {
  CONFIRMATION_CODE_AUDIT_SUBJECT,
  CONFIRMATION_CODE_LIFECYCLE_INVARIANT_VIOLATION_CODE,
  ConfirmationCodeLifecycle,
  ConfirmationCodeLifecycleError,
} from "@/src/control-server/confirmation-code/confirmation-code-lifecycle.js";
import type {
  ConfirmationCodeRepositoryPort,
} from "@/src/control-server/persistence/confirmation-code-repository.js";
import {
  createProjectContext,
  requireProjectContext,
} from "@/src/control-server/persistence/project-context.js";

const BASE_TIME = Date.parse("2026-08-31T00:00:00.000Z");
const PROJECT_CONTEXT = createProjectContext("project-a");
const INPUT_BASE = {
  projectContext: PROJECT_CONTEXT,
  inviteId: "invite-1",
  canonicalEmail: "Invitee@Example.test",
  userId: "user-1",
  hmacEnvironment: "test",
  restoreGeneration: 1n,
} as const;

const keyResolver = {
  currentVersion: () => 1,
  versions: () => [1],
  resolve: () => new Uint8Array(32).fill(7),
};

function createClock(): { now: () => Date; advance: (milliseconds: number) => void } {
  let timestamp = BASE_TIME;
  return {
    now: () => new Date(timestamp),
    advance: (milliseconds) => {
      timestamp += milliseconds;
    },
  };
}

function cloneRecord(record: ConfirmationCodeRecord): ConfirmationCodeRecord {
  return Object.freeze({
    ...record,
    issuedAt: new Date(record.issuedAt.getTime()),
    expiresAt: new Date(record.expiresAt.getTime()),
    consumedAt:
      record.consumedAt === null ? null : new Date(record.consumedAt.getTime()),
    createdAt: new Date(record.createdAt.getTime()),
    updatedAt: new Date(record.updatedAt.getTime()),
  });
}

class MemoryConfirmationCodeRepository implements ConfirmationCodeRepositoryPort {
  readonly records = new Map<string, ConfirmationCodeRecord>();
  readonly calls: string[] = [];
  failNextIssue = false;
  transactionCalls = 0;
  private nextId = 1;

  constructor(private readonly now: () => Date) {}

  async issue(input: Parameters<ConfirmationCodeRepositoryPort["issue"]>[0]) {
    this.calls.push("issue");
    if (this.failNextIssue) {
      this.failNextIssue = false;
      throw new Error("simulated replacement issuance failure");
    }
    const timestamp = this.now();
    const projectId = requireProjectContext(input.projectContext).projectId;
    const record: ConfirmationCodeRecord = Object.freeze({
      confirmationCodeId: `confirmation-${this.nextId++}`,
      projectId,
      inviteId: String(input.inviteId),
      canonicalEmail: String(input.canonicalEmail).toLowerCase(),
      userId: String(input.userId),
      generation: Number(input.generation),
      materialDigest: String(input.materialDigest),
      hmacEnvironment: String(input.hmacEnvironment),
      hmacPurpose: "confirmation-code",
      digestVersion: 1,
      restoreGeneration: BigInt(input.restoreGeneration),
      status: "PENDING",
      attemptCount: 0,
      issuedAt: timestamp,
      expiresAt: new Date(timestamp.getTime() + CONFIRMATION_CODE_TTL_MS),
      consumedAt: null,
      version: 0,
      createdAt: timestamp,
      updatedAt: timestamp,
    });
    this.records.set(record.confirmationCodeId, record);
    return cloneRecord(record);
  }

  async create(input: Parameters<ConfirmationCodeRepositoryPort["create"]>[0]) {
    return this.issue(input);
  }

  async withTransaction<T>(
    operation: (
      repository: ConfirmationCodeRepositoryPort,
    ) => Promise<T>,
  ): Promise<T> {
    this.transactionCalls += 1;
    const snapshot = new Map<string, ConfirmationCodeRecord>();
    for (const [key, record] of this.records) {
      snapshot.set(key, cloneRecord(record));
    }
    const nextId = this.nextId;
    try {
      return await operation(this);
    } catch (error: unknown) {
      this.records.clear();
      for (const [key, record] of snapshot) {
        this.records.set(key, record);
      }
      this.nextId = nextId;
      throw error;
    }
  }

  async read(input: Parameters<ConfirmationCodeRepositoryPort["read"]>[0]) {
    const id = String(input.confirmationCodeId);
    const record = [...this.records.values()].find(
      (candidate) => candidate.confirmationCodeId === id,
    );
    return record === undefined ? null : cloneRecord(record);
  }

  async findByGeneration(
    input: Parameters<ConfirmationCodeRepositoryPort["findByGeneration"]>[0],
  ) {
    const generation = Number(input.generation);
    const record = [...this.records.values()].find(
      (candidate) =>
        candidate.inviteId === String(input.inviteId) &&
        candidate.generation === generation,
    );
    return record === undefined ? null : cloneRecord(record);
  }

  async findLatest(
    input: Parameters<ConfirmationCodeRepositoryPort["findLatest"]>[0],
  ) {
    this.calls.push("findLatest");
    const records = [...this.records.values()].filter(
      (candidate) => candidate.inviteId === String(input.inviteId),
    );
    const record = records.sort((left, right) => right.generation - left.generation)[0];
    return record === undefined ? null : cloneRecord(record);
  }

  async findByDigest(
    input: Parameters<ConfirmationCodeRepositoryPort["findByDigest"]>[0],
  ) {
    const record = [...this.records.values()].find(
      (candidate) => candidate.materialDigest === String(input.materialDigest),
    );
    return record === undefined ? null : cloneRecord(record);
  }

  async consume(
    input: Parameters<ConfirmationCodeRepositoryPort["consume"]>[0],
  ) {
    this.calls.push("consume");
    const current = this.records.get(String(input.confirmationCodeId));
    if (
      current === undefined ||
      current.status !== "PENDING" ||
      current.version !== Number(input.expectedVersion) ||
      current.materialDigest !== String(input.materialDigest) ||
      current.canonicalEmail !== String(input.canonicalEmail).toLowerCase() ||
      current.expiresAt.getTime() <= this.now().getTime()
    ) {
      return null;
    }
    const updated = Object.freeze({
      ...current,
      status: "CONSUMED" as const,
      attemptCount: current.attemptCount + 1,
      consumedAt: this.now(),
      version: current.version + 1,
      updatedAt: this.now(),
    });
    this.records.set(updated.confirmationCodeId, updated);
    return cloneRecord(updated);
  }

  async recordFailedAttempt(
    input: Parameters<ConfirmationCodeRepositoryPort["recordFailedAttempt"]>[0],
  ) {
    this.calls.push("recordFailedAttempt");
    const current = this.records.get(String(input.confirmationCodeId));
    if (
      current === undefined ||
      current.status !== "PENDING" ||
      current.version !== Number(input.expectedVersion) ||
      current.materialDigest !== String(input.materialDigest) ||
      current.expiresAt.getTime() <= this.now().getTime()
    ) {
      return null;
    }
    const attemptCount = current.attemptCount + 1;
    const updated = Object.freeze({
      ...current,
      status: attemptCount === 5 ? ("EXHAUSTED" as const) : ("PENDING" as const),
      attemptCount,
      version: current.version + 1,
      updatedAt: this.now(),
    });
    this.records.set(updated.confirmationCodeId, updated);
    return cloneRecord(updated);
  }

  async revoke(
    input: Parameters<ConfirmationCodeRepositoryPort["revoke"]>[0],
  ) {
    this.calls.push("revoke");
    return this.transition(input, "REVOKED");
  }

  async expire(
    input: Parameters<ConfirmationCodeRepositoryPort["expire"]>[0],
  ) {
    this.calls.push("expire");
    return this.transition(input, "EXPIRED");
  }

  private async transition(
    input: Parameters<ConfirmationCodeRepositoryPort["revoke"]>[0],
    status: "REVOKED" | "EXPIRED",
  ) {
    const current = this.records.get(String(input.confirmationCodeId));
    if (
      current === undefined ||
      current.status !== "PENDING" ||
      current.version !== Number(input.expectedVersion) ||
      (status === "EXPIRED" && current.expiresAt.getTime() > this.now().getTime())
    ) {
      return null;
    }
    const updated = Object.freeze({
      ...current,
      status,
      version: current.version + 1,
      updatedAt: this.now(),
    });
    this.records.set(updated.confirmationCodeId, updated);
    return cloneRecord(updated);
  }
}

function lifecycle(
  repository: MemoryConfirmationCodeRepository,
  clock: ReturnType<typeof createClock>,
): ConfirmationCodeLifecycle {
  return new ConfirmationCodeLifecycle(repository, {
    now: clock.now,
    randomBytesSource: () => new Uint8Array(12).fill(9),
  });
}

function issueInput() {
  return { ...INPUT_BASE, keyResolver };
}

function verifyInput(code: unknown) {
  return { ...issueInput(), code };
}

test("issue separates the returned opaque code from persisted digest and emits bounded audit intent", async () => {
  const clock = createClock();
  const repository = new MemoryConfirmationCodeRepository(clock.now);
  const result = await lifecycle(repository, clock).issue(issueInput());

  assert.equal(result.outcome, "ISSUED");
  if (result.outcome !== "ISSUED") return;
  assert.match(result.code, /^[0-9A-HJKMNP-TV-Z]{12}$/u);
  assert.notEqual(result.code, result.record.materialDigest);
  assert.deepEqual(result.auditIntent, {
    subject: CONFIRMATION_CODE_AUDIT_SUBJECT,
    event: "ISSUED",
  });
  assert.equal(JSON.stringify(result.auditIntent).includes(result.code), false);
  assert.equal(JSON.stringify(result.auditIntent).includes("Invitee"), false);
  assert.equal(JSON.stringify(result.auditIntent).includes("project-a"), false);
});

test("reissue revokes the previous generation immediately and stops after three reissues", async () => {
  const clock = createClock();
  const repository = new MemoryConfirmationCodeRepository(clock.now);
  const service = lifecycle(repository, clock);
  const first = await service.issue(issueInput());
  assert.equal(first.outcome, "ISSUED");

  for (let generation = 2; generation <= 4; generation += 1) {
    const next = await service.reissue(issueInput());
    assert.equal(next.outcome, "REISSUED");
    if (next.outcome === "REISSUED") {
      assert.equal(next.record.generation, generation);
      assert.equal(next.auditIntent.event, "REISSUED");
    }
    const previous = await repository.findByGeneration({
      projectContext: PROJECT_CONTEXT,
      inviteId: "invite-1",
      generation: generation - 1,
    });
    assert.equal(previous?.status, "REVOKED");
  }

  const rejected = await service.reissue(issueInput());
  assert.equal(rejected.outcome, "REJECTED");
  assert.equal(repository.calls.filter((call) => call === "issue").length, 4);
});

test("reissue rolls back the previous generation when replacement issuance fails", async () => {
  const clock = createClock();
  const repository = new MemoryConfirmationCodeRepository(clock.now);
  const service = lifecycle(repository, clock);
  const first = await service.issue(issueInput());
  assert.equal(first.outcome, "ISSUED");
  if (first.outcome !== "ISSUED") return;

  repository.failNextIssue = true;
  await assert.rejects(
    () => service.reissue(issueInput()),
    (error: unknown) => {
      assert.ok(error instanceof ConfirmationCodeLifecycleError);
      assert.equal(
        error.code,
        "CONFIRMATION_CODE_LIFECYCLE_STORE_UNAVAILABLE",
      );
      assert.equal(error.message.includes("simulated"), false);
      return true;
    },
  );

  const restored = await repository.findByGeneration({
    projectContext: PROJECT_CONTEXT,
    inviteId: "invite-1",
    generation: 1,
  });
  assert.equal(restored?.status, "PENDING");
  assert.equal(restored?.version, 0);
  assert.equal(
    await repository.findByGeneration({
      projectContext: PROJECT_CONTEXT,
      inviteId: "invite-1",
      generation: 2,
    }),
    null,
  );
  assert.equal(repository.transactionCalls, 1);
});

test("reissue fails closed when the repository cannot provide a transaction", async () => {
  const clock = createClock();
  const repository = new MemoryConfirmationCodeRepository(clock.now);
  const service = lifecycle(repository, clock);
  const first = await service.issue(issueInput());
  assert.equal(first.outcome, "ISSUED");

  Object.defineProperty(repository, "withTransaction", { value: undefined });

  await assert.rejects(
    () => service.reissue(issueInput()),
    (error: unknown) => {
      assert.ok(error instanceof ConfirmationCodeLifecycleError);
      assert.equal(
        error.code,
        "CONFIRMATION_CODE_LIFECYCLE_STORE_UNAVAILABLE",
      );
      assert.equal(error.message.includes("invite-1"), false);
      return true;
    },
  );

  const current = await repository.findByGeneration({
    projectContext: PROJECT_CONTEXT,
    inviteId: "invite-1",
    generation: 1,
  });
  assert.equal(current?.status, "PENDING");
  assert.equal(current?.version, 0);
  assert.equal(repository.transactionCalls, 0);
  assert.deepEqual(repository.calls, ["findLatest", "issue"]);
});

test("verification honors the strict expiry boundary, identity binding, and one-time consume", async () => {
  const clock = createClock();
  const repository = new MemoryConfirmationCodeRepository(clock.now);
  const service = lifecycle(repository, clock);
  const issued = await service.issue(issueInput());
  assert.equal(issued.outcome, "ISSUED");
  if (issued.outcome !== "ISSUED") return;

  clock.advance(CONFIRMATION_CODE_TTL_MS - 1);
  const consumed = await service.verify(verifyInput(issued.code));
  assert.equal(consumed.outcome, "CONSUMED");
  if (consumed.outcome === "CONSUMED") {
    assert.equal(consumed.record.attemptCount, 1);
    assert.equal(consumed.auditIntent.event, "CONSUMED");
  }

  const replay = await service.verify(verifyInput(issued.code));
  assert.equal(replay.outcome, "REJECTED");

  const otherIdentity = await service.verify({
    ...verifyInput(issued.code),
    userId: "user-2",
  });
  assert.equal(otherIdentity.outcome, "REJECTED");

  const expiredClock = createClock();
  const expiredRepository = new MemoryConfirmationCodeRepository(expiredClock.now);
  const expiredService = lifecycle(expiredRepository, expiredClock);
  const expiredIssued = await expiredService.issue(issueInput());
  assert.equal(expiredIssued.outcome, "ISSUED");
  if (expiredIssued.outcome !== "ISSUED") return;
  expiredClock.advance(CONFIRMATION_CODE_TTL_MS);
  const expired = await expiredService.verify(verifyInput(expiredIssued.code));
  assert.equal(expired.outcome, "REJECTED");
  assert.equal(expiredRepository.calls.includes("expire"), true);
});

test("wrong codes consume five attempts, while a correct fifth attempt still succeeds", async () => {
  const clock = createClock();
  const repository = new MemoryConfirmationCodeRepository(clock.now);
  const service = lifecycle(repository, clock);
  const issued = await service.issue(issueInput());
  assert.equal(issued.outcome, "ISSUED");
  if (issued.outcome !== "ISSUED") return;

  for (let attempt = 1; attempt <= 4; attempt += 1) {
    const rejected = await service.verify(verifyInput("000000000000"));
    assert.equal(rejected.outcome, "REJECTED");
  }
  const correct = await service.verify(verifyInput(issued.code));
  assert.equal(correct.outcome, "CONSUMED");
  if (correct.outcome === "CONSUMED") assert.equal(correct.record.attemptCount, 5);

  const exhaustedClock = createClock();
  const exhaustedRepository = new MemoryConfirmationCodeRepository(exhaustedClock.now);
  const exhaustedService = lifecycle(exhaustedRepository, exhaustedClock);
  const exhaustedIssued = await exhaustedService.issue(issueInput());
  assert.equal(exhaustedIssued.outcome, "ISSUED");
  if (exhaustedIssued.outcome !== "ISSUED") return;
  for (let attempt = 1; attempt <= 5; attempt += 1) {
    const rejected = await exhaustedService.verify(verifyInput("000000000000"));
    assert.equal(rejected.outcome, attempt === 5 ? "EXHAUSTED" : "REJECTED");
  }
});

test("same input has one concurrent consume winner", async () => {
  const clock = createClock();
  const repository = new MemoryConfirmationCodeRepository(clock.now);
  const service = lifecycle(repository, clock);
  const issued = await service.issue(issueInput());
  assert.equal(issued.outcome, "ISSUED");
  if (issued.outcome !== "ISSUED") return;

  const results = await Promise.all([
    service.verify(verifyInput(issued.code)),
    service.verify(verifyInput(issued.code)),
  ]);
  assert.equal(results.filter((result) => result.outcome === "CONSUMED").length, 1);
  assert.equal(results.filter((result) => result.outcome === "REJECTED").length, 1);
});

test("malformed input fails without echoing raw values", async () => {
  const clock = createClock();
  const repository = new MemoryConfirmationCodeRepository(clock.now);
  const service = lifecycle(repository, clock);
  await assert.rejects(
    () => service.verify({ ...verifyInput("not-a-code"), code: "secret-code-value" }),
    (error: unknown) => {
      assert.ok(error instanceof ConfirmationCodeLifecycleError);
      assert.equal(error.code, "CONFIRMATION_CODE_LIFECYCLE_INPUT_INVALID");
      assert.equal(error.message.includes("secret-code-value"), false);
      assert.equal(error.message.includes(CONFIRMATION_CODE_LIFECYCLE_INVARIANT_VIOLATION_CODE), false);
      return true;
    },
  );
});

test("digest context stays bound to the generation used by the record", async () => {
  const clock = createClock();
  const repository = new MemoryConfirmationCodeRepository(clock.now);
  const service = lifecycle(repository, clock);
  const issued = await service.issue(issueInput());
  assert.equal(issued.outcome, "ISSUED");
  if (issued.outcome !== "ISSUED") return;
  const wrongGenerationDigest = deriveConfirmationCodeDigest({
    code: issued.code,
    context: {
      projectId: "project-a",
      inviteId: "invite-1",
      canonicalEmail: "invitee@example.test",
      userId: "user-1",
      generation: 2,
    },
    environment: "test",
    keyResolver,
  });
  assert.notEqual(wrongGenerationDigest, issued.record.materialDigest);
  const result = await service.verify(verifyInput(issued.code));
  assert.equal(result.outcome, "CONSUMED");
});
