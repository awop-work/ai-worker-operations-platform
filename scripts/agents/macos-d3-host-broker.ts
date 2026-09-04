import { randomUUID } from "node:crypto";
import { spawnSync } from "node:child_process";
import {
  chmodSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { isAbsolute, join } from "node:path";

import {
  configuredBundlePath,
  D3_HOST_RESPONSE_MAX_BYTES,
  pathIsWithin,
} from "./macos-d3-host-bundle.js";
import type {
  D3BundleLayout,
  D3BundleSafeResultFactory,
} from "./macos-d3-host-bundle.js";
import type {
  D3FileStat,
  D3HostFileSystem,
  D3HostRequest,
  D3HostRunnerOptions,
  D3HostSafeResult,
  D3ProcessOptions,
  D3ProcessResult,
  D3ProcessRunner,
} from "./macos-d3-host-runner.js";

export const D3_HOST_TIMEOUT_MS = 30_000 as const;
export const D3_HOST_MAX_BUFFER_BYTES = 16_384 as const;

const D3_HOST_BROKER_PREFIX = "awop-d3-host-" as const;
const D3_REQUEST_FILE = "request.json" as const;
const D3_RESPONSE_FILE = "response.json" as const;

export type D3BrokerEnvironmentBuilder = (
  sourceEnvironment: NodeJS.ProcessEnv,
  bundlePath: string,
) => NodeJS.ProcessEnv;

export type D3HostBrokerRuntime = Readonly<{
  brokerScript: string;
  fileSystem: D3HostFileSystem;
  processRunner: D3ProcessRunner;
  buildHostEnvironment: (
    sourceEnvironment: NodeJS.ProcessEnv,
  ) => NodeJS.ProcessEnv;
  buildBrokerEnvironment: D3BrokerEnvironmentBuilder;
  createRequest: (requestId: string) => D3HostRequest;
  parseSafeResult: (value: unknown) => D3HostSafeResult | null;
  safeResult: D3BundleSafeResultFactory;
  requestIdFactory?: () => string;
}>;

export const d3DefaultFileSystem: D3HostFileSystem = Object.freeze({
  realpath: realpathSync,
  stat: (path: string): D3FileStat => statSync(path),
  makeTemporaryDirectory: (): string =>
    mkdtempSync(join(tmpdir(), D3_HOST_BROKER_PREFIX)),
  writeFile: (path: string, content: string): void => {
    writeFileSync(path, content, { encoding: "utf8", mode: 0o600 });
  },
  readFile: (path: string): string => readFileSync(path, { encoding: "utf8" }),
  removeDirectory: (path: string): void => {
    rmSync(path, { force: true, recursive: true });
  },
  setPrivatePermissions: (path: string): void => {
    chmodSync(path, 0o700);
  },
});

export const d3DefaultProcessRunner: D3ProcessRunner = (
  command,
  args,
  options,
): D3ProcessResult => {
  const result = spawnSync(command, [...args], {
    cwd: options.cwd,
    env: options.env,
    input: options.input,
    timeout: options.timeout,
    maxBuffer: options.maxBuffer,
    encoding: options.encoding,
    stdio: options.stdio,
  });
  return Object.freeze({
    status: result.status,
    ...(typeof result.stdout === "string" ? { stdout: result.stdout } : {}),
    ...(result.error === undefined ? {} : { error: result.error }),
  });
};

function commandOptions(
  environment: NodeJS.ProcessEnv,
  stdio:
    | ["ignore", "ignore", "ignore"]
    | ["ignore", "pipe", "ignore"]
    | ["pipe", "pipe", "ignore"],
): D3ProcessOptions {
  return {
    env: environment,
    encoding: "utf8",
    stdio,
  };
}

function errorCode(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null || Array.isArray(error)) {
    return undefined;
  }
  try {
    const descriptor = Object.getOwnPropertyDescriptor(error, "code");
    const code = descriptor !== undefined && "value" in descriptor
      ? descriptor.value
      : undefined;
    return typeof code === "string" ? code : undefined;
  } catch {
    return undefined;
  }
}

