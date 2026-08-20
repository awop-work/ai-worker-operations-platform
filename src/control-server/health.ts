import { createHealthReport, type HealthReport } from "../shared/health";
import {
  readHttpOrigin,
  type RuntimeEnvironment,
} from "../shared/runtime-configuration";

export function createControlServerHealth(
  environment: RuntimeEnvironment,
): HealthReport {
  readHttpOrigin(environment, "APP_BASE_URL");

  return createHealthReport("control-server");
}
