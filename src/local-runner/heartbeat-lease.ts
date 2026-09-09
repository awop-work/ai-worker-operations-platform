import {
  parseExecutionId,
  parseProjectId,
  parseTaskId,
  type ExecutionId,
} from "@/src/awop-protocol/contracts";
import {
  RunnerTransportError,
  type RunnerSession,
  type RunnerTransportLease,
  type RunnerTransportLeaseInput,
  type RunnerTransportSessionChangeListener,
} from "./transport-session.js";

export const RUNNER_HEARTBEAT_INTERVAL_MS = 10_000 as const;
export const RUNNER_LEASE_INTERVAL_MS = 10_000 as const;
export const RUNNER_LEASE_RENEWAL_FAILURE_MS = 60_000 as const;

export type RunnerHeartbeatLeaseTimer = unknown;

export interface RunnerHeartbeatLeaseClock {
  now(): number;
  setTimeout(
    callback: () => void,
    delayMs: number,
  ): RunnerHeartbeatLeaseTimer;
  clearTimeout(timer: RunnerHeartbeatLeaseTimer): void;
}

export interface RunnerHeartbeatLeaseTransport {
  readonly currentSession?: RunnerSession;
  readonly session?: RunnerSession;
  sendHeartbeat(expectedSessionId?: unknown): Promise<unknown>;
  sendLease(
    input: RunnerTransportLeaseInput,
    expectedSessionId?: unknown,
  ): Promise<unknown>;
  onSessionChange?: (
    listener: RunnerTransportSessionChangeListener,
  ) => () => void;
}

export const RUNNER_HEARTBEAT_LEASE_LOSS_REASONS = [
  "SESSION_CHANGED",
  "RENEWAL_FAILED",
] as const;
export type RunnerHeartbeatLeaseLossReason =
  (typeof RUNNER_HEARTBEAT_LEASE_LOSS_REASONS)[number];

export type RunnerHeartbeatLeaseLossListener = (
  lease: RunnerTransportLease,
  reason: RunnerHeartbeatLeaseLossReason,
) => void | PromiseLike<void>;

export type RunnerHeartbeatLeaseOptions = Readonly<{
  transport: unknown;
  clock?: unknown;
  onLeaseLost?: unknown;
}>;

export type RunnerHeartbeatLeaseState = Readonly<{
  executionId: ExecutionId;
  sessionId: string | undefined;
}>;

type InputRecord = Record<string, unknown>;

type ActiveLease = Readonly<{
  input: RunnerTransportLease;
  executionId: ExecutionId;
  sessionId: string | undefined;
  lastRenewedAt: number;
}>;

const LEASE_INPUT_FIELDS = [
  "projectId",
  "repositoryId",
  "taskId",
  "executionId",
] as const;
const MAX_TIMER_DELAY_MS = 2_147_483_647;

function isSafeRepositoryId(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= 512 &&
    value === value.trim() &&
    !/\s/u.test(value) &&
    !/[\u0000-\u001f\u007f]/u.test(value) &&
    !/[\\/]/u.test(value)
  );
}

const SYSTEM_CLOCK: RunnerHeartbeatLeaseClock = Object.freeze({
  now: () => Date.now(),
  setTimeout: (callback: () => void, delayMs: number) =>
    setTimeout(callback, delayMs),
  clearTimeout: (timer: RunnerHeartbeatLeaseTimer) => {
    // The injected timer is opaque; the system adapter is the only boundary
    // that needs to hand it back to Node's overloaded clearTimeout API.
    clearTimeout(timer as ReturnType<typeof setTimeout>);
  },
});

function isPlainRecord(value: unknown): value is InputRecord {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }

  try {
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
  } catch {
    return false;
  }
}

function hasOwnDataProperty(value: InputRecord, field: string): boolean {
  try {
    const descriptor = Object.getOwnPropertyDescriptor(value, field);
    return descriptor !== undefined && "value" in descriptor;
  } catch {
    return false;
  }
}

function readOwnValue(value: InputRecord, field: string): unknown {
  try {
    const descriptor = Object.getOwnPropertyDescriptor(value, field);
    return descriptor !== undefined && "value" in descriptor
      ? descriptor.value
      : undefined;
  } catch {
    return undefined;
  }
}