export function executeVerifiedHost(
  request: D3HostRequest,
  layout: D3BundleLayout,
  environment: NodeJS.ProcessEnv,
  runtime: D3HostBrokerRuntime,
): D3HostSafeResult {
  const result = runtime.processRunner(
    layout.hostPath,
    [],
    {
      ...commandOptions(
        runtime.buildHostEnvironment(environment),
        ["pipe", "pipe", "ignore"],
      ),
      input: JSON.stringify(request) + "\n",
      timeout: D3_HOST_TIMEOUT_MS,
      maxBuffer: D3_HOST_MAX_BUFFER_BYTES,
    },
  );
  if (errorCode(result.error) === "ETIMEDOUT") {
    return runtime.safeResult("RELEASE_BLOCKER", "D3_HOST_TIMEOUT");
  }
  if (result.error !== undefined || result.status !== 0 || typeof result.stdout !== "string") {
    return runtime.safeResult("RELEASE_BLOCKER", "D3_HOST_PROCESS_FAILED");
  }
  if (Buffer.byteLength(result.stdout, "utf8") > D3_HOST_RESPONSE_MAX_BYTES) {
    return runtime.safeResult("RELEASE_BLOCKER", "D3_HOST_RESPONSE_INVALID");
  }
  try {
    const response = runtime.parseSafeResult(JSON.parse(result.stdout));
    return response ?? runtime.safeResult("RELEASE_BLOCKER", "D3_HOST_RESPONSE_INVALID");
  } catch {
    return runtime.safeResult("RELEASE_BLOCKER", "D3_HOST_RESPONSE_INVALID");
  }
}

function brokerResultFromProcess(
  result: D3ProcessResult,
  runtime: D3HostBrokerRuntime,
): D3HostSafeResult {
  if (errorCode(result.error) === "ETIMEDOUT") {
    return runtime.safeResult("RELEASE_BLOCKER", "D3_HOST_TIMEOUT");
  }
  if (result.error !== undefined || result.status !== 0) {
    return runtime.safeResult("RELEASE_BLOCKER", "D3_HOST_PROCESS_FAILED");
  }
  if (
    typeof result.stdout !== "string" ||
    Buffer.byteLength(result.stdout, "utf8") > D3_HOST_RESPONSE_MAX_BYTES
  ) {
    return runtime.safeResult("RELEASE_BLOCKER", "D3_HOST_RESPONSE_INVALID");
  }
  try {
    return runtime.parseSafeResult(JSON.parse(result.stdout)) ??
      runtime.safeResult("RELEASE_BLOCKER", "D3_HOST_RESPONSE_INVALID");
  } catch {
    return runtime.safeResult("RELEASE_BLOCKER", "D3_HOST_RESPONSE_INVALID");
  }
}

function withTemporaryCleanup(
  result: D3HostSafeResult,
  fileSystem: D3HostFileSystem,
  directory: string,
  safeResult: D3BundleSafeResultFactory,
): D3HostSafeResult {
  try {
    fileSystem.removeDirectory(directory);
    return result;
  } catch {
    return safeResult("RELEASE_BLOCKER", "D3_CLEANUP_FAILED", false, "RELEASE_BLOCKER");
  }
}

function isTemporaryDirectoryOutsideRuntimeRoot(
  directory: string,
  runtimeRoot: string | null,
  fileSystem: D3HostFileSystem,
): boolean {
  if (runtimeRoot === null) return false;
  try {
    const canonicalDirectory = fileSystem.realpath(directory);
    const canonicalRuntimeRoot = fileSystem.realpath(runtimeRoot);
    const directoryStats = fileSystem.stat(canonicalDirectory);
    const runtimeRootStats = fileSystem.stat(canonicalRuntimeRoot);
    return (
      directoryStats.isDirectory() &&
      runtimeRootStats.isDirectory() &&
      !pathIsWithin(canonicalRuntimeRoot, canonicalDirectory)
    );
  } catch {
    return false;
  }
}

