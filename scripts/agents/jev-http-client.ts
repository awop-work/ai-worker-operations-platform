// Shared, non-LLM Jev HTTP boundary. Persist only sanitized network diagnostics;
// raw error messages and network URLs may contain sensitive information.
export type JevNetworkCode =
  | "dns-temporary"
  | "dns-not-found"
  | "connection-refused"
  | "connection-reset"
  | "connection-closed"
  | "connect-timeout"
  | "tls-error"
  | "network-error"
  | "unknown";

export type JevHttpResult =
  | Readonly<{ status: "ok"; body: unknown; latency_ms: number; attempts: number }>
  | Readonly<{
      status: "error";
      reason: "timeout" | "connection-error" | "http-error" | "invalid-response";
      latency_ms: number;
      attempts: number;
      network_code?: JevNetworkCode;
      http_status?: number;
    }>;

export type JevFetch = (input: string | URL, init?: RequestInit) => Promise<Response>;

const RETRY_DELAY_MS = 150;
const MAX_RETRIES = 2;
const RETRYABLE_HTTP = new Set([429, 502, 503, 504]);
const RETRYABLE_CODES = new Set<JevNetworkCode>([
  "dns-temporary",
  "connection-refused",
  "connection-reset",
  "connection-closed",
  "connect-timeout",
  "network-error",
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function classifyJevNetworkError(error: unknown): JevNetworkCode {
  let current: unknown = error;
  // Node fetch normally wraps the underlying error in TypeError.cause.
  for (let depth = 0; depth < 4 && isRecord(current); depth += 1) {
    const code = current.code;
    if (typeof code === "string") {
      if (code === "EAI_AGAIN") return "dns-temporary";
      if (code === "ENOTFOUND") return "dns-not-found";
      if (code === "ECONNREFUSED") return "connection-refused";
      if (code === "ECONNRESET") return "connection-reset";
      if (code === "UND_ERR_SOCKET" || code === "EPIPE") return "connection-closed";
      if (code === "ETIMEDOUT" || code === "UND_ERR_CONNECT_TIMEOUT") return "connect-timeout";
      if (/^(ERR_TLS_|CERT_|DEPTH_ZERO_SELF_SIGNED_CERT|UNABLE_TO_VERIFY_LEAF_SIGNATURE|SELF_SIGNED_CERT_IN_CHAIN)/u.test(code)) {
        return "tls-error";
      }
    }
    current = current.cause;
  }
  return "network-error";
}

export function resolveJevRetryCount(env: NodeJS.ProcessEnv): number {
  const value = env.AWOP_JEV_RETRY_COUNT;
  if (value === undefined || value.trim() === "") return 1;
  if (!/^[0-2]$/u.test(value.trim())) return 1;
  return Math.min(Number(value.trim()), MAX_RETRIES);
}

function pause(ms: number): Promise<void> {
  return new Promise((done) => setTimeout(done, ms));
}

export async function postJevChoice(
  input: Readonly<{
    url: string;
    apiKey: string;
    model: string;
    state: unknown;
    questionName: string;
    question: unknown;
    timeoutMs: number;
    agent: string;
    retries?: number;
  }>,
  fetchImpl: JevFetch = globalThis.fetch,
): Promise<JevHttpResult> {
  const start = Date.now();
  const retries = Math.max(0, Math.min(MAX_RETRIES, Math.trunc(input.retries ?? 1)));
  const body = JSON.stringify({
    state: input.state,
    model: input.model,
    questions: { [input.questionName]: input.question },
  });
  const headers = {
    Authorization: `Bearer ${input.apiKey}`,
    Accept: "application/json",
    "Content-Type": "application/json",
    "User-Agent": input.agent,
  };

  for (let index = 0; index <= retries; index += 1) {
    const attempts = index + 1;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), input.timeoutMs);
    let failure: Extract<JevHttpResult, { status: "error" }> | null = null;
    try {
      const response = await fetchImpl(input.url, {
        method: "POST",
        headers,
        body,
        signal: controller.signal,
      });
      if (!response.ok) {
        // Do not read or retain raw TypeSafe error bodies.
        failure = {
          status: "error",
          reason: "http-error",
          http_status: response.status,
          attempts,
          latency_ms: Date.now() - start,
        };
        if (!RETRYABLE_HTTP.has(response.status) || index >= retries) {
          return failure;
        }
      } else {
        try {
          const data: unknown = await response.json();
          return { status: "ok", body: data, latency_ms: Date.now() - start, attempts };
        } catch {
          return {
            status: "error",
            reason: controller.signal.aborted ? "timeout" : "invalid-response",
            latency_ms: Date.now() - start,
            attempts,
          };
        }
      }
    } catch (error: unknown) {
      const timedOut = controller.signal.aborted;
      const code = timedOut ? undefined : classifyJevNetworkError(error);
      failure = {
        status: "error",
        reason: timedOut ? "timeout" : "connection-error",
        latency_ms: Date.now() - start,
        attempts,
        ...(code ? { network_code: code } : {}),
      };
      if (timedOut || index >= retries || !RETRYABLE_CODES.has(code ?? "unknown")) {
        return failure;
      }
    } finally {
      clearTimeout(timer);
    }

    // A bounded backoff is used only for transient network/HTTP failures.
    if (failure && index < retries) await pause(RETRY_DELAY_MS * attempts);
  }
  throw new Error("unreachable Jev request retry state");
}
