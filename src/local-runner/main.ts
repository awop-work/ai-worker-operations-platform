import { createLocalRunnerHealth } from "./health.js";
import { toSafeConfigurationMessage } from "@/src/shared/runtime-configuration.js";

try {
  const report = createLocalRunnerHealth(process.env);
  process.stdout.write(`${JSON.stringify(report)}\n`);
} catch (error: unknown) {
  process.stderr.write(`${toSafeConfigurationMessage(error)}\n`);
  process.exitCode = 1;
}
