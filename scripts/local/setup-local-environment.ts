import { randomBytes } from "node:crypto";
import {
  chmodSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmdirSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const HMAC_CREDENTIALS = [
  "application-session",
  "oauth-state",
  "runner-device",
  "confirmation-code",
] as const;

const CREDENTIAL_ENVIRONMENT_VARIABLES = [
  ["AWOP_APPLICATION_SESSION_HMAC_CREDENTIAL", "application-session"],
  ["AWOP_OAUTH_STATE_HMAC_CREDENTIAL", "oauth-state"],
  ["AWOP_RUNNER_DEVICE_HMAC_CREDENTIAL", "runner-device"],
  ["AWOP_CONFIRMATION_CODE_HMAC_CREDENTIAL", "confirmation-code"],
] as const;

const LOOPBACK_HOSTS = new Set(["127.0.0.1", "localhost", "[::1]"]);
const LOCAL_POSTGRES_PORT = "5432";
const LOCAL_CONTROL_SERVER_URL = "http://127.0.0.1:3001";
const UNRESOLVED_PLACEHOLDER = /(?:^|[^A-Za-z0-9])(?:DB_USER|DB_PASSWORD|DB_NAME(?:_TEST)?|CREDENTIAL_ID(?:_[A-Z0-9_]+)?|SYSTEMD_UNIT_NAME|BASE64_KEY|CHANGE_ME|REPLACE_ME|YOUR_[A-Z0-9_]*)(?:$|[^A-Za-z0-9])/u;

type PlainRecord = Record<string, unknown>;
type EnvironmentValues = ReadonlyMap<string, string>;
type SetupResult = "created" | "updated" | "validated";

type LocalDatabaseSettings = Readonly<{
  port: string;
  username: string;
  password: string;
}>;

type LocalDatabaseUrl = LocalDatabaseSettings & Readonly<{
  value: string;
  hostname: string;
  database: string;
}>;

type PostgresLocalConfiguration = Readonly<{
  username: string;
  password: string;
  developmentUrl: LocalDatabaseUrl;
  testUrl: LocalDatabaseUrl;
  hostPort: string;
}>;

function fail(message: string): never {
  throw new Error(message);
}

function isRecord(value: unknown): value is PlainRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isMissingFileError(value: unknown): boolean {
  if (typeof value !== "object" || value === null || !("code" in value)) {
    return false;
  }
  return Reflect.get(value, "code") === "ENOENT";
}

function localPathStatus(path: string, label: string) {
  let stat;
  try {
    stat = lstatSync(path);
  } catch (error: unknown) {
    if (isMissingFileError(error)) return undefined;
    fail(`Could not inspect ${label}.`);
  }
  if (stat.isSymbolicLink()) fail(`${label} must not be a symbolic link.`);
  return stat;
}

export function readLocalFile(path: string, label: string): string | undefined {
  const stat = localPathStatus(path, label);
  if (stat === undefined) return undefined;
  if (!stat.isFile()) fail(`${label} must be a regular file.`);
  try {
    return readFileSync(path, "utf8");
  } catch {
    fail(`Could not read ${label}.`);
  }
}

export function readRequiredLocalFile(path: string, label: string): string {
  const contents = readLocalFile(path, label);
  if (contents === undefined) fail(`${label} is missing.`);
  return contents;
}

export function parseEnvironmentFile(contents: string, label: string): EnvironmentValues {
  const entries = new Map<string, string>();
  for (const [index, line] of contents.split(/\r?\n/u).entries()) {
    const trimmed = line.trim();
    if (trimmed.length === 0 || trimmed.startsWith("#")) continue;
    const separator = trimmed.indexOf("=");
    if (separator < 1) fail(`${label} has an invalid entry on line ${index + 1}.`);
    const name = trimmed.slice(0, separator).trim();
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/u.test(name)) {
      fail(`${label} has an invalid variable name on line ${index + 1}.`);
    }
    if (entries.has(name)) fail(`${label} has a duplicate ${name} entry.`);

    let value = trimmed.slice(separator + 1).trim();
    if (value.startsWith('"') || value.startsWith("'")) {
      const quote = value[0];
      if (value.at(-1) !== quote) {
        fail(`${label} has an unterminated value for ${name}.`);
      }
      value = value.slice(1, -1);
    }
    if (/[\u0000-\u001f\u007f]/u.test(value)) {
      fail(`${label} has an invalid value for ${name}.`);
    }
    entries.set(name, value);
  }
  return entries;
}

function requiredValue(
  environment: EnvironmentValues,
  name: string,
  label: string,
): string {
  const value = environment.get(name);
  if (value === undefined || value.length === 0 || value !== value.trim()) {
    fail(`${label} must define ${name}.`);
  }
  return value;
}

