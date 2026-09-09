import { createHealthReport, type HealthReport } from "@awop/protocol/health";
import {
  readHttpOrigin,
  type RuntimeEnvironment,
} from "./runtime-configuration.js";

export function createLocalRunnerHealth(
  environment: RuntimeEnvironment,
): HealthReport {
  readHttpOrigin(environment, "CONTROL_SERVER_URL");

  return createHealthReport("local-runner");
}
