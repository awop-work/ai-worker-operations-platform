import assert from "node:assert/strict";
import { isDeepStrictEqual } from "node:util";
import test from "node:test";

import {
  assertStateMachineCases,
  StateMachineHarnessError,
  runStateMachineCases,
} from "../../src/shared/state-machine-test-harness.js";
import type {
  StateMachineAccepted,
  StateMachineHarnessOptions,
  StateMachineRejected,
  StateMachineTestCase,
  StateMachineTransition,
} from "../../src/shared/state-machine-test-harness.js";

type State = {
  status: "idle" | "running";
  version: number;
  lastSequence: number;
  seenInputIds: string[];
}

type Input = {
  action: "start" | "stop";
  expectedVersion: number;
  sequence: number;
  inputId: string;
};

type ErrorCode =
  | "STALE_VERSION"
  | "VERSION_CONFLICT"
  | "DUPLICATE_INPUT"
  | "OUT_OF_ORDER_INPUT"
  | "INVALID_TRANSITION"
  | "TRANSITION_FAILED";

function accepted<StateValue>(state: StateValue): StateMachineAccepted<StateValue> {
  return { kind: "accepted", state };
}

function rejected<ErrorValue extends string>(error: ErrorValue): StateMachineRejected<ErrorValue> {
  return { kind: "rejected", error };
}

const initialState: State = {
  status: "idle",
  version: 1,
  lastSequence: 0,
  seenInputIds: [],
};

const runningState: State = {
  status: "running",
  version: 2,
  lastSequence: 1,
  seenInputIds: ["input-1"],
};

const sampleTransition: StateMachineTransition<State, Input, ErrorCode> = (
  currentState,
  input,
) => {
  if (input.expectedVersion < currentState.version) {
    return rejected("STALE_VERSION");
  }

  if (input.expectedVersion > currentState.version) {
    return rejected("VERSION_CONFLICT");
  }

  if (currentState.seenInputIds.includes(input.inputId)) {
    return rejected("DUPLICATE_INPUT");
  }

  if (input.sequence <= currentState.lastSequence) {
    return rejected("OUT_OF_ORDER_INPUT");
  }

  if (
    (currentState.status === "idle" && input.action !== "start") ||
    (currentState.status === "running" && input.action !== "stop")
  ) {
    return rejected("INVALID_TRANSITION");
  }

  return accepted({
    status: currentState.status === "idle" ? "running" : "idle",
    version: currentState.version + 1,
    lastSequence: input.sequence,
    seenInputIds: [...currentState.seenInputIds, input.inputId],
  });
}

const harnessOptions: StateMachineHarnessOptions<State, ErrorCode> = {
  cloneState: structuredClone,
  areStatesEqual: isDeepStrictEqual,
};

test("one table covers allowed, forbidden, stale, conflict, duplicate, and reverse input", () => {
  const cases: StateMachineTestCase<State, Input, ErrorCode>[] = [
    {
      name: "allowed start",
      currentState: initialState,
      input: {
        action: "start",
        expectedVersion: 1,
        sequence: 1,
        inputId: "input-1",
      },
      expectedState: runningState,
    },
    {
      name: "forbidden stop from idle",
      currentState: initialState,
      input: {
        action: "stop",
        expectedVersion: 1,
        sequence: 1,
        inputId: "input-stop",
      },
      expectedError: "INVALID_TRANSITION",
    },
    {
      name: "stale version",
      currentState: runningState,
      input: {
        action: "stop",
        expectedVersion: 1,
        sequence: 2,
        inputId: "input-2",
      },
      expectedError: "STALE_VERSION",
    },
    {
      name: "expected version conflict",
      currentState: runningState,
      input: {
        action: "stop",
        expectedVersion: 3,
        sequence: 2,
        inputId: "input-2",
      },
      expectedError: "VERSION_CONFLICT",
    },
    {
      name: "duplicate input",
      currentState: runningState,
      input: {
        action: "stop",
        expectedVersion: 2,
        sequence: 2,
        inputId: "input-1",
      },
      expectedError: "DUPLICATE_INPUT",
    },
    {
      name: "reverse input",
      currentState: runningState,
      input: {
        action: "stop",
        expectedVersion: 2,
        sequence: 0,
        inputId: "input-2",
      },
      expectedError: "OUT_OF_ORDER_INPUT",
    },
  ];

  const results = runStateMachineCases(
    sampleTransition,
    cases,
    harnessOptions,
  );

  assert.deepEqual(
    results.map((result) => result.passed),
    [true, true, true, true, true, true],
  );
  assert.doesNotThrow(() =>
    assertStateMachineCases(sampleTransition, cases, harnessOptions),
  );
});

test("the harness detects an unexpected state and reports a stable failure code", () => {
  assert.throws(
    () =>
      assertStateMachineCases(
        sampleTransition,
        [
          {
            name: "wrong expected state",
            currentState: initialState,
            input: {
              action: "start",
              expectedVersion: 1,
              sequence: 1,
              inputId: "input-1",
            },
            expectedState: initialState,
          },
        ],
        harnessOptions,
      ),
    (error) => {
      assert.ok(error instanceof StateMachineHarnessError);
      assert.equal(error.code, "STATE_MISMATCH");
      assert.equal(error.caseName, "wrong expected state");
      assert.equal(error.caseIndex, 0);
      return true;
    },
  );
});

test("the harness verifies that the transition does not mutate its input state", () => {
  const mutatingTransition: StateMachineTransition<
    State,
    Record<string, never>,
    ErrorCode
  > = (currentState) => {
    currentState.version += 1;
    return accepted(currentState);
  };

  assert.throws(
    () =>
      assertStateMachineCases(
        mutatingTransition,
        [
          {
            name: "mutating transition",
            currentState: initialState,
            input: {},
            expectedState: initialState,
          },
        ],
        harnessOptions,
      ),
    (error) => {
      assert.ok(error instanceof StateMachineHarnessError);
      assert.equal(error.code, "INPUT_STATE_MUTATED");
      return true;
    },
  );
});

test("a thrown transition error can be mapped to a table error without exposing its message", () => {
  const results = runStateMachineCases(
    () => {
      throw new Error("synthetic implementation detail");
    },
    [
      {
        name: "mapped thrown error",
        currentState: initialState,
        input: {},
        expectedError: "TRANSITION_FAILED",
      },
    ],
    {
      mapThrownError: () => "TRANSITION_FAILED",
    },
  );

  assert.equal(results[0].passed, true);
  assert.equal(results[0].observed?.kind, "rejected");
  assert.equal(results[0].observed?.error, "TRANSITION_FAILED");
});
