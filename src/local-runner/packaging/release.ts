import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import {
  chmod,
  cp,
  lstat,
  mkdir,
  mkdtemp,
  readFile,
  realpath,
  rm,
  stat,
  symlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";

export const RUNNER_RELEASE_NODE_VERSION = "24.14.0" as const;
export const RUNNER_RELEASE_NODE_ARCHIVE =
  `node-v${RUNNER_RELEASE_NODE_VERSION}-darwin-arm64.tar.gz` as const;
export const RUNNER_RELEASE_NODE_SHA256 =
  "a1a54f46a750d2523d628d924aab61758a51c9dad3e0238beb14141be9615dd3" as const;
export const RUNNER_RELEASE_PLATFORM = "darwin" as const;
export const RUNNER_RELEASE_ARCHITECTURE = "arm64" as const;
export const RUNNER_RELEASE_APP_BUNDLE = "AWOP Runner.app" as const;
export const RUNNER_RELEASE_BUNDLE_IDENTIFIER = "app.awop.runner" as const;
export const RUNNER_RELEASE_LAUNCH_AGENT_EXECUTABLE =
  "bin/awop-runner" as const;

const RUNNER_NODE_ENTITLEMENTS = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>com.apple.security.cs.allow-jit</key>
  <true/>
</dict>
</plist>
`;

export type RunnerReleaseManifest = Readonly<{
  schemaVersion: 1;
  product: "AWOP Local Runner";
  version: string;
  platform: typeof RUNNER_RELEASE_PLATFORM;
  architecture: typeof RUNNER_RELEASE_ARCHITECTURE;
  protocolVersion: string;
  nodeRuntime: Readonly<{
    version: typeof RUNNER_RELEASE_NODE_VERSION;
    archive: typeof RUNNER_RELEASE_NODE_ARCHIVE;
    sha256: typeof RUNNER_RELEASE_NODE_SHA256;
  }>;
  appBundle: typeof RUNNER_RELEASE_APP_BUNDLE;
  launchAgentExecutable: typeof RUNNER_RELEASE_LAUNCH_AGENT_EXECUTABLE;
  signed: boolean;
  notarized: boolean;
}>;

type PackageManifest = Readonly<{
  name: string;
  version: string;
}>;

type BuildOptions = Readonly<{
  packageRoot: string;
  outputDirectory: string;
  nodeRuntimeRoot?: string;
  nodeArchive?: string;
}>;

function fail(message: string): never {
  throw new Error(message);
}

function run(command: string, args: readonly string[]): string {
  const result = spawnSync(command, [...args], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
  if (result.error !== undefined || result.status !== 0) {
    return fail(`Runner release command failed: ${basename(command)}.`);
  }
  return result.stdout.trim();
}

async function readJson<T>(path: string): Promise<T> {
  return JSON.parse(await readFile(path, "utf8")) as T;
}

function assertSafeVersion(value: unknown): asserts value is string {
  if (
    typeof value !== "string" ||
    !/^[0-9]+\.[0-9]+\.[0-9]+(?:-[0-9A-Za-z.-]+)?$/u.test(value)
  ) {
    return fail("Runner release version is invalid.");
  }
}

async function readRunnerPackage(packageRoot: string): Promise<PackageManifest> {
  const manifest = await readJson<Partial<PackageManifest>>(
    join(packageRoot, "package.json"),
  );
  if (manifest.name !== "@awop/runner") {
    return fail("Runner package manifest is invalid.");
  }
  assertSafeVersion(manifest.version);
  return Object.freeze({ name: manifest.name, version: manifest.version });
}

async function findProtocolPackageRoot(packageRoot: string): Promise<string> {
  let current = resolve(packageRoot);
  while (true) {
    const candidate = join(current, "node_modules", "@awop", "protocol");
    try {
      const manifest = await readJson<Partial<PackageManifest>>(
        join(candidate, "package.json"),
      );
      if (manifest.name === "@awop/protocol") {
        assertSafeVersion(manifest.version);
        return realpath(candidate);
      }
    } catch {
      // npm workspaces may hoist the package, so continue with the parent.
    }
    const parent = dirname(current);
    if (parent === current) {
      return fail("@awop/protocol is not installed for the Runner package.");
    }
    current = parent;
  }
}

async function sha256(path: string): Promise<string> {
  return createHash("sha256").update(await readFile(path)).digest("hex");
}

async function assertExecutable(path: string): Promise<void> {
  const value = await stat(path);
  if (!value.isFile() || (value.mode & 0o111) === 0) {
    return fail("Runner release executable is unavailable.");
  }
}

async function validateNodeRuntime(runtimeRoot: string): Promise<string> {
  const root = await realpath(runtimeRoot);
  const nodePath = join(root, "bin", "node");
  await assertExecutable(nodePath);
  const version = run(nodePath, ["--version"]);
  const target = run(nodePath, [
    "--input-type=module",
    "--eval",
    "process.stdout.write(`${process.platform}/${process.arch}`)",
  ]);
  if (
    version !== `v${RUNNER_RELEASE_NODE_VERSION}` ||
    target !== `${RUNNER_RELEASE_PLATFORM}/${RUNNER_RELEASE_ARCHITECTURE}`
  ) {
    return fail(
      "Runner Node.js runtime does not match the pinned release target.",
    );
  }
  return root;
}

async function runtimeFromArchive(archive: string): Promise<{
  root: string;
  cleanup: () => Promise<void>;
}> {
  if ((await sha256(archive)) !== RUNNER_RELEASE_NODE_SHA256) {
    return fail(
      "Runner Node.js archive checksum does not match the pinned release.",
    );
  }
  const temporaryDirectory = await mkdtemp(
    join(tmpdir(), "awop-runner-node-runtime-"),
  );
  try {
    run("/usr/bin/tar", ["-xzf", archive, "-C", temporaryDirectory]);
    const runtimeRoot = join(
      temporaryDirectory,
      `node-v${RUNNER_RELEASE_NODE_VERSION}-darwin-arm64`,
    );
    await validateNodeRuntime(runtimeRoot);
    return {
      root: runtimeRoot,
      cleanup: () => rm(temporaryDirectory, { recursive: true, force: true }),
    };
  } catch (error: unknown) {
    await rm(temporaryDirectory, { recursive: true, force: true });
    throw error;
  }
}

function infoPlist(version: string): string {
  return `<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">\n<plist version="1.0">\n<dict>\n  <key>CFBundleDevelopmentRegion</key><string>en</string>\n  <key>CFBundleExecutable</key><string>awop-runner</string>\n  <key>CFBundleIdentifier</key><string>${RUNNER_RELEASE_BUNDLE_IDENTIFIER}</string>\n  <key>CFBundleInfoDictionaryVersion</key><string>6.0</string>\n  <key>CFBundleName</key><string>AWOP Runner</string>\n  <key>CFBundlePackageType</key><string>APPL</string>\n  <key>CFBundleShortVersionString</key><string>${version}</string>\n  <key>CFBundleVersion</key><string>${version}</string>\n  <key>LSUIElement</key><true/>\n</dict>\n</plist>\n`;
}

