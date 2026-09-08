import type { RunnerId } from "./contracts.js";

/**
 * Cross-boundary result returned after a Pairing Code is consumed and the
 * Control Server has persisted the Runner registration.
 */
export type RunnerRegistration = Readonly<{
  status: "registered";
  runnerId: string;
  ownerUserId: string;
  controlServerOrigin: string;
}>;

/**
 * Minimal Runner availability projection consumed by Control Plane task
 * eligibility. Local transition rules stay in the Runner implementation.
 */
export type RunnerAvailabilitySnapshot = Readonly<{
  runnerId: RunnerId;
  status: "PAUSED" | "AVAILABLE";
  version: number;
  taskReceiptAllowed: boolean;
}>;
