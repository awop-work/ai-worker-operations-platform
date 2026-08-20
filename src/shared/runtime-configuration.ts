export type RuntimeEnvironment = Readonly<
  Record<string, string | undefined>
>;

export type RequiredUrlKey = "APP_BASE_URL" | "CONTROL_SERVER_URL";

export class ConfigurationError extends Error {
  constructor(
    readonly key: RequiredUrlKey,
    reason: "missing" | "invalid",
  ) {
    super(
      reason === "missing"
        ? `Missing required configuration: ${key}`
        : `Invalid URL configuration: ${key}`,
    );
    this.name = "ConfigurationError";
  }
}

export function readHttpOrigin(
  environment: RuntimeEnvironment,
  key: RequiredUrlKey,
): string {
  const rawValue = environment[key];

  if (rawValue === undefined || rawValue.trim() === "") {
    throw new ConfigurationError(key, "missing");
  }

  try {
    const url = new URL(rawValue);
    const isHttp = url.protocol === "http:" || url.protocol === "https:";
    const hasCredentials = url.username !== "" || url.password !== "";
    const hasExtraParts =
      url.pathname !== "/" || url.search !== "" || url.hash !== "";

    if (!isHttp || hasCredentials || hasExtraParts) {
      throw new ConfigurationError(key, "invalid");
    }

    return url.origin;
  } catch (error: unknown) {
    if (error instanceof ConfigurationError) {
      throw error;
    }

    throw new ConfigurationError(key, "invalid");
  }
}

export function toSafeConfigurationMessage(error: unknown): string {
  return error instanceof ConfigurationError
    ? error.message
    : "Configuration error";
}