function resolveEnvironmentReferences(
  value: string,
  environment: EnvironmentValues,
  label: string,
  resolving: ReadonlySet<string> = new Set(),
): string {
  return value.replace(
    /\$\{([A-Za-z_][A-Za-z0-9_]*)\}|\$([A-Za-z_][A-Za-z0-9_]*)/gu,
    (_reference, bracedName: string | undefined, bareName: string | undefined) => {
      const name = bracedName ?? bareName;
      if (name === undefined) fail(`${label} contains an invalid environment reference.`);
      const referencedValue = environment.get(name);
      if (referencedValue === undefined) {
        fail(`${label} references undefined ${name}.`);
      }
      if (resolving.has(name)) {
        fail(`${label} contains a recursive environment reference.`);
      }
      const nextResolving = new Set(resolving);
      nextResolving.add(name);
      return resolveEnvironmentReferences(
        referencedValue,
        environment,
        label,
        nextResolving,
      );
    },
  );
}

function inspectDatabaseUrl(
  value: string,
  expectedDatabase: string,
  label: string,
): LocalDatabaseUrl {
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    fail(`${label} must contain a valid PostgreSQL URL.`);
  }
  let database: string;
  let username: string;
  let password: string;
  try {
    database = decodeURIComponent(parsed.pathname.slice(1));
    username = decodeURIComponent(parsed.username);
    password = decodeURIComponent(parsed.password);
  } catch {
    fail(`${label} must contain valid URL-encoded connection fields.`);
  }
  const ineligibleDatabaseMessage = `${label} must point to local database ${expectedDatabase}.`;
  if (
    (parsed.protocol !== "postgres:" && parsed.protocol !== "postgresql:") ||
    !LOOPBACK_HOSTS.has(parsed.hostname)
  ) {
    fail(ineligibleDatabaseMessage);
  }
  if (database !== expectedDatabase) fail(ineligibleDatabaseMessage);
  if (
    username.length === 0 ||
    password.length === 0 ||
    UNRESOLVED_PLACEHOLDER.test(username) ||
    UNRESOLVED_PLACEHOLDER.test(password)
  ) {
    fail(ineligibleDatabaseMessage);
  }
  return {
    value,
    hostname: parsed.hostname,
    port: parsed.port || LOCAL_POSTGRES_PORT,
    database,
    username,
    password,
  };
}

function sameLocalDatabaseSettings(
  left: LocalDatabaseSettings,
  right: LocalDatabaseSettings,
): boolean {
  return left.port === right.port &&
    left.username === right.username &&
    left.password === right.password;
}

function ensureSeparateLocalDatabases(
  developmentUrl: LocalDatabaseUrl,
  testUrl: LocalDatabaseUrl,
): void {
  if (
    developmentUrl.value === testUrl.value ||
    developmentUrl.database === testUrl.database
  ) {
    fail("DATABASE_URL and TEST_DATABASE_URL must use separate local databases with the same local connection settings.");
  }
  if (
    developmentUrl.hostname !== testUrl.hostname ||
    !sameLocalDatabaseSettings(developmentUrl, testUrl)
  ) {
    fail("DATABASE_URL and TEST_DATABASE_URL must use separate local databases with the same local connection settings.");
  }
}

function parseDatabaseSettings(
  environment: EnvironmentValues,
  label: string,
): Readonly<{ developmentUrl: LocalDatabaseUrl; testUrl: LocalDatabaseUrl }> {
  const developmentUrl = inspectDatabaseUrl(
    resolveEnvironmentReferences(
      requiredValue(environment, "DATABASE_URL", label),
      environment,
      `${label} DATABASE_URL`,
    ),
    "awop_dev",
    `${label} DATABASE_URL`,
  );
  const testUrl = inspectDatabaseUrl(
    resolveEnvironmentReferences(
      requiredValue(environment, "TEST_DATABASE_URL", label),
      environment,
      `${label} TEST_DATABASE_URL`,
    ),
    "awop_test",
    `${label} TEST_DATABASE_URL`,
  );
  ensureSeparateLocalDatabases(developmentUrl, testUrl);
  return { developmentUrl, testUrl };
}