async function copyProtocolRuntime(
  packageRoot: string,
  appRoot: string,
): Promise<string> {
  const protocolRoot = await findProtocolPackageRoot(packageRoot);
  const protocolManifest = await readJson<Partial<PackageManifest>>(
    join(protocolRoot, "package.json"),
  );
  assertSafeVersion(protocolManifest.version);
  const target = join(appRoot, "node_modules", "@awop", "protocol");
  await mkdir(target, { recursive: true });
  await cp(join(protocolRoot, "package.json"), join(target, "package.json"));
  await cp(join(protocolRoot, "dist"), join(target, "dist"), {
    recursive: true,
  });
  return protocolManifest.version;
}

async function writeReleaseManifest(
  distributionDirectory: string,
  manifest: RunnerReleaseManifest,
): Promise<void> {
  await writeFile(
    join(distributionDirectory, "RELEASE-MANIFEST.json"),
    `${JSON.stringify(manifest, null, 2)}\n`,
    "utf8",
  );
}

async function createZip(
  distributionDirectory: string,
  zipPath: string,
): Promise<void> {
  await rm(zipPath, { force: true });
  run("/usr/bin/ditto", [
    "-c",
    "-k",
    "--sequesterRsrc",
    "--keepParent",
    distributionDirectory,
    zipPath,
  ]);
}

async function writeChecksum(zipPath: string): Promise<string> {
  const checksum = await sha256(zipPath);
  await writeFile(
    `${zipPath}.sha256`,
    `${checksum}  ${basename(zipPath)}\n`,
    "utf8",
  );
  return checksum;
}

