import { runRunnerCli, type RunnerCliOperations } from "./cli.js";
import { createLocalRunnerHealth } from "./health.js";
import { toSafeConfigurationMessage } from "@/src/shared/runtime-configuration.js";

const unavailableOperations: RunnerCliOperations = Object.freeze({
  async register() {
    throw new Error("Runner registration endpoint is not connected.");
  },
  async status() {
    throw new Error("Runner status endpoint is not connected.");
  },
  async unregister() {
    throw new Error("Runner unregister endpoint is not connected.");
  },
});

if (process.argv.length <= 2) {
  try {
    const report = createLocalRunnerHealth(process.env);
    process.stdout.write(`${JSON.stringify(report)}\n`);
  } catch (error: unknown) {
    process.stderr.write(`${toSafeConfigurationMessage(error)}\n`);
    process.exitCode = 1;
  }
} else {
  runRunnerCli(process.argv.slice(2), unavailableOperations, {
    stdout: (message) => process.stdout.write(message),
    stderr: (message) => process.stderr.write(message),
  }).then((exitCode) => {
    process.exitCode = exitCode;
  });
}
