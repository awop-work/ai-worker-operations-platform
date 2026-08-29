import { createHealthReport, type HealthReport } from "@/src/shared/health";
import {
  readHttpOrigin,
  type RuntimeEnvironment,
} from "@/src/shared/runtime-configuration";

export function createLocalRunnerHealth(
  environment: RuntimeEnvironment,
): HealthReport {
  readHttpOrigin(environment, "CONTROL_SERVER_URL");

  return createHealthReport("local-runner");
}