function hasOnlyFields(
  value: InputRecord,
  fields: readonly string[],
): boolean {
  let keys: readonly PropertyKey[];
  try {
    keys = Reflect.ownKeys(value);
  } catch {
    return false;
  }

  return (
    keys.length === fields.length &&
    keys.every(
      (key) =>
        typeof key === "string" &&
        fields.includes(key) &&
        hasOwnDataProperty(value, key),
    )
  );
}

function isClock(value: unknown): value is RunnerHeartbeatLeaseClock {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  try {
    return (
      typeof Reflect.get(value, "now") === "function" &&
      typeof Reflect.get(value, "setTimeout") === "function" &&
      typeof Reflect.get(value, "clearTimeout") === "function"
    );
  } catch {
    return false;
  }
}

function isLeaseLossListener(
  value: unknown,
): value is RunnerHeartbeatLeaseLossListener {
  return typeof value === "function";
}

function isTransport(value: unknown): value is RunnerHeartbeatLeaseTransport {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  try {
    return (
      typeof Reflect.get(value, "sendHeartbeat") === "function" &&
      typeof Reflect.get(value, "sendLease") === "function"
    );
  } catch {
    return false;
  }
}

function isLeaseInput(value: unknown): value is RunnerTransportLeaseInput {
  if (
    !isPlainRecord(value) ||
    !hasOnlyFields(value, LEASE_INPUT_FIELDS) ||
    LEASE_INPUT_FIELDS.some((field) => !hasOwnDataProperty(value, field))
  ) {
    return false;
  }

  return true;
}

function parseLeaseInput(value: unknown): RunnerTransportLease {
  if (!isLeaseInput(value)) {
    throw new RunnerTransportError("INVALID_MESSAGE", "message");
  }

  let projectId: RunnerTransportLease["projectId"];
  let taskId: RunnerTransportLease["taskId"];
  let executionId: RunnerTransportLease["executionId"];
  try {
    projectId = parseProjectId(readOwnValue(value, "projectId"));
    taskId = parseTaskId(readOwnValue(value, "taskId"));
    executionId = parseExecutionId(readOwnValue(value, "executionId"));
  } catch {
    throw new RunnerTransportError("INVALID_MESSAGE", "message");
  }

  const repositoryId = readOwnValue(value, "repositoryId");
  if (!isSafeRepositoryId(repositoryId)) {
    throw new RunnerTransportError("INVALID_MESSAGE", "message");
  }

  return Object.freeze({ projectId, repositoryId, taskId, executionId });
}

function parseSessionId(value: unknown): string | undefined {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 256 ||
    value !== value.trim() ||
    /\s/u.test(value) ||
    /[\u0000-\u001f\u007f]/u.test(value) ||
    /[\\/]/u.test(value)
  ) {
    return undefined;
  }
  return value;
}

function readSessionId(session: RunnerSession | undefined): string | undefined {
  if (session === undefined) return undefined;
  try {
    return parseSessionId(session.sessionId);
  } catch {
    return undefined;
  }
}

function parseClockNow(clock: RunnerHeartbeatLeaseClock): number | undefined {
  let value: number;
  try {
    value = clock.now();
  } catch {
    return undefined;
  }
  return Number.isFinite(value) ? value : undefined;
}

function timerDelay(now: number, dueAt: number): number {
  const remaining = dueAt - now;
  if (!Number.isFinite(remaining) || remaining > MAX_TIMER_DELAY_MS) {
    return MAX_TIMER_DELAY_MS;
  }
  return Math.max(0, remaining);
}

function readOption(value: InputRecord, field: string): unknown {
  return hasOwnDataProperty(value, field)
    ? readOwnValue(value, field)
    : undefined;
}

/**
 * Schedules only one in-flight send per lightweight channel. Missed timer
 * deadlines are skipped instead of replayed in a tight catch-up loop.
 */
export class RunnerHeartbeatLease {
  readonly #transport: RunnerHeartbeatLeaseTransport;
  readonly #clock: RunnerHeartbeatLeaseClock;
  readonly #onLeaseLost: RunnerHeartbeatLeaseLossListener | undefined;

  #started = false;
  #heartbeatTimer: RunnerHeartbeatLeaseTimer | undefined;
  #heartbeatTimerActive = false;
  #heartbeatEpoch = 0;
  #heartbeatDueAt: number | undefined;
  #heartbeatInFlight = false;

  #leaseTimer: RunnerHeartbeatLeaseTimer | undefined;
  #leaseTimerActive = false;
  #leaseEpoch = 0;
  #leaseDueAt: number | undefined;
  #leaseInFlight = false;
  #lease: ActiveLease | undefined;

