/**
 * A small, domain-independent harness for testing pure state transitions.
 *
 * The harness deliberately knows nothing about a state machine's domain,
 * persistence, or execution environment. The transition function and the
 * table supply those details.
 */

export type StateMachineAccepted<State> = Readonly<{
  kind: "accepted";
  state: State;
}>;

export type StateMachineRejected<ErrorCode extends string> = Readonly<{
  kind: "rejected";
  error: ErrorCode;
}>;

export type StateMachineTransitionOutcome<
  State,
  ErrorCode extends string,
> = StateMachineAccepted<State> | StateMachineRejected<ErrorCode>;

export type StateMachineTransition<
  State,
  Input,
  ErrorCode extends string,
> = (
  currentState: State,
  input: Input,
) => StateMachineTransitionOutcome<State, ErrorCode>;

export type StateMachineAcceptedCase<State, Input> = Readonly<{
  name: string;
  currentState: State;
  input: Input;
  expectedState: State;
  expectedError?: never;
}>;

export type StateMachineRejectedCase<State, Input, ErrorCode extends string> =
  Readonly<{
    name: string;
    currentState: State;
    input: Input;
    expectedState?: never;
    expectedError: ErrorCode;
  }>;

export type StateMachineTestCase<
  State,
  Input,
  ErrorCode extends string,
> =
  | StateMachineAcceptedCase<State, Input>
  | StateMachineRejectedCase<State, Input, ErrorCode>;

export type StateMachineHarnessFailureCode =
  | "EXPECTED_ACCEPTANCE"
  | "EXPECTED_REJECTION"
  | "STATE_MISMATCH"
  | "ERROR_MISMATCH"
  | "INPUT_STATE_MUTATED"
  | "INVALID_OUTCOME"
  | "TRANSITION_THROWN";

export type StateMachineHarnessOptions<
  State,
  ErrorCode extends string,
> = Readonly<{
  /**
   * Supply both callbacks to verify that the transition did not mutate its
   * input state. They are optional so primitive or immutable states need no
   * adapter.
   */
  cloneState?: (state: State) => State;
  areStatesEqual?: (left: State, right: State) => boolean;
  /**
   * Optionally convert a thrown domain error into the table's error code.
   * Without this mapper, a thrown transition fails the harness.
   */
  mapThrownError?: (error: unknown) => ErrorCode | undefined;
}>;

export type StateMachineCaseResult<
  State,
  ErrorCode extends string,
> = Readonly<{
  caseName: string;
  passed: boolean;
  observed?: StateMachineTransitionOutcome<State, ErrorCode>;
  failure?: StateMachineHarnessFailureCode;
}>;

/**
 * Errors raised by assertStateMachineCases contain only a stable failure
 * code. Case metadata is exposed as fields for test diagnostics but is not
 * copied into the error message.
 */
