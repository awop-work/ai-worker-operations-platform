import { spawnSync } from "node:child_process";
import { createPrivateKey, randomUUID, X509Certificate, type KeyObject } from "node:crypto";
import { chmodSync, lstatSync, readFileSync, renameSync, unlinkSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { isAbsolute, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import {
  assertRepositoryPackage, parseEnvironmentFile, readLocalFile, readRequiredLocalFile,
  requireIgnoreRule, validateAppBaseUrl, validateExistingConfiguration,
} from "./setup-local-environment.js";

export const HTTPS_ORIGIN = "https://127.0.0.1:3000";
export type HttpsFiles = Readonly<{ certificate: string; key: string }>;

export function checkHttpsCertificate(files: HttpsFiles, now = Date.now()): string | undefined {
  let certificate: X509Certificate;
  let key: KeyObject;
  try {
    const certificateStat = lstatSync(files.certificate);
    const keyStat = lstatSync(files.key);
    if (!certificateStat.isFile() || !keyStat.isFile() || (keyStat.mode & 0o077) !== 0) {
      return "HTTPS certificate and private key must be readable regular PEM files; restrict key permissions to 600.";
    }
    certificate = new X509Certificate(readFileSync(files.certificate));
    key = createPrivateKey(readFileSync(files.key));
  } catch {
    return "HTTPS certificate and private key must be readable regular PEM files; restrict key permissions to 600.";
  }
  if (!(Date.parse(certificate.validFrom) <= now && now < Date.parse(certificate.validTo))) {
    return "HTTPS certificate is expired or not yet valid.";
  }
  if (certificate.checkHost("localhost", { subject: "never", wildcards: false }) === undefined ||
      certificate.checkIP("127.0.0.1") === undefined || certificate.checkIP("::1") === undefined) {
    return "HTTPS certificate SAN must include localhost and both loopback IP addresses.";
  }
  if (!certificate.checkPrivateKey(key)) {
    return "HTTPS certificate does not match the private key.";
  }
}

export function validateHttpsCertificate(files: HttpsFiles, now = Date.now()): void {
  const message = checkHttpsCertificate(files, now);
  if (message !== undefined) throw new Error(message);
}

export function checkWebOrigin(repositoryRoot: string): { value: string } | { message: string } {
  const root = resolve(repositoryRoot);
  assertRepositoryPackage(root, "ai-worker-operations-platform", "specification repository");
  assertRepositoryPackage(resolve(root, "../awop-control-plane"), "@awop/control-plane", "awop-control-plane");
  assertRepositoryPackage(resolve(root, "../awop-web"), "@awop/web", "awop-web");
  const controlPlane = parseEnvironmentFile(
    readRequiredLocalFile(resolve(root, "../awop-control-plane/.env.local"), "Control Plane local configuration"),
    "Control Plane local configuration",
  );
  const web = parseEnvironmentFile(
    readRequiredLocalFile(resolve(root, "../awop-web/.env.local"), "Web local configuration"),
    "Web local configuration",
  );
  const origin = controlPlane.get("APP_BASE_URL");
  if (origin === undefined || web.get("APP_BASE_URL") !== origin) {
    return { message: "Control Plane and Web APP_BASE_URL must match; run make local-config first." };
  }
  validateAppBaseUrl(origin);
  return { value: origin };
}

export function readWebOrigin(repositoryRoot: string): string {
  const result = checkWebOrigin(repositoryRoot);
  if ("message" in result) throw new Error(result.message);
  return result.value;
}

export function checkHttpsFiles(root: string): { value: HttpsFiles | undefined } | { message: string } {
  const contents = readLocalFile(resolve(root, ".env.https.local"), "HTTPS local configuration");
  if (contents === undefined) return { value: undefined };
  const environment = parseEnvironmentFile(contents, "HTTPS local configuration");
  const certificate = environment.get("AWOP_HTTPS_CERTIFICATE");
  const key = environment.get("AWOP_HTTPS_KEY");
  if (certificate === undefined || key === undefined || !isAbsolute(certificate) || !isAbsolute(key)) {
    return { message: "HTTPS local configuration requires absolute certificate and key paths; run make local-https." };
  }
  return { value: { certificate, key } };
}

export function readHttpsFiles(root: string): HttpsFiles | undefined {
  const result = checkHttpsFiles(root);
  if ("message" in result) throw new Error(result.message);
  return result.value;
}

function replaceOrigin(contents: string): { value: string } | { message: string } {
  // Parse before replacing so duplicate or malformed entries cannot survive the switch.
  const environment = parseEnvironmentFile(contents, "Local configuration");
  if (!environment.has("APP_BASE_URL")) return { message: "Local configuration must define APP_BASE_URL." };
  return { value: contents.replace(/^[ \t]*APP_BASE_URL[ \t]*=.*$/mu, `APP_BASE_URL=${HTTPS_ORIGIN}`) };
}

export function configureLocalHttpsResult(
  repositoryRoot: string,
  files: HttpsFiles = {
    certificate: resolve(homedir(), ".local/share/awop/https/localhost.pem"),
    key: resolve(homedir(), ".local/share/awop/https/localhost-key.pem"),
  },
  replaceFile: typeof renameSync = renameSync,
): string | undefined {
  const root = resolve(repositoryRoot);
  const origin = checkWebOrigin(root);
  if ("message" in origin) return origin.message;
  for (const [directory, label] of [[root, "Specification"], [resolve(root, "../awop-control-plane"), "Control Plane"]]) {
    requireIgnoreRule(resolve(directory, ".gitignore"), ".env*", `${label} .gitignore`);
  }
  // Check the actual Web file so individual rules and later exceptions follow Git semantics.
  const webIgnore = spawnSync("git", ["check-ignore", "--no-index", "--quiet", "--", ".env.local"], {
    cwd: resolve(root, "../awop-web"), stdio: "ignore",
  });
  if (webIgnore.status !== 0) {
    return "Web Git rules must ignore .env.local before HTTPS configuration; verify Git is available.";
  }
  const controlPlane = resolve(root, "../awop-control-plane");
  validateExistingConfiguration(
    resolve(controlPlane, "opt"),
    readRequiredLocalFile(resolve(controlPlane, ".env"), "Control Plane configuration"),
    readRequiredLocalFile(resolve(controlPlane, ".env.local"), "Control Plane local configuration"),
    readLocalFile(resolve(root, ".env.postgres.local"), "PostgreSQL local configuration"),
    false,
  );
  const paths = { certificate: resolve(files.certificate), key: resolve(files.key) };
  if (/[\r\n\u0000'"$]/u.test(paths.certificate + paths.key)) {
    return "HTTPS paths contain unsupported configuration characters.";
  }
  const certificateError = checkHttpsCertificate(paths);
  if (certificateError !== undefined) return certificateError;
  const settingsPath = resolve(root, ".env.https.local");
  const currentSettings = readLocalFile(settingsPath, "HTTPS local configuration");
  const updates: { path: string; previous: string | undefined; contents: string }[] = [];
  for (const path of [resolve(controlPlane, ".env.local"), resolve(root, "../awop-web/.env.local")]) {
    const previous = readRequiredLocalFile(path, "Local configuration");
    const replacement = replaceOrigin(previous);
    if ("message" in replacement) return replacement.message;
    updates.push({ path, previous, contents: replacement.value });
  }
  updates.push({ path: settingsPath, previous: currentSettings,
    contents: `AWOP_HTTPS_CERTIFICATE="${paths.certificate}"\nAWOP_HTTPS_KEY="${paths.key}"\n` });

  // Stage every update before publishing any file. Keep original bytes and modes for rollback.
  const staged: { path: string; temporary: string; previous: string | undefined; mode: number }[] = [];
  const committed: typeof staged = [];
  try {
    for (const update of updates) {
      const mode = update.previous === undefined ? 0o600 : lstatSync(update.path).mode & 0o777;
      const temporary = `${update.path}.${randomUUID()}.tmp`;
      staged.push({ ...update, temporary, mode });
      writeFileSync(temporary, update.contents, { flag: "wx", mode: 0o600 });
      chmodSync(temporary, mode);
    }
    for (const file of staged) {
      if (readLocalFile(file.path, "Local configuration") !== file.previous) throw new Error();
      replaceFile(file.temporary, file.path);
      committed.push(file);
    }
  } catch {
    let restored = true;
    for (const file of committed.reverse()) {
      try {
        if (file.previous === undefined) unlinkSync(file.path);
        else {
          writeFileSync(file.temporary, file.previous, { flag: "wx", mode: 0o600 });
          chmodSync(file.temporary, file.mode);
          renameSync(file.temporary, file.path);
        }
      } catch { restored = false; }
    }
    return restored ? "HTTPS configuration update failed; original configuration restored."
      : "HTTPS configuration update and restoration failed; repair local configuration before starting.";
  } finally {
    for (const file of staged) {
      try { unlinkSync(file.temporary); } catch { /* Already renamed or not created. */ }
    }
  }
}

export function configureLocalHttps(
  repositoryRoot: string,
  files?: HttpsFiles,
  replaceFile?: typeof renameSync,
): void {
  const message = configureLocalHttpsResult(repositoryRoot, files, replaceFile);
  if (message !== undefined) throw new Error(message);
}

const commandPath = process.argv[1];
if (commandPath !== undefined && import.meta.url === pathToFileURL(resolve(commandPath)).href) {
  try {
    const args = process.argv.slice(2);
    if (args.length !== 0 && args.length !== 2) {
      console.error("Usage: local:https [certificate-path key-path]");
      process.exitCode = 1;
    } else {
      const [certificate, key] = args;
      const message = configureLocalHttpsResult(process.cwd(), certificate !== undefined && key !== undefined ? { certificate, key } : undefined);
      if (message !== undefined) { console.error(message); process.exitCode = 1; }
      else console.log("Local HTTPS configured. Start with make dev.");
    }
  } catch {
    console.error("HTTPS configuration failed; validate existing local configuration with make local-config.");
    process.exitCode = 1;
  }
}
