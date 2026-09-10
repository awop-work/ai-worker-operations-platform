import {
  extname,
  isAbsolute,
  join,
  relative,
  resolve,
} from "node:path";

import type {
  D3HostFileSystem,
  D3HostSafeResult,
  D3ProcessOptions,
  D3ProcessResult,
  D3ProcessRunner,
  D3ReasonCode,
  D3SafeStatus,
} from "./macos-d3-host-runner.js";

export const D3_HOST_BUNDLE_PATH_ENV = "AWOP_D3_HOST_BUNDLE_PATH" as const;
export const D3_HOST_PROTOCOL_INFO_KEY = "AWOPD3HostProtocolVersion" as const;
export const D3_HOST_PROTOCOL_VERSION = "1" as const;
export const D3_HOST_EXECUTABLE_NAME = "AWOPSandboxHost" as const;
export const D3_CHILD_EXECUTABLE_NAME = "AWOPSandboxChild" as const;
export const D3_BRIDGE_EXECUTABLE_NAME = "AWOPKeychainBridge" as const;

export const D3_HOST_RESPONSE_MAX_BYTES = 16_384 as const;

const D3_MAX_MACOS_VERSION_BYTES = 64 as const;
const D3_SUPPORTED_MACOS_MAJOR = 26 as const;

export type D3BundleLayout = Readonly<{
  bundlePath: string;
  hostPath: string;
  childPath: string;
  bridgePath: string;
  profilePath: string;
  infoPath: string;
}>;

export type D3BundlePreflight =
  | Readonly<{ ok: true; layout: D3BundleLayout }>
  | Readonly<{ ok: false; result: D3HostSafeResult }>;

export type D3BundleEnvironmentBuilder = (
  sourceEnvironment: NodeJS.ProcessEnv,
) => NodeJS.ProcessEnv;

export type D3BundleSafeResultFactory = (
  status: D3SafeStatus,
  reasonCode: D3ReasonCode,
  matched?: boolean,
  cleanup?: D3SafeStatus,
) => D3HostSafeResult;

type D3BundleInfo = Readonly<{
  bundleIdentifier: string;
}>;

type D3ApplicationIdentity = Readonly<{
  prefix: string;
  bundleIdentifier: string;
}>;

type D3ProvisioningProfile = Readonly<{
  applicationIdentity: D3ApplicationIdentity;
  applicationIdentifierPrefix: string;
  teamIdentifier: string;
}>;

type D3PlistTag =
  | "string"
  | "array"
  | "dict"
  | "true"
  | "false"
  | "integer"
  | "real"
  | "date"
  | "data";

type D3PlistElement = Readonly<{
  tag: D3PlistTag;
  text: string;
  end: number;
}>;

export function configuredBundlePath(environment: NodeJS.ProcessEnv): string | null {
  const value = environment[D3_HOST_BUNDLE_PATH_ENV];
  if (typeof value !== "string" || value.trim() === "") return null;
  return value.trim();
}

export function pathIsWithin(parent: string, candidate: string): boolean {
  const value = relative(resolve(parent), resolve(candidate));
  return value === "" || (!value.startsWith("..") && !isAbsolute(value));
}

function safeFile(
  path: string,
  bundlePath: string,
  fileSystem: D3HostFileSystem,
  executable: boolean,
): boolean {
  try {
    const canonical = fileSystem.realpath(path);
    const stats = fileSystem.stat(canonical);
    return (
      pathIsWithin(bundlePath, canonical) &&
      stats.isFile() &&
      (!executable || (stats.mode & 0o111) !== 0)
    );
  } catch {
    return false;
  }
}