  #unsubscribeSessionChange: (() => void) | undefined;

  constructor(options: RunnerHeartbeatLeaseOptions) {
    if (!isPlainRecord(options)) {
      throw new RunnerTransportError("INVALID_TRANSPORT_INPUT");
    }

    const transport = readOption(options, "transport");
    if (!isTransport(transport)) {
      throw new RunnerTransportError("TRANSPORT_DEPENDENCY_UNAVAILABLE");
    }
    const clock = readOption(options, "clock") ?? SYSTEM_CLOCK;
    if (!isClock(clock)) {
      throw new RunnerTransportError("TRANSPORT_DEPENDENCY_UNAVAILABLE");
    }
    const onLeaseLost = readOption(options, "onLeaseLost");
    if (onLeaseLost !== undefined && !isLeaseLossListener(onLeaseLost)) {
      throw new RunnerTransportError("TRANSPORT_DEPENDENCY_UNAVAILABLE");
    }

    this.#transport = transport;
    this.#clock = clock;
    this.#onLeaseLost = isLeaseLossListener(onLeaseLost)
      ? onLeaseLost
      : undefined;

    if (typeof transport.onSessionChange === "function") {
      try {
        this.#unsubscribeSessionChange = transport.onSessionChange((session) => {
          this.handleSessionChange(session);
        });
      } catch {
        throw new RunnerTransportError("TRANSPORT_DEPENDENCY_UNAVAILABLE");
      }
    }
  }

  get started(): boolean {
    return this.#started;
  }

  get activeLease(): RunnerHeartbeatLeaseState | undefined {
    this.synchronizeLeaseSession();
    const lease = this.#lease;
    if (lease === undefined) return undefined;
    return Object.freeze({
      executionId: lease.executionId,
      sessionId: lease.sessionId,
    });
  }

  start(): void {
    if (this.#started) return;

    const now = parseClockNow(this.#clock);
    if (now === undefined) {
      throw new RunnerTransportError("TRANSPORT_DEPENDENCY_UNAVAILABLE");
    }

    this.synchronizeLeaseSession();
    this.#started = true;
    this.#heartbeatEpoch += 1;
    this.#heartbeatDueAt = now + RUNNER_HEARTBEAT_INTERVAL_MS;
    this.scheduleHeartbeat(this.#heartbeatEpoch, this.#heartbeatDueAt);

    if (this.#lease !== undefined) {
      this.#leaseEpoch += 1;
      this.#leaseDueAt = now + RUNNER_LEASE_INTERVAL_MS;
      this.scheduleLease(this.#leaseEpoch, this.#leaseDueAt);
    }
  }

  stop(): void {
    this.#started = false;
    this.#heartbeatEpoch += 1;
    this.#leaseEpoch += 1;
    this.#heartbeatDueAt = undefined;
    this.#leaseDueAt = undefined;
    this.clearHeartbeatTimer();
    this.clearLeaseTimer();
    this.clearLease();
  }

  dispose(): void {
    this.stop();
    const unsubscribe = this.#unsubscribeSessionChange;
    this.#unsubscribeSessionChange = undefined;
    if (unsubscribe === undefined) return;
    try {
      unsubscribe();
    } catch {
      // Disposal is best effort; no timer is retained by this controller.
    }
  }

  startLease(value: RunnerTransportLeaseInput): void {
    const input = parseLeaseInput(value);
    this.synchronizeLeaseSession();

    let executionId: ExecutionId;
    try {
      executionId = parseExecutionId(input.executionId);
    } catch {
      throw new RunnerTransportError("INVALID_MESSAGE", "message");
    }

    const sessionId = this.currentSessionId();
    const existing = this.#lease;
    if (
      existing !== undefined &&
      existing.executionId === executionId &&
      existing.sessionId === sessionId
    ) {
      return;
    }

    this.clearLeaseTimer();
    this.#leaseEpoch += 1;
    const now = parseClockNow(this.#clock);
    if (now === undefined) {
      this.clearLease("RENEWAL_FAILED");
      throw new RunnerTransportError("TRANSPORT_DEPENDENCY_UNAVAILABLE");
    }
    this.#lease = Object.freeze({ input, executionId, sessionId, lastRenewedAt: now });
    if (!this.#started) return;

    this.#leaseDueAt = now + RUNNER_LEASE_INTERVAL_MS;
    this.scheduleLease(this.#leaseEpoch, this.#leaseDueAt);
  }

  stopLease(executionId?: unknown): boolean {
    this.synchronizeLeaseSession();
    const lease = this.#lease;
    if (lease === undefined) return false;
    if (executionId !== undefined) {
      let parsedExecutionId: ExecutionId;
      try {
        parsedExecutionId = parseExecutionId(executionId);
      } catch {
        throw new RunnerTransportError("INVALID_MESSAGE", "message");
      }
      if (parsedExecutionId !== lease.executionId) return false;
    }
    this.clearLease();
    return true;
  }

  startExecutionLease(value: RunnerTransportLeaseInput): void {
    this.startLease(value);
  }

  stopExecutionLease(executionId?: unknown): boolean {
    return this.stopLease(executionId);
  }

  close(): void {
    this.dispose();
  }

  private currentSessionId(): string | undefined {
    try {
      return (
        readSessionId(this.#transport.currentSession) ??
        readSessionId(this.#transport.session)
      );
    } catch {
      return undefined;
    }
  }

  private handleSessionChange(session: RunnerSession | undefined): void {
    const lease = this.#lease;
    if (lease === undefined) return;
    const nextSessionId = readSessionId(session);
    if (lease.sessionId === undefined && nextSessionId !== undefined) {
      this.#lease = Object.freeze({ ...lease, sessionId: nextSessionId });
      return;
    }
    if (lease.sessionId !== nextSessionId) {
      this.clearLease("SESSION_CHANGED");
    }
  }

  private synchronizeLeaseSession(): void {
    const lease = this.#lease;
    if (lease === undefined) return;
    const currentSessionId = this.currentSessionId();
    if (lease.sessionId === undefined && currentSessionId !== undefined) {
      this.#lease = Object.freeze({ ...lease, sessionId: currentSessionId });
      return;
    }
    if (lease.sessionId !== currentSessionId) {
      this.clearLease("SESSION_CHANGED");
    }
  }

  private clearLease(reason?: RunnerHeartbeatLeaseLossReason): void {
    const lease = this.#lease;
    this.#lease = undefined;
    this.#leaseEpoch += 1;
    this.#leaseDueAt = undefined;
    this.clearLeaseTimer();
    if (lease !== undefined && reason !== undefined) {
      this.notifyLeaseLost(lease.input, reason);
    }
  }

  private notifyLeaseLost(
    lease: RunnerTransportLease,
    reason: RunnerHeartbeatLeaseLossReason,
  ): void {
    const listener = this.#onLeaseLost;
    if (listener === undefined) return;
    try {
      void Promise.resolve(listener(lease, reason)).catch(() => undefined);
    } catch {
      // Lease loss remains fail-closed if the stop callback fails.
    }
  }

  private clearHeartbeatTimer(): void {
    if (!this.#heartbeatTimerActive) return;
    const timer = this.#heartbeatTimer;
    this.#heartbeatTimer = undefined;
    this.#heartbeatTimerActive = false;
    try {
      this.#clock.clearTimeout(timer);
    } catch {
      // A failed timer clear cannot revive a Session or send a frame.
    }
  }

  private clearLeaseTimer(): void {
    if (!this.#leaseTimerActive) return;
    const timer = this.#leaseTimer;
    this.#leaseTimer = undefined;
    this.#leaseTimerActive = false;
    try {
      this.#clock.clearTimeout(timer);
    } catch {
      // A failed timer clear cannot revive a Lease or send a frame.
    }
  }

  private scheduleHeartbeat(epoch: number, dueAt: number): void {
    if (!this.#started || epoch !== this.#heartbeatEpoch) return;
    const now = parseClockNow(this.#clock);
    if (now === undefined) {
      this.stop();
      return;
    }

    this.clearHeartbeatTimer();
    try {
      this.#heartbeatTimer = this.#clock.setTimeout(
        () => this.onHeartbeatTimer(epoch),
        timerDelay(now, dueAt),
      );
      this.#heartbeatTimerActive = true;
    } catch {
      this.stop();
    }
  }

  private onHeartbeatTimer(epoch: number): void {
    if (!this.#started || epoch !== this.#heartbeatEpoch) return;
    this.#heartbeatTimer = undefined;
    this.#heartbeatTimerActive = false;

    const now = parseClockNow(this.#clock);
    const dueAt = this.#heartbeatDueAt;
    if (now === undefined || dueAt === undefined) {
      this.stop();
      return;
    }
    if (now < dueAt) {
      this.scheduleHeartbeat(epoch, dueAt);
      return;
    }

    this.#heartbeatDueAt = now + RUNNER_HEARTBEAT_INTERVAL_MS;
    const sessionId = this.currentSessionId();
    if (sessionId === undefined || this.#heartbeatInFlight) {
      this.scheduleHeartbeat(epoch, this.#heartbeatDueAt);
      return;
    }

    this.#heartbeatInFlight = true;
    try {
      const send = this.#transport.sendHeartbeat(sessionId);
      void Promise.resolve(send).then(
        () => this.finishHeartbeat(epoch),
        () => this.finishHeartbeat(epoch),
      );
    } catch {
      this.#heartbeatInFlight = false;
    }
    this.scheduleHeartbeat(epoch, this.#heartbeatDueAt);
  }

  private finishHeartbeat(epoch: number): void {
    this.#heartbeatInFlight = false;
    if (!this.#started || epoch !== this.#heartbeatEpoch) return;
    if (!this.#heartbeatTimerActive && this.#heartbeatDueAt !== undefined) {
      this.scheduleHeartbeat(epoch, this.#heartbeatDueAt);
    }
  }

  private scheduleLease(epoch: number, dueAt: number): void {
    if (!this.#started || epoch !== this.#leaseEpoch || this.#lease === undefined) {
      return;
    }
    const now = parseClockNow(this.#clock);
    if (now === undefined) {
      this.stop();
      return;
    }

    this.clearLeaseTimer();
    try {
      this.#leaseTimer = this.#clock.setTimeout(
        () => this.onLeaseTimer(epoch),
        timerDelay(now, dueAt),
      );
      this.#leaseTimerActive = true;
    } catch {
      this.stop();
    }
  }

  private onLeaseTimer(epoch: number): void {
    if (!this.#started || epoch !== this.#leaseEpoch) return;
    this.#leaseTimer = undefined;
    this.#leaseTimerActive = false;
    this.synchronizeLeaseSession();
    if (epoch !== this.#leaseEpoch || this.#lease === undefined) return;

    const now = parseClockNow(this.#clock);
    const dueAt = this.#leaseDueAt;
    if (now === undefined || dueAt === undefined) {
      this.stop();
      return;
    }
    if (now < dueAt) {
      this.scheduleLease(epoch, dueAt);
      return;
    }

    const lease = this.#lease;
    const sessionId = this.currentSessionId();
    if (sessionId === undefined || lease.sessionId !== sessionId) {
      this.clearLease("SESSION_CHANGED");
      return;
    }

    this.#leaseDueAt = now + RUNNER_LEASE_INTERVAL_MS;
    if (this.#leaseInFlight) {
      if (now - lease.lastRenewedAt >= RUNNER_LEASE_RENEWAL_FAILURE_MS) {
        this.clearLease("RENEWAL_FAILED");
        return;
      }
      this.scheduleLease(epoch, this.#leaseDueAt);
      return;
    }

    this.#leaseInFlight = true;
    try {
      const send = this.#transport.sendLease(lease.input, sessionId);
      void Promise.resolve(send).then(
        () => this.finishLease(epoch, lease.executionId, sessionId, true),
        () => this.finishLease(epoch, lease.executionId, sessionId, false),
      );
    } catch {
      this.finishLease(epoch, lease.executionId, sessionId, false);
    }
    this.scheduleLease(epoch, this.#leaseDueAt);
  }

  private finishLease(
    epoch: number,
    executionId: ExecutionId,
    sessionId: string,
    succeeded: boolean,
  ): void {
    this.#leaseInFlight = false;
    if (!this.#started || epoch !== this.#leaseEpoch) return;
    const lease = this.#lease;
    if (
      lease === undefined ||
      lease.executionId !== executionId ||
      lease.sessionId !== sessionId
    ) {
      return;
    }
    const now = parseClockNow(this.#clock);
    if (now === undefined) {
      this.clearLease("RENEWAL_FAILED");
      return;
    }
    if (succeeded) {
      this.#lease = Object.freeze({ ...lease, lastRenewedAt: now });
      return;
    }
    if (now - lease.lastRenewedAt >= RUNNER_LEASE_RENEWAL_FAILURE_MS) {
      this.clearLease("RENEWAL_FAILED");
    }
  }
}

export function createRunnerHeartbeatLease(
  options: RunnerHeartbeatLeaseOptions,
): RunnerHeartbeatLease {
  return new RunnerHeartbeatLease(options);
}

export const HeartbeatLease = RunnerHeartbeatLease;