function parsePostgresLocalConfiguration(
  contents: string,
): PostgresLocalConfiguration {
  const environment = parseEnvironmentFile(contents, ".env.postgres.local");
  const username = requiredValue(environment, "AWOP_POSTGRES_USER", ".env.postgres.local");
  const password = requiredValue(environment, "AWOP_POSTGRES_PASSWORD", ".env.postgres.local");
  const { developmentUrl, testUrl } = parseDatabaseSettings(
    environment,
    ".env.postgres.local",
  );
  const configuredHostPort = environment.get("AWOP_POSTGRES_HOST_PORT") ?? LOCAL_POSTGRES_PORT;
  if (!/^\d{1,5}$/u.test(configuredHostPort)) {
    fail(".env.postgres.local AWOP_POSTGRES_HOST_PORT must be a valid port.");
  }
  const hostPortNumber = Number(configuredHostPort);
  if (hostPortNumber < 1 || hostPortNumber > 65535) {
    fail(".env.postgres.local settings do not match the local PostgreSQL URLs.");
  }
  // parseDatabaseSettings already proves both URLs use the same connection.
  if (!sameLocalDatabaseSettings(developmentUrl, {
    port: configuredHostPort,
    username,
    password,
  })) {
    fail(".env.postgres.local settings do not match the local PostgreSQL URLs.");
  }
  for (const name of ["AWOP_POSTGRES_CONTAINER_NAME", "AWOP_POSTGRES_VOLUME_NAME"] as const) {
    const resourceName = environment.get(name);
    if (resourceName !== undefined && !/^[A-Za-z0-9][A-Za-z0-9_.-]{0,62}$/u.test(resourceName)) {
      fail(`.env.postgres.local ${name} is invalid.`);
    }
  }
  return { username, password, developmentUrl, testUrl, hostPort: configuredHostPort };
}

function readJsonRecord(contents: string, label: string): PlainRecord {
  let parsed: unknown;
  try {
    parsed = JSON.parse(contents) as unknown;
  } catch {
    fail(`${label} must contain valid JSON.`);
  }
  if (!isRecord(parsed)) fail(`${label} must contain a JSON object.`);
  return parsed;
}

function currentHmacKey(contents: string, label: string): string {
  const bundle = readJsonRecord(contents, label);
  const currentVersion = bundle.currentVersion;
  const keyValues = bundle.keys;
  if (
    typeof currentVersion !== "number" ||
    !Number.isSafeInteger(currentVersion) ||
    currentVersion < 1 ||
    !isRecord(keyValues)
  ) {
    fail(`${label} must contain a valid currentVersion and keys object.`);
  }
  const entries = Object.entries(keyValues);
  if (entries.length < 1 || entries.length > 2) {
    fail(`${label} must contain one or two versioned keys.`);
  }
  let currentKey: string | undefined;
  for (const [version, candidate] of entries) {
    if (
      !/^[1-9][0-9]*$/u.test(version) ||
      typeof candidate !== "string" ||
      !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/u.test(candidate)
    ) {
      fail(`${label} contains an invalid versioned key.`);
    }
    const decoded = Buffer.from(candidate, "base64");
    if (decoded.byteLength < 32 || decoded.toString("base64") !== candidate) {
      fail(`${label} contains a key shorter than 32 bytes or invalid Base64.`);
    }
    if (Number(version) === currentVersion) currentKey = candidate;
  }
  if (currentKey === undefined) fail(`${label} does not contain its current key version.`);
  return currentKey;
}

export function assertRepositoryPackage(path: string, expectedName: string, label: string): void {
  const contents = readRequiredLocalFile(resolve(path, "package.json"), `${label}/package.json`);
  const packageInfo = readJsonRecord(contents, `${label}/package.json`);
  if (packageInfo.name !== expectedName) {
    fail(`${label} is not the expected ${expectedName} repository.`);
  }
}

export function requireIgnoreRule(path: string, rule: string, label: string): void {
  const contents = readRequiredLocalFile(path, label);
  const rules = new Set(contents.split(/\r?\n/u).map((line) => line.trim()));
  if (!rules.has(rule)) fail(`${label} must ignore ${rule} before local secrets are created.`);
}

export function validateAppBaseUrl(value: string): void {
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    fail("APP_BASE_URL must be a valid local HTTP or HTTPS origin.");
  }
  if (
    (parsed.protocol !== "http:" && parsed.protocol !== "https:") ||
    parsed.username.length > 0 || parsed.password.length > 0 ||
    !LOOPBACK_HOSTS.has(parsed.hostname) ||
    parsed.port !== "3000" ||
    parsed.pathname !== "/" ||
    parsed.search.length > 0 ||
    parsed.hash.length > 0
  ) {
    fail("APP_BASE_URL must use local HTTP or HTTPS port 3000.");
  }
}

function validateControlServerUrl(value: string): void {
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    fail("awop-runner/.env.runner.local must contain a valid CONTROL_SERVER_URL.");
  }
  if (
    parsed.protocol !== "http:" ||
    !LOOPBACK_HOSTS.has(parsed.hostname) ||
    parsed.port !== "3001" ||
    parsed.pathname !== "/" ||
    parsed.search.length > 0 ||
    parsed.hash.length > 0
  ) {
    fail("awop-runner/.env.runner.local CONTROL_SERVER_URL must use local Control Plane port 3001.");
  }
}

