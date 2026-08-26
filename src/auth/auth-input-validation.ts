export class ApplicationSessionConfigurationError extends Error {
  readonly code = "AUTH_SESSION_CONFIGURATION_INVALID" as const;

  constructor() {
    super("Application Session configuration is invalid.");
    this.name = "ApplicationSessionConfigurationError";
  }
}

function isValidOpaqueString(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= 512 &&
    value === value.trim() &&
    !/[\u0000-\u001f\u007f]/u.test(value)
  );
}

export function assertIdentifier(value: unknown): string {
  if (!isValidOpaqueString(value)) {
    throw new ApplicationSessionConfigurationError();
  }

  return value;
}

export function assertEnvironment(value: unknown): string {
  const environment = assertIdentifier(value);
  if (/\s/u.test(environment)) {
    throw new ApplicationSessionConfigurationError();
  }

  return environment;
}

export function assertTimestamp(value: unknown): Date {
  if (!(value instanceof Date) || !Number.isFinite(value.getTime())) {
    throw new ApplicationSessionConfigurationError();
  }

  return new Date(value.getTime());
}

export function parseMaterial(value: unknown): string | null {
  return isValidOpaqueString(value) ? value : null;
}