export class StateMachineHarnessError extends Error {
  constructor(
    readonly code: StateMachineHarnessFailureCode,
    readonly caseName: string,
    readonly caseIndex: number,
  ) {
    super(`State machine test case failed: ${code}`);
    this.name = "StateMachineHarnessError";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isTransitionOutcome<State, ErrorCode extends string>(
  value: unknown,
): value is StateMachineTransitionOutcome<State, ErrorCode> {
  if (!isRecord(value)) {
    return false;
  }

  if (value.kind === "accepted") {
    return "state" in value;
  }

  return value.kind === "rejected" && typeof value.error === "string";
}

function isAcceptedCase<State, Input, ErrorCode extends string>(
  testCase: StateMachineTestCase<State, Input, ErrorCode>,
): testCase is StateMachineAcceptedCase<State, Input> {
  return testCase.expectedError === undefined;
}

function failureResult<State, Input, ErrorCode extends string>(
  testCase: StateMachineTestCase<State, Input, ErrorCode>,
  failure: StateMachineHarnessFailureCode,
  observed?: StateMachineTransitionOutcome<State, ErrorCode>,
): StateMachineCaseResult<State, ErrorCode> {
  return {
    caseName: testCase.name,
    passed: false,
    ...(observed === undefined ? {} : { observed }),
    failure,
  };
}

/**
 * Run one table row and return an inspectable result without throwing.
 */
export function runStateMachineCase<
  State,
  Input,
  ErrorCode extends string,
>(
  transition: StateMachineTransition<State, Input, ErrorCode>,
  testCase: StateMachineTestCase<State, Input, ErrorCode>,
  options: StateMachineHarnessOptions<State, ErrorCode> = {},
): StateMachineCaseResult<State, ErrorCode> {
  const equality = options.areStatesEqual ?? Object.is;
  const snapshot =
    options.cloneState === undefined || options.areStatesEqual === undefined
      ? undefined
      : { value: options.cloneState(testCase.currentState) };

  let didThrow = false;
  let thrownError: unknown;
  let rawOutcome: unknown;

  try {
    rawOutcome = transition(testCase.currentState, testCase.input);
  } catch (error: unknown) {
    didThrow = true;
    thrownError = error;
  }

  if (
    snapshot !== undefined &&
    !equality(snapshot.value, testCase.currentState)
  ) {
    return failureResult<State, Input, ErrorCode>(
      testCase,
      "INPUT_STATE_MUTATED",
    );
  }

  let observed: StateMachineTransitionOutcome<State, ErrorCode> | undefined;
  if (didThrow) {
    if (options.mapThrownError === undefined) {
      return failureResult<State, Input, ErrorCode>(
        testCase,
        "TRANSITION_THROWN",
      );
    }

    const mappedError = options.mapThrownError(thrownError);
    if (mappedError === undefined) {
      return failureResult<State, Input, ErrorCode>(
        testCase,
        "TRANSITION_THROWN",
      );
    }

    observed = { kind: "rejected", error: mappedError };
  } else if (!isTransitionOutcome<State, ErrorCode>(rawOutcome)) {
    return failureResult<State, Input, ErrorCode>(
      testCase,
      "INVALID_OUTCOME",
    );
  } else {
    observed = rawOutcome;
  }

  if (isAcceptedCase(testCase)) {
    if (observed.kind !== "accepted") {
      return failureResult<State, Input, ErrorCode>(
        testCase,
        "EXPECTED_ACCEPTANCE",
        observed,
      );
    }

    if (!equality(testCase.expectedState, observed.state)) {
      return failureResult<State, Input, ErrorCode>(
        testCase,
        "STATE_MISMATCH",
        observed,
      );
    }
  } else {
    if (observed.kind !== "rejected") {
      return failureResult<State, Input, ErrorCode>(
        testCase,
        "EXPECTED_REJECTION",
        observed,
      );
    }

    if (observed.error !== testCase.expectedError) {
      return failureResult<State, Input, ErrorCode>(
        testCase,
        "ERROR_MISMATCH",
        observed,
      );
    }
  }

  return {
    caseName: testCase.name,
    passed: true,
    observed,
  };
}

/**
 * Run all rows in declaration order. Each row starts from its own current
 * state, so old-version, duplicate, and reverse-input cases can be listed
 * directly without hidden mutable harness state.
 */
export function runStateMachineCases<
  State,
  Input,
  ErrorCode extends string,
>(
  transition: StateMachineTransition<State, Input, ErrorCode>,
  testCases: readonly StateMachineTestCase<State, Input, ErrorCode>[],
  options: StateMachineHarnessOptions<State, ErrorCode> = {},
): readonly StateMachineCaseResult<State, ErrorCode>[] {
  return testCases.map((testCase) =>
    runStateMachineCase(transition, testCase, options),
  );
}

/**
 * Assert every row in a table. Allowed and rejected transitions use the same
 * table and the same transition function.
 */
export function assertStateMachineCases<
  State,
  Input,
  ErrorCode extends string,
>(
  transition: StateMachineTransition<State, Input, ErrorCode>,
  testCases: readonly StateMachineTestCase<State, Input, ErrorCode>[],
  options: StateMachineHarnessOptions<State, ErrorCode> = {},
): readonly StateMachineCaseResult<State, ErrorCode>[] {
  const results = runStateMachineCases(transition, testCases, options);
  const failedIndex = results.findIndex((result) => !result.passed);

  if (failedIndex >= 0) {
    const failed = results[failedIndex];
    throw new StateMachineHarnessError(
      failed.failure ?? "INVALID_OUTCOME",
      failed.caseName,
      failedIndex,
    );
  }

  return results;
}