function launcherTarget(): string {
  return join(
    "..",
    RUNNER_RELEASE_APP_BUNDLE,
    "Contents",
    "MacOS",
    "awop-runner",
  );
}

async function createSignedHostLauncher(
  distributionDirectory: string,
): Promise<void> {
  const launcherPath = join(
    distributionDirectory,
    RUNNER_RELEASE_LAUNCH_AGENT_EXECUTABLE,
  );
  await symlink(launcherTarget(), launcherPath, "file");
}

async function assertSignedHostLauncher(
  distributionDirectory: string,
  host: string,
): Promise<void> {
  const launcherPath = join(
    distributionDirectory,
    RUNNER_RELEASE_LAUNCH_AGENT_EXECUTABLE,
  );
  const launcherStat = await lstat(launcherPath);
  if (!launcherStat.isSymbolicLink()) {
    return fail("Runner LaunchAgent executable is invalid.");
  }
  const [launcherCanonical, hostCanonical] = await Promise.all([
    realpath(launcherPath),
    realpath(host),
  ]);
  if (launcherCanonical !== hostCanonical) {
    return fail("Runner LaunchAgent executable is invalid.");
  }
  await assertExecutable(launcherPath);
}

export async function buildUnsignedRunnerDistribution(
  options: BuildOptions,
): Promise<Readonly<{ distributionDirectory: string; zipPath: string }>> {
  if (
    process.platform !== RUNNER_RELEASE_PLATFORM ||
    process.arch !== RUNNER_RELEASE_ARCHITECTURE
  ) {
    return fail("Runner release packaging requires macOS on Apple Silicon.");
  }
  if (
    (options.nodeRuntimeRoot === undefined) ===
    (options.nodeArchive === undefined)
  ) {
    return fail("Specify exactly one Runner Node.js runtime source.");
  }

  const packageRoot = await realpath(options.packageRoot);
  const runnerPackage = await readRunnerPackage(packageRoot);
  const outputDirectory = resolve(options.outputDirectory);
  await mkdir(outputDirectory, { recursive: true });

  let cleanup = async (): Promise<void> => undefined;
  const runtimeRoot =
    options.nodeArchive !== undefined
      ? await runtimeFromArchive(resolve(options.nodeArchive)).then((runtime) => {
          cleanup = runtime.cleanup;
          return runtime.root;
        })
      : await validateNodeRuntime(resolve(options.nodeRuntimeRoot!));

  const distributionDirectory = join(
    outputDirectory,
    `awop-runner-${runnerPackage.version}`,
  );
  try {
    await rm(distributionDirectory, { recursive: true, force: true });
    const appBundle = join(distributionDirectory, RUNNER_RELEASE_APP_BUNDLE);
    const contents = join(appBundle, "Contents");
    const macos = join(contents, "MacOS");
    const resources = join(contents, "Resources");
    const appRoot = join(resources, "app");
    const nodeRoot = join(resources, "node");
    await mkdir(macos, { recursive: true });
    await mkdir(join(distributionDirectory, "bin"), { recursive: true });
    await mkdir(join(nodeRoot, "bin"), { recursive: true });
    await mkdir(appRoot, { recursive: true });

    await assertExecutable(join(packageRoot, "dist", "native", "runner-host"));
    await assertExecutable(
      join(packageRoot, "dist", "native", "keychain-bridge"),
    );
    await cp(
      join(packageRoot, "dist", "native", "runner-host"),
      join(macos, "awop-runner"),
    );
    await chmod(join(macos, "awop-runner"), 0o755);
    await cp(join(packageRoot, "dist"), join(appRoot, "dist"), {
      recursive: true,
    });
    await cp(join(packageRoot, "package.json"), join(appRoot, "package.json"));
    const protocolVersion = await copyProtocolRuntime(packageRoot, appRoot);

    await cp(join(runtimeRoot, "bin", "node"), join(nodeRoot, "bin", "node"));
    await chmod(join(nodeRoot, "bin", "node"), 0o755);
    await cp(join(runtimeRoot, "LICENSE"), join(nodeRoot, "LICENSE"));
    await writeFile(
      join(contents, "Info.plist"),
      infoPlist(runnerPackage.version),
    );
    await createSignedHostLauncher(distributionDirectory);

    await writeReleaseManifest(distributionDirectory, {
      schemaVersion: 1,
      product: "AWOP Local Runner",
      version: runnerPackage.version,
      platform: RUNNER_RELEASE_PLATFORM,
      architecture: RUNNER_RELEASE_ARCHITECTURE,
      protocolVersion,
      nodeRuntime: {
        version: RUNNER_RELEASE_NODE_VERSION,
        archive: RUNNER_RELEASE_NODE_ARCHIVE,
        sha256: RUNNER_RELEASE_NODE_SHA256,
      },
      appBundle: RUNNER_RELEASE_APP_BUNDLE,
      launchAgentExecutable: RUNNER_RELEASE_LAUNCH_AGENT_EXECUTABLE,
      signed: false,
      notarized: false,
    });

    const zipPath = join(
      outputDirectory,
      `awop-runner-${runnerPackage.version}-darwin-arm64-unsigned.zip`,
    );
    await createZip(distributionDirectory, zipPath);
    await writeChecksum(zipPath);
    return Object.freeze({ distributionDirectory, zipPath });
  } finally {
    await cleanup();
  }
}