function validateRunnerEnvironment(contents: string): void {
  const environment = parseEnvironmentFile(contents, "awop-runner/.env.runner.local");
  validateControlServerUrl(
    requiredValue(environment, "CONTROL_SERVER_URL", "awop-runner/.env.runner.local"),
  );
}

function configureRunnerEnvironment(
  runnerRoot: string,
  currentEnvironment: string | undefined,
  exampleEnvironment: string | undefined,
): SetupResult {
  const path = resolve(runnerRoot, ".env.runner.local");
  const label = "awop-runner/.env.runner.local";
  const localContents = `CONTROL_SERVER_URL=${LOCAL_CONTROL_SERVER_URL}\n`;

  if (currentEnvironment !== undefined && currentEnvironment !== exampleEnvironment) {
    validateRunnerEnvironment(currentEnvironment);
    return "validated";
  }

  if (currentEnvironment === undefined) {
    if (localPathStatus(path, label) !== undefined) {
      fail(`${label} changed during local setup; existing files were preserved.`);
    }
    try {
      writeFileSync(path, localContents, { encoding: "utf8", flag: "wx", mode: 0o600 });
    } catch {
      fail(`Could not create ${label}.`);
    }
    return "created";
  }

  const stat = localPathStatus(path, label);
  if (stat === undefined || !stat.isFile() || readFileSync(path, "utf8") !== exampleEnvironment) {
    fail(`${label} changed during local setup; existing files were preserved.`);
  }
  const mode = stat.mode & 0o777;
  try {
    writeFileSync(path, localContents, { encoding: "utf8", flag: "w", mode: 0o600 });
    chmodSync(path, 0o600);
  } catch {
    try {
      writeFileSync(path, exampleEnvironment, { encoding: "utf8", flag: "w", mode });
      chmodSync(path, mode);
    } catch {
      // Keep restoration best-effort and avoid printing local configuration.
    }
    fail(`Could not update ${label}.`);
  }
  return "created";
}

function configureWebEnvironment(
  webRoot: string,
  currentEnvironment: string | undefined,
  appBaseUrl: string,
): SetupResult {
  const path = resolve(webRoot, ".env.local");
  const label = "awop-web/.env.local";
  const entry = `APP_BASE_URL=${appBaseUrl}`;

  if (currentEnvironment === undefined) {
    if (localPathStatus(path, label) !== undefined) {
      fail(`${label} changed during local setup; existing files were preserved.`);
    }
    try {
      writeFileSync(path, `${entry}\n`, { encoding: "utf8", flag: "wx", mode: 0o600 });
    } catch {
      fail(`Could not create ${label}.`);
    }
    return "created";
  }

  const environment = parseEnvironmentFile(currentEnvironment, label);
  const configuredAppBaseUrl = environment.get("APP_BASE_URL");
  if (configuredAppBaseUrl !== undefined) {
    if (configuredAppBaseUrl !== appBaseUrl) {
      fail("awop-web/.env.local APP_BASE_URL must match awop-control-plane/.env.local.");
    }
    return "validated";
  }

  const stat = localPathStatus(path, label);
  if (stat === undefined || !stat.isFile() || readFileSync(path, "utf8") !== currentEnvironment) {
    fail(`${label} changed during local setup; existing files were preserved.`);
  }
  const separator = currentEnvironment.length > 0 && !currentEnvironment.endsWith("\n")
    ? "\n"
    : "";
  try {
    writeFileSync(path, `${currentEnvironment}${separator}${entry}\n`, {
      encoding: "utf8",
      flag: "w",
      mode: stat.mode & 0o777,
    });
  } catch {
    try {
      writeFileSync(path, currentEnvironment, {
        encoding: "utf8",
        flag: "w",
        mode: stat.mode & 0o777,
      });
    } catch {
      // Keep restoration best-effort and avoid printing local configuration.
    }
    fail(`Could not update ${label}.`);
  }
  return "updated";
}