function bundleLayout(
  configuredPath: string,
  fileSystem: D3HostFileSystem,
): D3BundleLayout | null {
  if (!isAbsolute(configuredPath) || /[\u0000-\u001f\u007f]/u.test(configuredPath)) {
    return null;
  }
  try {
    const bundlePath = fileSystem.realpath(configuredPath);
    const bundleStats = fileSystem.stat(bundlePath);
    if (!bundleStats.isDirectory() || extname(bundlePath) !== ".app") return null;

    const contentsPath = join(bundlePath, "Contents");
    const macOsPath = join(contentsPath, "MacOS");
    const hostPath = join(macOsPath, D3_HOST_EXECUTABLE_NAME);
    const childPath = join(macOsPath, D3_CHILD_EXECUTABLE_NAME);
    const bridgePath = join(macOsPath, D3_BRIDGE_EXECUTABLE_NAME);
    const profilePath = join(contentsPath, "embedded.provisionprofile");
    const infoPath = join(contentsPath, "Info.plist");

    if (
      !safeFile(hostPath, bundlePath, fileSystem, true) ||
      !safeFile(childPath, bundlePath, fileSystem, true) ||
      !safeFile(bridgePath, bundlePath, fileSystem, true) ||
      !safeFile(profilePath, bundlePath, fileSystem, false) ||
      !safeFile(infoPath, bundlePath, fileSystem, false)
    ) {
      return null;
    }

    return Object.freeze({
      bundlePath,
      hostPath: fileSystem.realpath(hostPath),
      childPath: fileSystem.realpath(childPath),
      bridgePath: fileSystem.realpath(bridgePath),
      profilePath: fileSystem.realpath(profilePath),
      infoPath: fileSystem.realpath(infoPath),
    });
  } catch {
    return null;
  }
}

function successful(result: D3ProcessResult): boolean {
  return result.error === undefined && result.status === 0;
}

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

function hasPlistStructure(value: string): boolean {
  const text = value.trim();
  return (
    text.startsWith("<?xml") &&
    text.includes("<plist") &&
    text.includes("<dict") &&
    text.includes("</dict>") &&
    text.includes("</plist>")
  );
}

function plistElementAt(value: string, offset: number): D3PlistElement | null {
  const tail = value.slice(offset);
  const opening = tail.match(/^\s*<(string|array|dict|true|false|integer|real|date|data)(?:\s*\/>|>)/u);
  if (!opening || opening[1] === undefined) return null;
  const tag = opening[1] as D3PlistTag;
  const contentStart = offset + opening[0].length;
  const openingToken = opening[0].trimStart();
  if (tag === "true" || tag === "false") {
    return /\/>$/u.test(openingToken)
      ? Object.freeze({ tag, text: "", end: contentStart })
      : null;
  }
  if (tag !== "array" && tag !== "dict") {
    const closingTag = "</" + tag + ">";
    const closing = value.indexOf(closingTag, contentStart);
    if (closing < 0) return null;
    return Object.freeze({
      tag,
      text: value.slice(contentStart, closing),
      end: closing + closingTag.length,
    });
  }

  const stack: Array<"array" | "dict"> = [tag];
  const tokenPattern = /<(\/?)((?:array)|(?:dict))(?:\s*\/>|>)/gu;
  tokenPattern.lastIndex = contentStart;
  let match: RegExpExecArray | null;
  while ((match = tokenPattern.exec(value)) !== null) {
    const closing = match[1] === "/";
    const childTag = match[2] as "array" | "dict";
    const token = match[0];
    const selfClosing = /\/>$/u.test(token);
    if (selfClosing) continue;
    if (closing) {
      if (stack.at(-1) !== childTag) return null;
      stack.pop();
      if (stack.length === 0) {
        return Object.freeze({
          tag,
          text: value.slice(contentStart, match.index),
          end: match.index + token.length,
        });
      }
    } else {
      stack.push(childTag);
    }
  }
  return null;
}

