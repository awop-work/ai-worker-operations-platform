import { createHealthReport, type HealthReport } from "@/src/shared/health.js";
import {
  readHttpOrigin,
  type RuntimeEnvironment,
} from "@/src/shared/runtime-configuration.js";

export function createLocalRunnerHealth(
  environment: RuntimeEnvironment,
): HealthReport {
  readHttpOrigin(environment, "CONTROL_SERVER_URL");

  return createHealthReport("local-runner");
}
