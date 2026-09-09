import { createHealthReport, type HealthReport } from "@/src/awop-protocol/health";
import {
  readHttpOrigin,
  type RuntimeEnvironment,
} from "@/src/shared/runtime-configuration";

export function createControlServerHealth(
  environment: RuntimeEnvironment,
): HealthReport {
  readHttpOrigin(environment, "APP_BASE_URL");

  return createHealthReport("control-server");
}
