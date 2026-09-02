import assert from "node:assert/strict";
import test from "node:test";

import {
  RUNNER_AVAILABILITY_INITIAL_STATE,
  RUNNER_AVAILABILITY_STALE_COMMAND_CODE,
  RUNNER_AVAILABILITY_UNAUTHORIZED_CODE,
  RunnerAvailabilityError,
  createRunnerAvailability,
  createRunnerAvailabilityCommand,
  createRunnerDisplayMetadata,
  parseRunnerAvailabilityCommand,
  parseRunnerDisplayMetadata,
} from "@/src/local-runner/runner-availability.js";

const METADATA = Object.freeze({
  runnerId: "runner-availability-unit",
  runnerName: "Personal Mac",
  ownerUserId: "owner-availability-unit",
  ownerDisplayName: "Runner Owner",
});

function command(
  expectedVersion: number,
  overrides: Readonly<Record<string, unknown>> = {},
): Record<string, unknown> {
  return {
    commandId: "availability-command-1",
    runnerId: METADATA.runnerId,
    actorUserId: METADATA.ownerUserId,
    expectedVersion,
    toStatus: "AVAILABLE",
    ...overrides,
  };
}

test("a new Runner and every explicit start begin PAUSED", () => {
  const availability = createRunnerAvailability(METADATA);

  assert.deepEqual(availability.snapshot(), {
    runnerId: METADATA.runnerId,
    status: RUNNER_AVAILABILITY_INITIAL_STATE,
    version: 0,
    taskReceiptAllowed: false,
  });
  assert.equal(availability.isTaskReceiptAllowed(), false);

  const available = availability.applyCommand(command(0));
  assert.deepEqual(available, {
    outcome: "APPLIED",
    commandId: "availability-command-1",
    runnerId: METADATA.runnerId,
    status: "AVAILABLE",
    version: 1,
    taskReceiptAllowed: true,
  });
  assert.equal(availability.isTaskReceiptAllowed(), true);

  const restarted = availability.resetForRunnerStart();
  assert.deepEqual(restarted, {
    runnerId: METADATA.runnerId,
    status: "PAUSED",
    version: 2,
    taskReceiptAllowed: false,
  });
  assert.equal(availability.isTaskReceiptAllowed(), false);

  const paused = availability.applyCommand({
    ...command(2),
    commandId: "availability-command-2",
    toStatus: "PAUSED",
  });
  assert.equal(paused.status, "PAUSED");
  assert.equal(paused.taskReceiptAllowed, false);
});

test("only the registered Owner can change availability", () => {
  const availability = createRunnerAvailability(METADATA);
  const before = availability.snapshot();

  assert.throws(
    () => availability.applyCommand(command(0, { actorUserId: "other-user" })),
    (error: unknown) => {
      assert.ok(error instanceof RunnerAvailabilityError);
      assert.equal(error.code, RUNNER_AVAILABILITY_UNAUTHORIZED_CODE);
      assert.equal(error.message.includes("other-user"), false);
      return true;
    },
  );
  assert.deepEqual(availability.snapshot(), before);

  assert.throws(
    () => availability.applyCommand(command(0, { runnerId: "other-runner" })),
    (error: unknown) =>
      error instanceof RunnerAvailabilityError &&
      error.code === RUNNER_AVAILABILITY_UNAUTHORIZED_CODE,
  );
  assert.deepEqual(availability.snapshot(), before);
});

test("stale and future commands are rejected without changing state", () => {
  const availability = createRunnerAvailability(METADATA);
  const first = createRunnerAvailabilityCommand({
    commandId: "availability-command-1",
    runnerId: METADATA.runnerId,
    actorUserId: METADATA.ownerUserId,
    expectedVersion: 0,
    toStatus: "AVAILABLE",
  });
  availability.applyCommand(first);
  const beforeStale = availability.snapshot();

  assert.throws(
    () => availability.applyCommand(first),
    (error: unknown) => {
      assert.ok(error instanceof RunnerAvailabilityError);
      assert.equal(error.code, RUNNER_AVAILABILITY_STALE_COMMAND_CODE);
      assert.equal(error.message.includes(first.commandId), false);
      return true;
    },
  );
  assert.deepEqual(availability.snapshot(), beforeStale);

  assert.throws(
    () => availability.applyCommand(command(beforeStale.version + 1)),
    (error: unknown) =>
      error instanceof RunnerAvailabilityError &&
      error.code === RUNNER_AVAILABILITY_STALE_COMMAND_CODE,
  );
  assert.deepEqual(availability.snapshot(), beforeStale);

  const afterReset = availability.resetForRunnerStart();
  assert.equal(afterReset.status, "PAUSED");
  assert.throws(
    () => availability.applyCommand({
      ...first,
      expectedVersion: first.expectedVersion,
    }),
    (error: unknown) =>
      error instanceof RunnerAvailabilityError &&
      error.code === RUNNER_AVAILABILITY_STALE_COMMAND_CODE,
  );
  assert.deepEqual(availability.snapshot(), afterReset);
});

test("command and display metadata parsers reject extra or unsafe fields", () => {
  const parsedCommand = parseRunnerAvailabilityCommand(command(0));
  assert.equal(Object.isFrozen(parsedCommand), true);

  assert.throws(
    () => parseRunnerAvailabilityCommand({ ...command(0), ownerUserId: METADATA.ownerUserId }),
    (error: unknown) =>
      error instanceof RunnerAvailabilityError &&
      error.code === "RUNNER_AVAILABILITY_INPUT_INVALID",
  );

  assert.throws(
    () => parseRunnerAvailabilityCommand({ ...command(0), hostname: "private-host" }),
    (error: unknown) =>
      error instanceof RunnerAvailabilityError &&
      error.code === "RUNNER_AVAILABILITY_INPUT_INVALID",
  );

  const metadata = createRunnerDisplayMetadata(METADATA);
  assert.deepEqual(metadata, METADATA);
  assert.deepEqual(Object.keys(metadata).sort(), [
    "ownerDisplayName",
    "ownerUserId",
    "runnerId",
    "runnerName",
  ]);
  assert.equal("hostname" in metadata, false);
  assert.equal(Object.isFrozen(metadata), true);

  assert.throws(
    () => parseRunnerDisplayMetadata({ ...METADATA, hostname: "private-host" }),
    (error: unknown) =>
      error instanceof RunnerAvailabilityError &&
      error.code === "RUNNER_AVAILABILITY_INPUT_INVALID",
  );
  assert.throws(
    () => parseRunnerDisplayMetadata({ ...METADATA, ownerDisplayName: "" }),
    (error: unknown) =>
      error instanceof RunnerAvailabilityError &&
      error.field === "ownerDisplayName",
  );
});

test("accessor-backed commands are rejected without invoking the accessor", () => {
  let accessed = false;
  const unsafe = Object.defineProperty({}, "commandId", {
    get() {
      accessed = true;
      return "command-unsafe";
    },
    enumerable: true,
  });
  for (const [key, value] of Object.entries(command(0))) {
    if (key !== "commandId") {
      Object.defineProperty(unsafe, key, {
        value,
        enumerable: true,
      });
    }
  }

  assert.throws(() => parseRunnerAvailabilityCommand(unsafe));
  assert.equal(accessed, false);
});
