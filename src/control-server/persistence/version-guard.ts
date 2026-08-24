/**
 * A version conflict deliberately uses one result for stale, future, and
 * missing records.  Callers must not be able to use a rejected update to
 * distinguish another project's state.
 */
export const VERSION_GUARD_CONFLICT_CODE = "VERSION_CONFLICT" as const;

export type VersionGuardMutation = {
  readonly where: Readonly<Record<string, unknown>>;
  readonly data: Readonly<Record<string, unknown>>;
};

/**
 * The adapter must execute the mutation atomically and return the affected
 * row count.  A SQL/ORM adapter should use the supplied `where.version`
 * predicate and `data.version` increment rather than rebuilding either rule.
 */
export type VersionGuardExecutor = (
  mutation: VersionGuardMutation,
) => Promise<number>;

export type VersionGuardInput = {
  readonly where: Readonly<Record<string, unknown>>;
  readonly expectedVersion: number;
  readonly data: Readonly<Record<string, unknown>>;
  /** Defaults to true for records with an updatedAt column. */
  readonly touchUpdatedAt?: boolean;
  /** Defaults to the current time when touchUpdatedAt is true. */
  readonly updatedAt?: Date;
};

export type VersionGuardResult =
  | {
      readonly status: "updated";
      readonly version: number;
      readonly updatedAt?: Date;
    }
  | {
      readonly status: "rejected";
      readonly code: typeof VERSION_GUARD_CONFLICT_CODE;
    };

export class VersionGuardInvariantError extends Error {
  readonly code = "VERSION_GUARD_INVARIANT" as const;

  constructor() {
    super("Version guard update affected an unexpected number of records.");
    this.name = "VersionGuardInvariantError";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function assertInputRecord(
  value: unknown,
  fieldName: "where" | "data",
): asserts value is Readonly<Record<string, unknown>> {
  if (!isRecord(value)) {
    throw new TypeError(`Version guard ${fieldName} must be an object.`);
  }
}

function assertExpectedVersion(expectedVersion: unknown): asserts expectedVersion is number {
  if (
    typeof expectedVersion !== "number" ||
    !Number.isSafeInteger(expectedVersion) ||
    expectedVersion < 0
  ) {
    throw new TypeError("Version guard expectedVersion must be a non-negative safe integer.");
  }
}

function assertGuardOwnedFields(
  value: Readonly<Record<string, unknown>>,
  fieldName: "where" | "data",
): void {
  if (Object.prototype.hasOwnProperty.call(value, "version")) {
    throw new TypeError(`Version guard ${fieldName} must not provide version.`);
  }

  if (fieldName === "data" && Object.prototype.hasOwnProperty.call(value, "updatedAt")) {
    throw new TypeError("Version guard data must not provide updatedAt.");
  }
}

function assertUpdatedAt(updatedAt: unknown): asserts updatedAt is Date {
  if (!(updatedAt instanceof Date) || Number.isNaN(updatedAt.getTime())) {
    throw new TypeError("Version guard updatedAt must be a valid Date.");
  }
}

/**
 * Build and execute one optimistic version update.
 *
 * The executor is intentionally limited to an affected-row count.  A count
 * of zero is the same public conflict for stale, future, and missing records;
 * no read is performed before the conditional update.  The executor is
 * responsible for sending the complete mutation as one database statement
 * (or equivalent atomic ORM operation).
 */
export async function updateWithExpectedVersion(
  execute: VersionGuardExecutor,
  input: VersionGuardInput,
): Promise<VersionGuardResult> {
  assertInputRecord(input.where, "where");
  assertInputRecord(input.data, "data");
  assertExpectedVersion(input.expectedVersion);
  assertGuardOwnedFields(input.where, "where");
  assertGuardOwnedFields(input.data, "data");

  if (Object.keys(input.where).length === 0) {
    throw new TypeError("Version guard where must identify a record.");
  }

  const touchUpdatedAt = input.touchUpdatedAt ?? true;
  if (typeof touchUpdatedAt !== "boolean") {
    throw new TypeError("Version guard touchUpdatedAt must be a boolean.");
  }

  let updatedAt: Date | undefined;
  if (touchUpdatedAt) {
    updatedAt = input.updatedAt ?? new Date();
    assertUpdatedAt(updatedAt);
  } else if (input.updatedAt !== undefined) {
    throw new TypeError("Version guard updatedAt requires touchUpdatedAt.");
  }

  const mutation: VersionGuardMutation = {
    where: {
      ...input.where,
      version: input.expectedVersion,
    },
    data: {
      ...input.data,
      version: { increment: 1 },
      ...(updatedAt === undefined ? {} : { updatedAt }),
    },
  };

  const affectedRows = await execute(mutation);
  if (affectedRows === 0) {
    return {
      status: "rejected",
      code: VERSION_GUARD_CONFLICT_CODE,
    };
  }

  if (affectedRows !== 1) {
    throw new VersionGuardInvariantError();
  }

  return {
    status: "updated",
    version: input.expectedVersion + 1,
    ...(updatedAt === undefined ? {} : { updatedAt }),
  };
}