async function readReleaseManifest(
  distributionDirectory: string,
): Promise<RunnerReleaseManifest> {
  const manifest = await readJson<RunnerReleaseManifest>(
    join(distributionDirectory, "RELEASE-MANIFEST.json"),
  );
  assertSafeVersion(manifest.version);
  if (
    manifest.schemaVersion !== 1 ||
    manifest.product !== "AWOP Local Runner" ||
    manifest.platform !== RUNNER_RELEASE_PLATFORM ||
    manifest.architecture !== RUNNER_RELEASE_ARCHITECTURE ||
    manifest.nodeRuntime.version !== RUNNER_RELEASE_NODE_VERSION ||
    manifest.nodeRuntime.archive !== RUNNER_RELEASE_NODE_ARCHIVE ||
    manifest.nodeRuntime.sha256 !== RUNNER_RELEASE_NODE_SHA256 ||
    manifest.appBundle !== RUNNER_RELEASE_APP_BUNDLE ||
    manifest.launchAgentExecutable !== RUNNER_RELEASE_LAUNCH_AGENT_EXECUTABLE
  ) {
    return fail("Runner release manifest is invalid.");
  }
  return manifest;
}

export async function verifyRunnerDistribution(
  distributionDirectory: string,
  requireSigned: boolean,
): Promise<void> {
  const root = await realpath(distributionDirectory);
  const manifest = await readReleaseManifest(root);
  const appBundle = join(root, RUNNER_RELEASE_APP_BUNDLE);
  const host = join(appBundle, "Contents", "MacOS", "awop-runner");
  const node = join(appBundle, "Contents", "Resources", "node", "bin", "node");
  const keychain = join(
    appBundle,
    "Contents",
    "Resources",
    "app",
    "dist",
    "native",
    "keychain-bridge",
  );
  await assertExecutable(host);
  await assertExecutable(node);
  await assertExecutable(keychain);
  await assertSignedHostLauncher(root, host);
  if (run(node, ["--version"]) !== `v${RUNNER_RELEASE_NODE_VERSION}`) {
    return fail("Runner bundled Node.js version is invalid.");
  }
  const jitSmokeResult = run(node, [
    "--input-type=module",
    "--eval",
    "let value = 0; const increment = (input) => input + 1; for (let index = 0; index < 1_000_000; index += 1) value = increment(value); process.stdout.write(String(value));",
  ]);
  if (jitSmokeResult !== "1000000") {
    return fail("Runner bundled Node.js JIT smoke test failed.");
  }
  if (requireSigned) {
    if (!manifest.signed || !manifest.notarized) {
      return fail("Runner release is not marked signed and notarized.");
    }
    run("/usr/bin/codesign", ["--verify", "--deep", "--strict", appBundle]);
    run("/usr/sbin/spctl", ["--assess", "--type", "execute", appBundle]);
    run("/usr/bin/xcrun", ["stapler", "validate", appBundle]);
  }
}