export function validateExistingConfiguration(
  credentialsDirectory: string,
  controlPlaneEnvironment: string,
  localControlPlaneEnvironment: string,
  postgresEnvironment: string | undefined,
  synchronizeCredential = true,
): Readonly<{ databaseCredentialUpdated: boolean; appBaseUrl: string }> {
  const environment = parseEnvironmentFile(controlPlaneEnvironment, "awop-control-plane/.env");
  const localEnvironment = parseEnvironmentFile(
    localControlPlaneEnvironment,
    "awop-control-plane/.env.local",
  );
  const databaseSettings = parseDatabaseSettings(environment, "awop-control-plane/.env");
  const localDatabaseSettings = parseDatabaseSettings(
    localEnvironment,
    "awop-control-plane/.env.local",
  );
  if (
    databaseSettings.developmentUrl.value !== localDatabaseSettings.developmentUrl.value ||
    databaseSettings.testUrl.value !== localDatabaseSettings.testUrl.value
  ) {
    fail("awop-control-plane/.env and .env.local must use the same local database URLs.");
  }
  if (
    requiredValue(localEnvironment, "AWOP_AUTH_HMAC_ENVIRONMENT", "awop-control-plane/.env.local") !== "development" ||
    resolve(requiredValue(localEnvironment, "CREDENTIALS_DIRECTORY", "awop-control-plane/.env.local")) !== credentialsDirectory ||
    requiredValue(localEnvironment, "AWOP_DATABASE_URL_CREDENTIAL", "awop-control-plane/.env.local") !== "database-url"
  ) {
    fail("awop-control-plane/.env.local must point to the local opt credentials.");
  }
  const appBaseUrl = requiredValue(
    localEnvironment,
    "APP_BASE_URL",
    "awop-control-plane/.env.local",
  );
  validateAppBaseUrl(appBaseUrl);
  for (const [environmentName, credentialName] of CREDENTIAL_ENVIRONMENT_VARIABLES) {
    if (requiredValue(localEnvironment, environmentName, "awop-control-plane/.env.local") !== credentialName) {
      fail(`awop-control-plane/.env.local must map ${environmentName} to ${credentialName}.`);
    }
  }

  const databaseCredentialPath = resolve(credentialsDirectory, "database-url");
  const currentDatabaseCredential = readLocalFile(
    databaseCredentialPath,
    "awop-control-plane/opt/database-url",
  );

  const currentKeys = new Set<string>();
  for (const credentialName of HMAC_CREDENTIALS) {
    const key = currentHmacKey(
      readRequiredLocalFile(
        resolve(credentialsDirectory, credentialName),
        `awop-control-plane/opt/${credentialName}`,
      ),
      `awop-control-plane/opt/${credentialName}`,
    );
    if (currentKeys.has(key)) {
      fail("Each HMAC credential must use a different key.");
    }
    currentKeys.add(key);
  }

  if (postgresEnvironment !== undefined) {
    const postgres = parsePostgresLocalConfiguration(postgresEnvironment);
    if (
      postgres.developmentUrl.value !== databaseSettings.developmentUrl.value ||
      postgres.testUrl.value !== databaseSettings.testUrl.value
    ) {
      fail(".env.postgres.local and Control Plane database URLs must match.");
    }
  }

  const expectedDatabaseCredential = `${databaseSettings.developmentUrl.value}\n`;
  const databaseCredentialStat = localPathStatus(
    databaseCredentialPath,
    "awop-control-plane/opt/database-url",
  );
  if (
    currentDatabaseCredential === expectedDatabaseCredential &&
    databaseCredentialStat !== undefined &&
    (databaseCredentialStat.mode & 0o777) === 0o600
  ) {
    return { databaseCredentialUpdated: false, appBaseUrl };
  }
  if (!synchronizeCredential) {
    fail("Local database credential is not synchronized; run make local-config first.");
  }
  try {
    writeFileSync(databaseCredentialPath, expectedDatabaseCredential, {
      encoding: "utf8",
      flag: databaseCredentialStat === undefined ? "wx" : "w",
      mode: 0o600,
    });
    chmodSync(databaseCredentialPath, 0o600);
  } catch {
    fail("awop-control-plane/opt/database-url could not be synchronized from .env and .env.local.");
  }
  return { databaseCredentialUpdated: true, appBaseUrl };
}

function serializePostgresLocalConfiguration(configuration: PostgresLocalConfiguration): string {
  const containerName = "awop-local-postgres";
  const volumeName = "awop-local-postgres-data";
  return [
    `AWOP_POSTGRES_USER=${configuration.username}`,
    `AWOP_POSTGRES_PASSWORD=${configuration.password}`,
    `AWOP_POSTGRES_CONTAINER_NAME=${containerName}`,
    `AWOP_POSTGRES_HOST_PORT=${configuration.hostPort}`,
    `AWOP_POSTGRES_VOLUME_NAME=${volumeName}`,
    `DATABASE_URL=${configuration.developmentUrl.value}`,
    `TEST_DATABASE_URL=${configuration.testUrl.value}`,
    "",
  ].join("\n");
}

function serializeEnvironmentWithLocalOverrides(
  templateContents: string | undefined,
  localValues: ReadonlyMap<string, string>,
  label: string,
): string {
  const remainingValues = new Map(localValues);
  const lines: string[] = [];
  if (templateContents !== undefined) {
    const templateValues = parseEnvironmentFile(templateContents, label);
    for (const line of templateContents.split(/\r?\n/u)) {
      const trimmed = line.trim();
      if (trimmed.length === 0 || trimmed.startsWith("#")) {
        lines.push(line);
        continue;
      }

      const separator = trimmed.indexOf("=");
      const name = trimmed.slice(0, separator).trim();
      const localValue = remainingValues.get(name);
      if (localValue !== undefined) {
        remainingValues.delete(name);
        lines.push(`${name}=${localValue}`);
        continue;
      }

      const templateValue = templateValues.get(name);
      if (
        templateValue !== undefined &&
        UNRESOLVED_PLACEHOLDER.test(templateValue)
      ) {
        fail(`${label} contains an unresolved placeholder for ${name}.`);
      }
      lines.push(line);
    }
  }

  for (const [name, value] of remainingValues) lines.push(`${name}=${value}`);
  return `${lines.join("\n").replace(/\n+$/u, "")}\n`;
}

