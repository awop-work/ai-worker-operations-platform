import { createHealthReport, type HealthReport } from "../shared/health.js";
import {
  readHttpOrigin,
  type RuntimeEnvironment,
} from "../shared/runtime-configuration.js";

export function createLocalRunnerHealth(
  environment: RuntimeEnvironment,
): HealthReport {
  readHttpOrigin(environment, "CONTROL_SERVER_URL");

  return createHealthReport("local-runner");
}