export async function signAndNotarizeRunnerDistribution(
  distributionDirectory: string,
  outputDirectory: string,
): Promise<Readonly<{ zipPath: string; checksum: string }>> {
  const signingIdentity = process.env.AWOP_RUNNER_SIGNING_IDENTITY;
  const notaryProfile = process.env.AWOP_NOTARY_PROFILE;
  if (!signingIdentity || !notaryProfile) {
    return fail("Runner signing identity and notarization profile are required.");
  }
  const root = await realpath(distributionDirectory);
  const manifest = await readReleaseManifest(root);
  if (manifest.signed || manifest.notarized) {
    return fail("Runner release has already been signed.");
  }

  const appBundle = join(root, RUNNER_RELEASE_APP_BUNDLE);
  const host = join(appBundle, "Contents", "MacOS", "awop-runner");
  const node = join(appBundle, "Contents", "Resources", "node", "bin", "node");
  const keychain = join(
    appBundle,
    "Contents",
    "Resources",
    "app",
    "dist",
    "native",
    "keychain-bridge",
  );
  await assertSignedHostLauncher(root, host);
  const nodeEntitlements = join(root, ".node-entitlements.plist");
  await writeFile(nodeEntitlements, RUNNER_NODE_ENTITLEMENTS, "utf8");
  try {
    run("/usr/bin/codesign", [
      "--force",
      "--options",
      "runtime",
      "--timestamp",
      "--entitlements",
      nodeEntitlements,
      "--sign",
      signingIdentity,
      node,
    ]);
  } finally {
    await rm(nodeEntitlements, { force: true });
  }
  for (const target of [keychain, host]) {
    run("/usr/bin/codesign", [
      "--force",
      "--options",
      "runtime",
      "--timestamp",
      "--sign",
      signingIdentity,
      target,
    ]);
  }
  run("/usr/bin/codesign", [
    "--force",
    "--options",
    "runtime",
    "--timestamp",
    "--sign",
    signingIdentity,
    appBundle,
  ]);
  run("/usr/bin/codesign", ["--verify", "--deep", "--strict", appBundle]);

  const temporaryDirectory = await mkdtemp(join(tmpdir(), "awop-notary-"));
  try {
    const submissionZip = join(temporaryDirectory, "awop-runner-notary.zip");
    await createZip(root, submissionZip);
    run("/usr/bin/xcrun", [
      "notarytool",
      "submit",
      submissionZip,
      "--keychain-profile",
      notaryProfile,
      "--wait",
    ]);
    run("/usr/bin/xcrun", ["stapler", "staple", appBundle]);
  } finally {
    await rm(temporaryDirectory, { recursive: true, force: true });
  }

  await writeReleaseManifest(root, {
    ...manifest,
    signed: true,
    notarized: true,
  });
  await verifyRunnerDistribution(root, true);

  const output = resolve(outputDirectory);
  await mkdir(output, { recursive: true });
  const zipPath = join(
    output,
    `awop-runner-${manifest.version}-darwin-arm64.zip`,
  );
  await createZip(root, zipPath);
  const checksum = await writeChecksum(zipPath);
  return Object.freeze({ zipPath, checksum });
}

function argumentValue(args: readonly string[], name: string): string | undefined {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : undefined;
}

function requiredArgument(args: readonly string[], name: string): string {
  return (
    argumentValue(args, name) ??
    fail(`Missing Runner release argument: ${name}.`)
  );
}

async function main(argv: readonly string[]): Promise<void> {
  const [command, ...args] = argv;
  const packageRoot = process.cwd();
  if (command === "build") {
    const outputDirectory = requiredArgument(args, "--output");
    const result = await buildUnsignedRunnerDistribution({
      packageRoot,
      outputDirectory,
      nodeRuntimeRoot: argumentValue(args, "--node-runtime"),
      nodeArchive: argumentValue(args, "--node-archive"),
    });
    process.stdout.write(`${JSON.stringify(result)}\n`);
    return;
  }
  if (command === "verify") {
    const distributionDirectory = requiredArgument(args, "--distribution");
    await verifyRunnerDistribution(
      distributionDirectory,
      args.includes("--require-signed"),
    );
    return;
  }
  if (command === "sign-notarize") {
    const distributionDirectory = requiredArgument(args, "--distribution");
    const outputDirectory = requiredArgument(args, "--output");
    const result = await signAndNotarizeRunnerDistribution(
      distributionDirectory,
      outputDirectory,
    );
    process.stdout.write(`${JSON.stringify(result)}\n`);
    return;
  }
  return fail("Runner release command is invalid.");
}

if (process.argv[1]?.endsWith("release.js")) {
  main(process.argv.slice(2)).catch((error: unknown) => {
    const message =
      error instanceof Error ? error.message : "Runner release failed.";
    process.stderr.write(`${message}\n`);
    process.exitCode = 1;
  });
}