function plistElementAfterKey(value: string, key: string): D3PlistElement | null {
  const plistOpen = value.match(/<plist(?:\s[^>]*)?>/u);
  const root = plistOpen?.index === undefined
    ? null
    : plistElementAt(value, plistOpen.index + plistOpen[0].length);
  const dictionary = plistOpen?.index === undefined
    ? value
    : root?.tag === "dict"
      ? root.text
      : null;
  if (dictionary === null) return null;

  let offset = 0;
  let found: D3PlistElement | null = null;
  while (offset < dictionary.length) {
    if (dictionary.slice(offset).trim() === "") break;
    const keyMatch = dictionary.slice(offset).match(/^\s*<key>([^<]*)<\/key>/u);
    if (!keyMatch || keyMatch[1] === undefined) return null;
    const element = plistElementAt(dictionary, offset + keyMatch[0].length);
    if (!element) return null;
    if (keyMatch[1] === key) {
      if (found !== null) return null;
      found = element;
    }
    offset = element.end;
  }
  return found;
}

function plistStringValue(value: string, key: string): string | null {
  const element = plistElementAfterKey(value, key);
  if (!element || element.tag !== "string") return null;
  const text = element.text.trim();
  return text === "" ? null : text;
}

function plistStringArray(element: D3PlistElement): readonly string[] | null {
  if (element.tag !== "array") return null;
  const values: string[] = [];
  let offset = 0;
  while (offset < element.text.length) {
    if (element.text.slice(offset).trim() === "") break;
    const child = plistElementAt(element.text, offset);
    if (!child || child.tag !== "string") return null;
    const text = child.text.trim();
    if (text === "") return null;
    values.push(text);
    offset = child.end;
  }
  return values;
}

function plistStringArrayValue(value: string, key: string): readonly string[] | null {
  const element = plistElementAfterKey(value, key);
  return element ? plistStringArray(element) : null;
}

function plistBooleanValue(value: string, key: string, expected: "true" | "false"): boolean {
  return plistElementAfterKey(value, key)?.tag === expected;
}

function validAppleIdentityComponent(value: string): boolean {
  return /^[A-Z0-9]{10}$/u.test(value);
}

function validBundleIdentifier(value: string): boolean {
  return value.length <= 255 &&
    /^[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)*$/u.test(value);
}

function parseApplicationIdentity(value: string | null): D3ApplicationIdentity | null {
  if (value === null) return null;
  const separator = value.indexOf(".");
  if (separator <= 0 || separator === value.length - 1) return null;
  const prefix = value.slice(0, separator);
  const bundleIdentifier = value.slice(separator + 1);
  if (!validAppleIdentityComponent(prefix) || !validBundleIdentifier(bundleIdentifier)) {
    return null;
  }
  return Object.freeze({ prefix, bundleIdentifier });
}

function infoPlistDeclaresHostProtocol(
  path: string,
  environment: NodeJS.ProcessEnv,
  processRunner: D3ProcessRunner,
): D3BundleInfo | null {
  const result = processRunner(
    "/usr/bin/plutil",
    ["-convert", "xml1", "-o", "-", path],
    {
      ...commandOptions(environment, ["ignore", "pipe", "ignore"]),
      maxBuffer: D3_HOST_RESPONSE_MAX_BYTES,
    },
  );
  if (!successful(result) || typeof result.stdout !== "string" || !hasPlistStructure(result.stdout)) {
    return null;
  }
  if (
    plistStringValue(result.stdout, "CFBundleExecutable") !== D3_HOST_EXECUTABLE_NAME ||
    plistStringValue(result.stdout, D3_HOST_PROTOCOL_INFO_KEY) !== D3_HOST_PROTOCOL_VERSION
  ) {
    return null;
  }
  const bundleIdentifier = plistStringValue(result.stdout, "CFBundleIdentifier");
  if (bundleIdentifier === null || !validBundleIdentifier(bundleIdentifier)) return null;
  return Object.freeze({ bundleIdentifier });
}

function readEntitlements(
  path: string,
  environment: NodeJS.ProcessEnv,
  processRunner: D3ProcessRunner,
): string | null {
  const result = processRunner(
    "/usr/bin/codesign",
    ["--display", "--entitlements", "-", "--xml", path],
    commandOptions(environment, ["ignore", "pipe", "ignore"]),
  );
  if (!successful(result) || typeof result.stdout !== "string") return null;
  return result.stdout;
}

