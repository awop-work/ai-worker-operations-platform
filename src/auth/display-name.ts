const MAX_DISPLAY_NAME_LENGTH = 256;

export class DisplayNameError extends Error {
  readonly code = "AUTH_DISPLAY_NAME_INVALID" as const;

  constructor() {
    super("Display name is unavailable.");
    this.name = "DisplayNameError";
  }
}

export type DisplayNameInput = Readonly<{
  displayName?: unknown;
  githubAccountName: unknown;
}>;

function normalizeDisplayName(value: unknown): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  if (typeof value !== "string") {
    throw new DisplayNameError();
  }

  const normalized = value.trim();
  if (normalized.length === 0) {
    return null;
  }
  if (
    normalized.length > MAX_DISPLAY_NAME_LENGTH ||
    /[\u0000-\u001f\u007f]/u.test(normalized)
  ) {
    throw new DisplayNameError();
  }

  return normalized;
}

export function resolveDisplayName(input: DisplayNameInput): string {
  const displayName = normalizeDisplayName(input.displayName);
  if (displayName !== null) {
    return displayName;
  }

  const githubAccountName = normalizeDisplayName(input.githubAccountName);
  if (githubAccountName === null) {
    throw new DisplayNameError();
  }

  return githubAccountName;
}
