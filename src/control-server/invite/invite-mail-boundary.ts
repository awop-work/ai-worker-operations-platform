export type InviteMailPayload = Readonly<{
  recipientEmail: string;
  inviteUrl: string;
  token: string;
}>;

export type InviteConfirmationCodeMailPayload = Readonly<{
  recipientEmail: string;
  confirmationCode: string;
}>;

/**
 * Mail is deliberately a narrow boundary: no Project ID, name, or payload.
 * Confirmation-code delivery remains optional for invitation-only providers.
 */
export interface InviteMailAdapter {
  send(input: InviteMailPayload): PromiseLike<void> | void;
  sendConfirmationCode?(
    input: InviteConfirmationCodeMailPayload,
  ): PromiseLike<void> | void;
}

export type InviteMailPort = InviteMailAdapter;

export const INVITE_MAIL_DELIVERY_INVITATION = "INVITATION" as const;
export const INVITE_MAIL_DELIVERY_CONFIRMATION_CODE =
  "CONFIRMATION_CODE" as const;
export const INVITE_MAIL_DELIVERY_SENT = "SENT" as const;
export const INVITE_MAIL_DELIVERY_FAILED = "FAILED" as const;

export type InviteMailDeliveryKind =
  | typeof INVITE_MAIL_DELIVERY_INVITATION
  | typeof INVITE_MAIL_DELIVERY_CONFIRMATION_CODE;

export type InviteMailDeliveryStatus =
  | typeof INVITE_MAIL_DELIVERY_SENT
  | typeof INVITE_MAIL_DELIVERY_FAILED;

/**
 * Safe delivery metadata. Token, confirmation code, URL, and Project data are
 * intentionally absent so a recorder can be backed by operational logging.
 */
export type InviteMailDeliveryAttempt = Readonly<{
  inviteId: string;
  kind: InviteMailDeliveryKind;
  status: InviteMailDeliveryStatus;
}>;

export interface InviteMailDeliveryRecorder {
  record(input: InviteMailDeliveryAttempt): PromiseLike<void> | void;
}

export type InviteUrlInput = Readonly<{
  inviteId: string;
  token: string;
}>;

export type InviteUrlBuilder = (input: InviteUrlInput) => string;

export type InviteMailInvitationInput = Readonly<{
  inviteId: string;
  recipientEmail: string;
  token: string;
}>;

export type InviteMailConfirmationCodeInput = Readonly<{
  inviteId: string;
  recipientEmail: string;
  confirmationCode: string;
}>;

export type InviteMailBoundaryOptions = Readonly<{
  mailAdapter: InviteMailAdapter;
  mailDeliveryRecorder: InviteMailDeliveryRecorder;
  inviteUrlBuilder?: InviteUrlBuilder;
}>;

export type InviteMailBoundary = Readonly<{
  sendInvitation(input: InviteMailInvitationInput): Promise<void>;
  sendConfirmationCode(input: InviteMailConfirmationCodeInput): Promise<void>;
}>;

const INVITE_URL_ORIGIN = "https://awop.app" as const;

export { INVITE_URL_ORIGIN };

class InviteMailBoundaryError extends Error {
  constructor() {
    super("Invite mail delivery failed.");
    this.name = "InviteMailBoundaryError";
  }
}

function failConfiguration(): never {
  throw new Error("Invite mail boundary configuration is invalid.");
}

function isObjectLike(value: unknown): value is object {
  return (
    (typeof value === "object" && value !== null) ||
    typeof value === "function"
  );
}

function defaultInviteUrl(input: InviteUrlInput): string {
  return `${INVITE_URL_ORIGIN}/invites/${encodeURIComponent(input.inviteId)}?token=${encodeURIComponent(input.token)}`;
}

function validateInviteUrl(value: unknown): string {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > 4096 ||
    value !== value.trim() ||
    /\s/u.test(value) ||
    /[\u0000-\u001f\u007f]/u.test(value)
  ) {
    throw new InviteMailBoundaryError();
  }

  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    throw new InviteMailBoundaryError();
  }
  if (
    parsed.origin !== INVITE_URL_ORIGIN ||
    parsed.protocol !== "https:" ||
    parsed.username.length > 0 ||
    parsed.password.length > 0
  ) {
    throw new InviteMailBoundaryError();
  }
  return value;
}

