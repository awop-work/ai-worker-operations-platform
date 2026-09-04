import type {
  ProcessGroupChild,
  ProcessGroupStartOptions,
  ProcessGroupStopOptions,
  ProcessGroupStopResult,
} from "./process-group.js";
import {
  assertResourcePolicy,
  classifyLimitProbe,
  classifyMemoryEnforcementProbe,
  createResourcePolicy,
  evaluateRunnerEnablement,
} from "./resource-limit-policy.js";
import {
  probeResourceLimits,
  runResourceLimitsProbe,
} from "./resource-limit-probe.js";
import {
  assertResourceLimitGate,
  createResourceLimitGate,
  runResourceLimitedProcessGroup,
  startResourceLimitedProcessGroup,
  stopResourceLimitedProcessGroup,
} from "./resource-limit-gate.js";
export {
  assertResourcePolicy,
  classifyLimitProbe,
  classifyMemoryEnforcementProbe,
  createResourcePolicy,
  evaluateRunnerEnablement,
  probeResourceLimits,
  runResourceLimitsProbe,
  assertResourceLimitGate,
  createResourceLimitGate,
  runResourceLimitedProcessGroup,
  startResourceLimitedProcessGroup,
  stopResourceLimitedProcessGroup,
};

/** Stable error codes for the resource boundary. */
export const RESOURCE_LIMITS_INPUT_INVALID_CODE =
  "RESOURCE_LIMITS_INPUT_INVALID" as const;
export const RESOURCE_LIMITS_POLICY_INVALID_CODE =
  "RESOURCE_LIMITS_POLICY_INVALID" as const;
export const RESOURCE_LIMITS_GATE_INVALID_CODE =
  "RESOURCE_LIMITS_GATE_INVALID" as const;
export const RESOURCE_LIMITS_DISABLED_CODE =
  "RESOURCE_LIMITS_DISABLED" as const;

export type ResourceLimitsErrorCode =
  | typeof RESOURCE_LIMITS_INPUT_INVALID_CODE
  | typeof RESOURCE_LIMITS_POLICY_INVALID_CODE
  | typeof RESOURCE_LIMITS_GATE_INVALID_CODE
  | typeof RESOURCE_LIMITS_DISABLED_CODE;

const ERROR_MESSAGES: Readonly<Record<ResourceLimitsErrorCode, string>> = {
  [RESOURCE_LIMITS_INPUT_INVALID_CODE]: "Resource limits input is invalid.",
  [RESOURCE_LIMITS_POLICY_INVALID_CODE]: "Resource limits policy is invalid.",
  [RESOURCE_LIMITS_GATE_INVALID_CODE]: "Resource limits gate is invalid.",
  [RESOURCE_LIMITS_DISABLED_CODE]: "Resource limits are not verified.",
};

/** Errors never include a command, environment value, PID, or local Path. */
export class ResourceLimitsError extends Error {
  constructor(
    readonly code: ResourceLimitsErrorCode,
    readonly reason?: string,
    readonly blockedChecks: readonly string[] = [],
  ) {
    super(ERROR_MESSAGES[code]);
    this.name = "ResourceLimitsError";
  }
}

export const RESOURCE_LIMIT_NAMES = [
  "cpu-limit",
  "memory-limit",
  "execution-time-limit",
] as const;
export type ResourceLimitName = (typeof RESOURCE_LIMIT_NAMES)[number];

export type ResourceLimitStatus =
  | "APPLIED"
  | "MEASURED"
  | "UNAVAILABLE"
  | "RELEASE_BLOCKER";

export type ResourceLimitResult = Readonly<{
  name: ResourceLimitName;
  status: ResourceLimitStatus;
  reason: string;
}>;

export type ResourceLimitPolicy = Readonly<{
  cpuObservationMs: number;
  cpuSeconds: number;
  executionForceMs: number;
  executionTimeoutMs: number;
  memoryKilobytes: number;
  memoryProbeTimeoutMs: number;
  assertValid: () => void;
}>;

/** Compatibility name for callers that use the spike's ResourcePolicy term. */
export type ResourcePolicy = ResourceLimitPolicy;

export type ResourceLimitDecision = Readonly<{
  blockedChecks: readonly string[];
  reason: string;
  status: "ENABLED" | "DISABLED";
}>;

export type ResourceLimitProbeReport = Readonly<{
  checks: readonly ResourceLimitResult[];
  externalConnections: 0;
  outcome: "PASS" | "DISABLED";
  platform: NodeJS.Platform;
  runnerDecision: ResourceLimitDecision;
  syntheticFixture: true;
}>;

export type ResourceLimitGate = Readonly<{
  policy: ResourceLimitPolicy;
  checks: readonly ResourceLimitResult[];
  decision: ResourceLimitDecision;
  status: ResourceLimitDecision["status"];
  assertValid: () => void;
  start: (
    command: unknown,
    args: readonly unknown[],
    options?: ProcessGroupStartOptions,
  ) => ProcessGroupChild;
  stop: (
    child: ProcessGroupChild,
    options?: ProcessGroupStopOptions,
  ) => Promise<ProcessGroupStopResult>;
}>;

export type ResourceLimitedExecutionResult = Readonly<{
  exitCode: number | null;
  signal: NodeJS.Signals | null;
  status: "COMPLETED" | "TIMED_OUT" | "RELEASE_BLOCKER";
  stop: ProcessGroupStopResult | null;
  timedOut: boolean;
}>;
