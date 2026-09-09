import {
  createKeychainItemIdentity,
  type RunnerCredentialBinding,
} from "./credential-contract.js";
import {
  createKeychainCredentialStore,
  type KeychainCredentialStore,
} from "./keychain-credential-store.js";
import {
  installRunnerDistribution,
  uninstallRunnerDistribution,
  updateRunnerDistribution,
  type RunnerInstallHostPort,
  type RunnerInstallOptions,
  type RunnerInstallResult,
  type RunnerStateMigrator,
  type RunnerUninstallCredentialPort,
  type RunnerUninstallResult,
  type RunnerUninstallServerPort,
} from "./installation-lifecycle.js";

export type RunnerInstallationCredentialStore = Pick<
  KeychainCredentialStore,
  "delete"
>;

export type RunnerInstallationCompositionOptions = Readonly<{
  binding: RunnerCredentialBinding;
  stateMigrator: RunnerStateMigrator;
  serverPort: RunnerUninstallServerPort;
  homeDirectory?: string;
  installRoot?: string;
  verifyDistribution?: RunnerInstallOptions["verifyDistribution"];
  hostPort?: RunnerInstallHostPort;
  credentialStore?: RunnerInstallationCredentialStore;
}>;

export type RunnerInstallationComposition = Readonly<{
  install(distributionDirectory: string): Promise<RunnerInstallResult>;
  update(distributionDirectory: string): Promise<RunnerInstallResult>;
  uninstall(): Promise<RunnerUninstallResult>;
}>;

function hasMethod(value: unknown, method: string): boolean {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  try {
    return typeof Reflect.get(value, method) === "function";
  } catch {
    return false;
  }
}

function assertCompositionDependencies(
  options: RunnerInstallationCompositionOptions,
): void {
  if (
    !hasMethod(options.stateMigrator, "migrate") ||
    !hasMethod(options.serverPort, "revokeRunner") ||
    (options.hostPort !== undefined &&
      (!hasMethod(options.hostPort, "registerLaunchAgent") ||
        !hasMethod(options.hostPort, "unregisterLaunchAgent") ||
        !hasMethod(options.hostPort, "assertSupportedPlatform"))) ||
    (options.credentialStore !== undefined &&
      !hasMethod(options.credentialStore, "delete"))
  ) {
    throw new TypeError("Runner installation dependencies are unavailable.");
  }
}

function credentialRemovalError(): Error {
  return new Error("Runner Device Credential removal failed.");
}

export function createRunnerUninstallCredentialPort(
  binding: RunnerCredentialBinding,
  store: RunnerInstallationCredentialStore =
    createKeychainCredentialStore(binding),
): RunnerUninstallCredentialPort {
  const identity = createKeychainItemIdentity(binding);
  if (!hasMethod(store, "delete")) {
    throw new TypeError("Runner Credential store is unavailable.");
  }

  return Object.freeze({
    async removeDeviceCredential(): Promise<void> {
      let result: ReturnType<RunnerInstallationCredentialStore["delete"]>;
      try {
        result = store.delete(identity);
      } catch {
        throw credentialRemovalError();
      }
      if (result.ok || result.reasonCode === "CREDENTIAL_NOT_FOUND") {
        return;
      }
      throw credentialRemovalError();
    },
  });
}

function commonInstallOptions(
  options: RunnerInstallationCompositionOptions,
): Omit<RunnerInstallOptions, "distributionDirectory"> {
  return Object.freeze({
    ...(options.homeDirectory === undefined
      ? {}
      : { homeDirectory: options.homeDirectory }),
    ...(options.installRoot === undefined
      ? {}
      : { installRoot: options.installRoot }),
    ...(options.verifyDistribution === undefined
      ? {}
      : { verifyDistribution: options.verifyDistribution }),
    ...(options.hostPort === undefined ? {} : { hostPort: options.hostPort }),
    stateMigrator: options.stateMigrator,
  });
}

export function createRunnerInstallationComposition(
  options: RunnerInstallationCompositionOptions,
): RunnerInstallationComposition {
  assertCompositionDependencies(options);
  const installOptions = commonInstallOptions(options);
  const credentialPort = createRunnerUninstallCredentialPort(
    options.binding,
    options.credentialStore ?? createKeychainCredentialStore(options.binding),
  );

  return Object.freeze({
    install(distributionDirectory: string): Promise<RunnerInstallResult> {
      return installRunnerDistribution({
        ...installOptions,
        distributionDirectory,
      });
    },
    update(distributionDirectory: string): Promise<RunnerInstallResult> {
      return updateRunnerDistribution({
        ...installOptions,
        distributionDirectory,
      });
    },
    uninstall(): Promise<RunnerUninstallResult> {
      return uninstallRunnerDistribution({
        ...(options.homeDirectory === undefined
          ? {}
          : { homeDirectory: options.homeDirectory }),
        ...(options.installRoot === undefined
          ? {}
          : { installRoot: options.installRoot }),
        ...(options.hostPort === undefined ? {} : { hostPort: options.hostPort }),
        credentialPort,
        serverPort: options.serverPort,
      });
    },
  });
}
