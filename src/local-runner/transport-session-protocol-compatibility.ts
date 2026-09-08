import type { RunnerSession as ProtocolRunnerSession } from "@/src/awop-protocol/runner-transport-contract.js";
import type { RunnerSession as LocalRunnerSession } from "./transport-session-contract.js";

type Assert<T extends true> = T;

/** Keep the Local Runner session shape aligned with the wire contract. */
export type RunnerSessionProtocolCompatibility = Assert<
  LocalRunnerSession extends ProtocolRunnerSession
    ? ProtocolRunnerSession extends LocalRunnerSession
      ? true
      : false
    : false
>;