function createPostgresLocalConfiguration(): PostgresLocalConfiguration {
  const username = "awop_local";
  const password = randomBytes(32).toString("hex");
  const hostPort = LOCAL_POSTGRES_PORT;
  const developmentUrlValue = `postgresql://${username}:${password}@127.0.0.1:${hostPort}/awop_dev?schema=public`;
  const testUrlValue = `postgresql://${username}:${password}@127.0.0.1:${hostPort}/awop_test?schema=public`;
  return {
    username,
    password,
    developmentUrl: inspectDatabaseUrl(developmentUrlValue, "awop_dev", "DATABASE_URL"),
    testUrl: inspectDatabaseUrl(testUrlValue, "awop_test", "TEST_DATABASE_URL"),
    hostPort,
  };
}

function createHmacCredential(): string {
  const key = randomBytes(32).toString("base64");
  return `${JSON.stringify({ currentVersion: 1, keys: { "1": key } })}\n`;
}

function writeFreshConfiguration(
  root: string,
  controlPlaneRoot: string,
  webRoot: string,
  credentialsDirectory: string,
  postgres: PostgresLocalConfiguration,
  includePostgresEnvironment: boolean,
  replaceableTemplateFiles: ReadonlyMap<string, string>,
): void {
  const localEnvironmentValues = new Map<string, string>([
    ["APP_BASE_URL", "http://127.0.0.1:3000"],
    ["DATABASE_URL", postgres.developmentUrl.value],
    ["TEST_DATABASE_URL", postgres.testUrl.value],
    ["AWOP_AUTH_HMAC_ENVIRONMENT", "development"],
    ["CREDENTIALS_DIRECTORY", credentialsDirectory],
    ["AWOP_DATABASE_URL_CREDENTIAL", "database-url"],
    ...CREDENTIAL_ENVIRONMENT_VARIABLES,
    ["AWOP_GITHUB_OAUTH_CLIENT_ID_CREDENTIAL", "github-oauth-client-id"],
    ["AWOP_GITHUB_OAUTH_CLIENT_SECRET_CREDENTIAL", "github-oauth-client-secret"],
  ]);
  const environmentFiles: Array<Readonly<{ path: string; contents: string; label: string }>> = [];
  if (includePostgresEnvironment) {
    environmentFiles.push({
      path: resolve(root, ".env.postgres.local"),
      contents: serializePostgresLocalConfiguration(postgres),
      label: ".env.postgres.local",
    });
  }
  environmentFiles.push(
    {
      path: resolve(controlPlaneRoot, ".env"),
      contents: replaceableTemplateFiles.has(resolve(controlPlaneRoot, ".env"))
        ? serializeEnvironmentWithLocalOverrides(
            replaceableTemplateFiles.get(resolve(controlPlaneRoot, ".env")),
            localEnvironmentValues,
            "awop-control-plane/.env.example",
          )
        : `DATABASE_URL=${postgres.developmentUrl.value}\nTEST_DATABASE_URL=${postgres.testUrl.value}\n`,
      label: "awop-control-plane/.env",
    },
    {
      path: resolve(controlPlaneRoot, ".env.local"),
      contents: serializeEnvironmentWithLocalOverrides(
        replaceableTemplateFiles.get(resolve(controlPlaneRoot, ".env.local")),
        localEnvironmentValues,
        "awop-control-plane/.env.example",
      ),
      label: "awop-control-plane/.env.local",
    },
    {
      path: resolve(webRoot, ".env.local"),
      contents: `APP_BASE_URL=${localEnvironmentValues.get("APP_BASE_URL")}\n`,
      label: "awop-web/.env.local",
    },
    {
      path: resolve(credentialsDirectory, "database-url"),
      contents: `${postgres.developmentUrl.value}\n`,
      label: "awop-control-plane/opt/database-url",
    },
    ...HMAC_CREDENTIALS.map((credentialName) => ({
      path: resolve(credentialsDirectory, credentialName),
      contents: createHmacCredential(),
      label: `awop-control-plane/opt/${credentialName}`,
    })),
  );

  const credentialsStat = localPathStatus(credentialsDirectory, "awop-control-plane/opt");
  if (credentialsStat !== undefined && !credentialsStat.isDirectory()) {
    fail("awop-control-plane/opt must be a directory.");
  }
  if (credentialsStat !== undefined && readdirSync(credentialsDirectory).length > 0) {
    fail("awop-control-plane/opt already contains files; existing credentials were preserved.");
  }
  const replacedTemplateModes = new Map<string, number>();
  for (const file of environmentFiles) {
    const stat = localPathStatus(file.path, file.label);
    if (stat === undefined) continue;
    const templateContents = replaceableTemplateFiles.get(file.path);
    if (
      templateContents === undefined ||
      !stat.isFile() ||
      readFileSync(file.path, "utf8") !== templateContents
    ) fail(`${file.label} already exists; existing local configuration was preserved.`);
    replacedTemplateModes.set(file.path, stat.mode & 0o777);
  }

  const createdFiles: string[] = [];
  const credentialsDirectoryCreated = credentialsStat === undefined;
  try {
    if (credentialsDirectoryCreated) mkdirSync(credentialsDirectory, { mode: 0o700 });
    chmodSync(credentialsDirectory, 0o700);
    for (const file of environmentFiles) {
      const templateContents = replaceableTemplateFiles.get(file.path);
      if (templateContents !== undefined) {
        if (readFileSync(file.path, "utf8") !== templateContents) {
          fail(`${file.label} changed during local setup; existing files were preserved.`);
        }
        createdFiles.push(file.path);
        writeFileSync(file.path, file.contents, { encoding: "utf8", flag: "w", mode: 0o600 });
        chmodSync(file.path, 0o600);
      } else {
        createdFiles.push(file.path);
        writeFileSync(file.path, file.contents, { encoding: "utf8", flag: "wx", mode: 0o600 });
      }
    }
  } catch {
    for (const path of createdFiles.reverse()) {
      const templateContents = replaceableTemplateFiles.get(path);
      if (templateContents !== undefined) {
        try {
          const mode = replacedTemplateModes.get(path) ?? 0o600;
          writeFileSync(path, templateContents, { encoding: "utf8", flag: "w", mode });
          chmodSync(path, mode);
        } catch {
          // Keep cleanup best-effort and avoid printing credential paths.
        }
      } else {
        try {
          unlinkSync(path);
        } catch {
          // Keep cleanup best-effort and avoid printing credential paths.
        }
      }
    }
    if (credentialsDirectoryCreated) {
      try {
        rmdirSync(credentialsDirectory);
      } catch {
        // Leave the directory only if it could not be safely removed.
      }
    }
    fail("Local configuration could not be completed. Newly-created files were removed where possible; existing files were not overwritten.");
  }
}