function configuredRuntimeRoot(
  environment: NodeJS.ProcessEnv,
  override?: string,
): string | null {
  const value = override ?? environment.AWOP_RUNTIME_ROOT;
  if (
    typeof value !== "string" ||
    value.trim() === "" ||
    /[\u0000-\u001f\u007f]/u.test(value)
  ) {
    return null;
  }
  return value.trim();
}

export function runD3HostSideAttempt(
  options: D3HostRunnerOptions,
  runtimeRootOverride: string | undefined,
  runtime: D3HostBrokerRuntime,
): D3HostSafeResult {
  const environment = options.env ?? process.env;
  if (
    (options.platform ?? process.platform) !== "darwin" ||
    (options.arch ?? process.arch) !== "arm64"
  ) {
    return runtime.safeResult("NOT_RUN", "D3_UNSUPPORTED_PLATFORM");
  }
  const configuredPath = configuredBundlePath(environment);
  if (configuredPath === null) {
    return runtime.safeResult("NOT_RUN", "D3_HOST_BUNDLE_NOT_CONFIGURED");
  }
  if (!isAbsolute(configuredPath) || /[\u0000-\u001f\u007f]/u.test(configuredPath)) {
    return runtime.safeResult("NOT_RUN", "D3_HOST_BUNDLE_INVALID");
  }

  const fileSystem = runtime.fileSystem;
  const runtimeRoot = configuredRuntimeRoot(environment, runtimeRootOverride);
  let directory: string | undefined;
  try {
    directory = fileSystem.makeTemporaryDirectory();
    fileSystem.setPrivatePermissions(directory);
  } catch {
    if (directory !== undefined) {
      try {
        fileSystem.removeDirectory(directory);
      } catch {
        // The safe result below remains a blocker even when cleanup cannot be confirmed.
      }
    }
    return runtime.safeResult("RELEASE_BLOCKER", "D3_TEMPORARY_AREA_UNAVAILABLE");
  }

  let result: D3HostSafeResult = runtime.safeResult(
    "RELEASE_BLOCKER",
    "D3_TEMPORARY_AREA_UNAVAILABLE",
  );
  try {
    if (!isTemporaryDirectoryOutsideRuntimeRoot(directory, runtimeRoot, fileSystem)) {
      return withTemporaryCleanup(
        result,
        fileSystem,
        directory,
        runtime.safeResult,
      );
    }

    const requestIdFactory =
      runtime.requestIdFactory ?? (() => randomUUID().replaceAll("-", ""));
    const request = runtime.createRequest(requestIdFactory());
    const requestText = JSON.stringify(request) + "\n";
    fileSystem.writeFile(join(directory, D3_REQUEST_FILE), requestText);

    const brokerResult = runtime.processRunner(
      process.execPath,
      [runtime.brokerScript],
      {
        ...commandOptions(
          runtime.buildBrokerEnvironment(environment, configuredPath),
          ["pipe", "pipe", "ignore"],
        ),
        input: requestText,
        timeout: D3_HOST_TIMEOUT_MS,
        maxBuffer: D3_HOST_MAX_BUFFER_BYTES,
      },
    );
    result = brokerResultFromProcess(brokerResult, runtime);
    fileSystem.writeFile(
      join(directory, D3_RESPONSE_FILE),
      JSON.stringify(result) + "\n",
    );
    const persisted = runtime.parseSafeResult(
      JSON.parse(fileSystem.readFile(join(directory, D3_RESPONSE_FILE))),
    );
    if (persisted === null) {
      result = runtime.safeResult("RELEASE_BLOCKER", "D3_HOST_RESPONSE_INVALID");
    } else {
      result = persisted;
    }
  } catch {
    result = runtime.safeResult("RELEASE_BLOCKER", "D3_TEMPORARY_AREA_UNAVAILABLE");
  }
  return withTemporaryCleanup(result, fileSystem, directory, runtime.safeResult);
}