function decodeProvisioningProfile(value: string): D3ProvisioningProfile | null {
  if (!hasPlistStructure(value)) return null;
  const entitlements = plistElementAfterKey(value, "Entitlements");
  if (!entitlements || entitlements.tag !== "dict") return null;
  const applicationIdentity = parseApplicationIdentity(
    plistStringValue(entitlements.text, "com.apple.application-identifier"),
  );
  const teamIdentifier = plistStringValue(
    entitlements.text,
    "com.apple.developer.team-identifier",
  );
  const profileTeams = plistStringArrayValue(value, "TeamIdentifier");
  const applicationPrefixes = plistStringArrayValue(value, "ApplicationIdentifierPrefix");
  const profileTeamIdentifier = profileTeams?.[0] ?? null;
  const applicationIdentifierPrefix = applicationPrefixes?.[0] ?? null;
  if (
    !applicationIdentity ||
    teamIdentifier === null ||
    !validAppleIdentityComponent(teamIdentifier) ||
    profileTeams === null ||
    profileTeams.length !== 1 ||
    profileTeamIdentifier === null ||
    !validAppleIdentityComponent(profileTeamIdentifier) ||
    applicationPrefixes === null ||
    applicationPrefixes.length !== 1 ||
    applicationIdentifierPrefix === null ||
    !validAppleIdentityComponent(applicationIdentifierPrefix) ||
    profileTeamIdentifier !== teamIdentifier ||
    applicationIdentity.prefix !== applicationIdentifierPrefix
  ) {
    return null;
  }
  return Object.freeze({
    applicationIdentity,
    applicationIdentifierPrefix,
    teamIdentifier,
  });
}

function signedComponentIdentity(
  value: string,
  expected: D3ProvisioningProfile,
): boolean {
  const identity = parseApplicationIdentity(
    plistStringValue(value, "com.apple.application-identifier"),
  );
  return identity !== null &&
    identity.prefix === expected.applicationIdentifierPrefix &&
    identity.bundleIdentifier === expected.applicationIdentity.bundleIdentifier &&
    plistStringValue(value, "com.apple.developer.team-identifier") === expected.teamIdentifier;
}

function macOsVersionIsSupported(
  environment: NodeJS.ProcessEnv,
  processRunner: D3ProcessRunner,
): boolean {
  const result = processRunner(
    "/usr/bin/sw_vers",
    ["-productVersion"],
    {
      ...commandOptions(environment, ["ignore", "pipe", "ignore"]),
      maxBuffer: D3_MAX_MACOS_VERSION_BYTES,
    },
  );
  if (!successful(result) || typeof result.stdout !== "string") return false;
  const version = result.stdout.trim();
  return new RegExp(
    "^" + String(D3_SUPPORTED_MACOS_MAJOR) + "\\.\\d+(?:\\.\\d+)?$",
    "u",
  ).test(version);
}