type ControlPlaneSetupObservation =
  | Readonly<{ kind: "absent" | "copied-template" | "incomplete" }>
  | Readonly<{ kind: "existing"; environment: string; localEnvironment: string }>;

function classifyControlPlaneSetup(
  environment: string | undefined,
  localEnvironment: string | undefined,
  copiedTemplateCount: number,
  credentialFileCount: number,
): ControlPlaneSetupObservation {
  const environmentFileCount = Number(environment !== undefined) + Number(localEnvironment !== undefined);
  if (credentialFileCount === 0) {
    if (environmentFileCount === 0) return { kind: "absent" };
    // The replacement map contains only these two files matched to .env.example.
    if (copiedTemplateCount === environmentFileCount) return { kind: "copied-template" };
  }
  if (environment === undefined || localEnvironment === undefined) return { kind: "incomplete" };
  return { kind: "existing", environment, localEnvironment };
}

export function configureLocalEnvironment(repositoryRoot: string): SetupResult {
  const root = resolve(repositoryRoot);
  const controlPlaneRoot = resolve(root, "../awop-control-plane");
  const webRoot = resolve(root, "../awop-web");
  const runnerRoot = resolve(root, "../awop-runner");
  const protocolRoot = resolve(root, "../awop-protocol");
  const credentialsDirectory = resolve(controlPlaneRoot, "opt");
  const rootIgnorePath = resolve(root, ".gitignore");
  const controlPlaneIgnorePath = resolve(controlPlaneRoot, ".gitignore");
  const runnerIgnorePath = resolve(runnerRoot, ".gitignore");
  const postgresEnvironmentPath = resolve(root, ".env.postgres.local");
  const controlPlaneEnvironmentPath = resolve(controlPlaneRoot, ".env");
  const localControlPlaneEnvironmentPath = resolve(controlPlaneRoot, ".env.local");
  const webEnvironmentPath = resolve(webRoot, ".env.local");
  const exampleEnvironmentPath = resolve(controlPlaneRoot, ".env.example");
  const runnerEnvironmentPath = resolve(runnerRoot, ".env.runner.local");
  const runnerExampleEnvironmentPath = resolve(runnerRoot, ".env.runner.example");

  assertRepositoryPackage(root, "ai-worker-operations-platform", "specification repository");
  assertRepositoryPackage(controlPlaneRoot, "@awop/control-plane", "awop-control-plane");
  assertRepositoryPackage(webRoot, "@awop/web", "awop-web");
  assertRepositoryPackage(runnerRoot, "@awop/runner", "awop-runner");
  assertRepositoryPackage(protocolRoot, "@awop/protocol", "awop-protocol");
  requireIgnoreRule(rootIgnorePath, ".env*", ".gitignore");
  requireIgnoreRule(controlPlaneIgnorePath, ".env*", "awop-control-plane/.gitignore");
  requireIgnoreRule(controlPlaneIgnorePath, "/opt/", "awop-control-plane/.gitignore");
  requireIgnoreRule(runnerIgnorePath, ".env*", "awop-runner/.gitignore");

  const postgresEnvironment = readLocalFile(postgresEnvironmentPath, ".env.postgres.local");
  const controlPlaneEnvironment = readLocalFile(controlPlaneEnvironmentPath, "awop-control-plane/.env");
  const localControlPlaneEnvironment = readLocalFile(
    localControlPlaneEnvironmentPath,
    "awop-control-plane/.env.local",
  );
  const webEnvironment = readLocalFile(webEnvironmentPath, "awop-web/.env.local");
  const exampleEnvironment = readLocalFile(exampleEnvironmentPath, "awop-control-plane/.env.example");
  const runnerEnvironment = readLocalFile(runnerEnvironmentPath, "awop-runner/.env.runner.local");
  const runnerExampleEnvironment = readLocalFile(
    runnerExampleEnvironmentPath,
    "awop-runner/.env.runner.example",
  );
  if (runnerEnvironment !== undefined && runnerEnvironment !== runnerExampleEnvironment) {
    validateRunnerEnvironment(runnerEnvironment);
  }
  const credentialsStat = localPathStatus(credentialsDirectory, "awop-control-plane/opt");
  if (credentialsStat !== undefined && !credentialsStat.isDirectory()) {
    fail("awop-control-plane/opt must be a directory.");
  }
  const credentialFiles = credentialsStat === undefined ? [] : readdirSync(credentialsDirectory);
  const replaceableTemplateFiles = new Map<string, string>();
  if (exampleEnvironment !== undefined) {
    if (controlPlaneEnvironment === exampleEnvironment) {
      replaceableTemplateFiles.set(controlPlaneEnvironmentPath, exampleEnvironment);
    }
    if (localControlPlaneEnvironment === exampleEnvironment) {
      replaceableTemplateFiles.set(localControlPlaneEnvironmentPath, exampleEnvironment);
    }
  }
  const observation = classifyControlPlaneSetup(
    controlPlaneEnvironment,
    localControlPlaneEnvironment,
    replaceableTemplateFiles.size,
    credentialFiles.length,
  );
  if (observation.kind === "incomplete") {
    fail("Existing Control Plane configuration is incomplete; no local files were changed.");
  }
  if (observation.kind === "existing") {
    const configuration = validateExistingConfiguration(
      credentialsDirectory,
      observation.environment,
      observation.localEnvironment,
      postgresEnvironment,
    );
    const webSetup = configureWebEnvironment(
      webRoot,
      webEnvironment,
      configuration.appBaseUrl,
    );
    const runnerSetup = configureRunnerEnvironment(
      runnerRoot,
      runnerEnvironment,
      runnerExampleEnvironment,
    );
    if (configuration.databaseCredentialUpdated || webSetup === "updated") {
      return "updated";
    }
    return webSetup === "created" ? "created" : runnerSetup;
  }

  const postgres = postgresEnvironment === undefined
    ? createPostgresLocalConfiguration()
    : parsePostgresLocalConfiguration(postgresEnvironment);
  writeFreshConfiguration(
    root,
    controlPlaneRoot,
    webRoot,
    credentialsDirectory,
    postgres,
    postgresEnvironment === undefined,
    replaceableTemplateFiles,
  );
  configureRunnerEnvironment(runnerRoot, runnerEnvironment, runnerExampleEnvironment);
  return "created";
}

const commandPath = process.argv[1];
if (commandPath !== undefined && import.meta.url === pathToFileURL(resolve(commandPath)).href) {
  try {
    const result = configureLocalEnvironment(process.cwd());
    if (result === "created") {
      console.log("Local configuration created. Existing files were not overwritten; the database was not started.");
    } else if (result === "updated") {
      console.log("Local configuration synchronized. Existing files were preserved; the database was not started.");
    } else {
      console.log("Existing local configuration validated.");
    }
  } catch (error: unknown) {
    console.error(error instanceof Error ? error.message : "Local setup failed.");
    process.exitCode = 1;
  }
}