export function createInviteMailBoundary(
  options: InviteMailBoundaryOptions,
): InviteMailBoundary {
  let mailAdapter: InviteMailAdapter;
  let mailDeliveryRecorder: InviteMailDeliveryRecorder;
  let inviteUrlBuilder: InviteUrlBuilder;
  try {
    if (typeof options !== "object" || options === null) {
      return failConfiguration();
    }

    const configuredMailAdapter = options.mailAdapter;
    if (
      !isObjectLike(configuredMailAdapter) ||
      typeof Reflect.get(configuredMailAdapter, "send") !== "function"
    ) {
      return failConfiguration();
    }

    const configuredRecorder = options.mailDeliveryRecorder;
    if (
      !isObjectLike(configuredRecorder) ||
      typeof Reflect.get(configuredRecorder, "record") !== "function"
    ) {
      return failConfiguration();
    }

    const configuredUrlBuilder = options.inviteUrlBuilder;
    if (
      configuredUrlBuilder !== undefined &&
      typeof configuredUrlBuilder !== "function"
    ) {
      return failConfiguration();
    }

    mailAdapter = configuredMailAdapter;
    mailDeliveryRecorder = configuredRecorder;
    inviteUrlBuilder = configuredUrlBuilder ?? defaultInviteUrl;
  } catch {
    return failConfiguration();
  }

  async function recordDelivery(
    input: InviteMailDeliveryAttempt,
  ): Promise<void> {
    try {
      await mailDeliveryRecorder.record(Object.freeze(input));
    } catch {
      throw new InviteMailBoundaryError();
    }
  }

  async function recordFailedDelivery(
    kind: InviteMailDeliveryKind,
    inviteId: string,
  ): Promise<never> {
    await recordDelivery({
      inviteId,
      kind,
      status: INVITE_MAIL_DELIVERY_FAILED,
    });
    throw new InviteMailBoundaryError();
  }

  async function sendInvitation(
    input: InviteMailInvitationInput,
  ): Promise<void> {
    let inviteUrl: string;
    try {
      inviteUrl = validateInviteUrl(
        inviteUrlBuilder({ inviteId: input.inviteId, token: input.token }),
      );
    } catch {
      await recordFailedDelivery(
        INVITE_MAIL_DELIVERY_INVITATION,
        input.inviteId,
      );
      throw new InviteMailBoundaryError();
    }

    const payload = Object.freeze({
      recipientEmail: input.recipientEmail,
      inviteUrl,
      token: input.token,
    });
    try {
      await mailAdapter.send(payload);
    } catch {
      await recordFailedDelivery(
        INVITE_MAIL_DELIVERY_INVITATION,
        input.inviteId,
      );
      throw new InviteMailBoundaryError();
    }
    await recordDelivery({
      inviteId: input.inviteId,
      kind: INVITE_MAIL_DELIVERY_INVITATION,
      status: INVITE_MAIL_DELIVERY_SENT,
    });
  }

  async function sendConfirmationCode(
    input: InviteMailConfirmationCodeInput,
  ): Promise<void> {
    let sendConfirmationCode: InviteMailAdapter["sendConfirmationCode"];
    try {
      sendConfirmationCode = mailAdapter.sendConfirmationCode;
    } catch {
      await recordFailedDelivery(
        INVITE_MAIL_DELIVERY_CONFIRMATION_CODE,
        input.inviteId,
      );
      throw new InviteMailBoundaryError();
    }
    if (typeof sendConfirmationCode !== "function") {
      await recordFailedDelivery(
        INVITE_MAIL_DELIVERY_CONFIRMATION_CODE,
        input.inviteId,
      );
      throw new InviteMailBoundaryError();
    }

    const confirmationCodeSender = sendConfirmationCode;
    const payload = Object.freeze({
      recipientEmail: input.recipientEmail,
      confirmationCode: input.confirmationCode,
    });
    try {
      await confirmationCodeSender.call(mailAdapter, payload);
    } catch {
      await recordFailedDelivery(
        INVITE_MAIL_DELIVERY_CONFIRMATION_CODE,
        input.inviteId,
      );
      throw new InviteMailBoundaryError();
    }
    await recordDelivery({
      inviteId: input.inviteId,
      kind: INVITE_MAIL_DELIVERY_CONFIRMATION_CODE,
      status: INVITE_MAIL_DELIVERY_SENT,
    });
  }

  return Object.freeze({ sendInvitation, sendConfirmationCode });
}