function verifyBundle(
  layout: D3BundleLayout,
  environment: NodeJS.ProcessEnv,
  processRunner: D3ProcessRunner,
  safeResult: D3BundleSafeResultFactory,
): D3HostSafeResult | null {
  const signature = processRunner(
    "/usr/bin/codesign",
    ["--verify", "--deep", "--strict", layout.bundlePath],
    commandOptions(environment, ["ignore", "ignore", "ignore"]),
  );
  if (!successful(signature)) return safeResult("NOT_RUN", "D3_SIGNATURE_INVALID");

  for (const path of [layout.hostPath, layout.childPath, layout.bridgePath]) {
    const individualSignature = processRunner(
      "/usr/bin/codesign",
      ["--verify", "--strict", path],
      commandOptions(environment, ["ignore", "ignore", "ignore"]),
    );
    if (!successful(individualSignature)) return safeResult("NOT_RUN", "D3_SIGNATURE_INVALID");
  }

  const profile = processRunner(
    "/usr/bin/security",
    ["cms", "-D", "-i", layout.profilePath],
    {
      ...commandOptions(environment, ["ignore", "pipe", "ignore"]),
      maxBuffer: D3_HOST_RESPONSE_MAX_BYTES,
    },
  );
  if (!successful(profile) || typeof profile.stdout !== "string") {
    return safeResult("NOT_RUN", "D3_PROVISIONING_PROFILE_INVALID");
  }
  const decodedProfile = decodeProvisioningProfile(profile.stdout);
  const info = infoPlistDeclaresHostProtocol(layout.infoPath, environment, processRunner);
  if (info === null) return safeResult("NOT_RUN", "D3_HOST_PROTOCOL_UNAVAILABLE");
  if (
    decodedProfile === null ||
    decodedProfile.applicationIdentity.bundleIdentifier !== info.bundleIdentifier
  ) {
    return safeResult("NOT_RUN", "D3_PROVISIONING_PROFILE_INVALID");
  }

  const hostEntitlements = readEntitlements(layout.hostPath, environment, processRunner);
  const childEntitlements = readEntitlements(layout.childPath, environment, processRunner);
  const bridgeEntitlements = readEntitlements(layout.bridgePath, environment, processRunner);
  if (
    hostEntitlements === null ||
    childEntitlements === null ||
    bridgeEntitlements === null ||
    !hasPlistStructure(hostEntitlements) ||
    !hasPlistStructure(childEntitlements) ||
    !hasPlistStructure(bridgeEntitlements) ||
    !plistBooleanValue(hostEntitlements, "com.apple.security.app-sandbox", "true") ||
    !plistBooleanValue(childEntitlements, "com.apple.security.app-sandbox", "true") ||
    !plistBooleanValue(childEntitlements, "com.apple.security.inherit", "true") ||
    !plistBooleanValue(bridgeEntitlements, "com.apple.security.app-sandbox", "true") ||
    !signedComponentIdentity(hostEntitlements, decodedProfile) ||
    !signedComponentIdentity(childEntitlements, decodedProfile) ||
    !signedComponentIdentity(bridgeEntitlements, decodedProfile)
  ) {
    return safeResult("NOT_RUN", "D3_ENTITLEMENTS_INVALID");
  }

  return null;
}

export function preflightD3HostBundle(
  environment: NodeJS.ProcessEnv,
  platform: NodeJS.Platform,
  arch: string,
  fileSystem: D3HostFileSystem,
  processRunner: D3ProcessRunner,
  buildHostEnvironment: D3BundleEnvironmentBuilder,
  safeResult: D3BundleSafeResultFactory,
): D3BundlePreflight {
  if (platform !== "darwin" || arch !== "arm64") {
    return Object.freeze({
      ok: false,
      result: safeResult("NOT_RUN", "D3_UNSUPPORTED_PLATFORM"),
    });
  }

  const configuredPath = configuredBundlePath(environment);
  if (configuredPath === null) {
    return Object.freeze({
      ok: false,
      result: safeResult("NOT_RUN", "D3_HOST_BUNDLE_NOT_CONFIGURED"),
    });
  }
  const layout = bundleLayout(configuredPath, fileSystem);
  if (layout === null) {
    return Object.freeze({
      ok: false,
      result: safeResult("NOT_RUN", "D3_HOST_LAYOUT_INVALID"),
    });
  }
  const hostEnvironment = buildHostEnvironment(environment);
  if (!macOsVersionIsSupported(hostEnvironment, processRunner)) {
    return Object.freeze({
      ok: false,
      result: safeResult("NOT_RUN", "D3_UNSUPPORTED_PLATFORM"),
    });
  }
  const verificationFailure = verifyBundle(
    layout,
    hostEnvironment,
    processRunner,
    safeResult,
  );
  if (verificationFailure !== null) {
    return Object.freeze({ ok: false, result: verificationFailure });
  }
  return Object.freeze({ ok: true, layout });
}
