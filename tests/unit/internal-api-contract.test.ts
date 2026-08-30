import assert from "node:assert/strict";
import test from "node:test";

import {
  INTERNAL_API_INVALID_REQUEST_CODE,
  INTERNAL_API_INVALID_RESPONSE_CODE,
  INTERNAL_API_INTERNAL_ERROR_CODE,
  INTERNAL_API_SCHEMA_VERSION,
  SUPPORTED_INTERNAL_API_SCHEMA_VERSIONS,
  INTERNAL_API_UNSUPPORTED_SCHEMA_VERSION_CODE,
  InternalApiContractError,
  MAX_INTERNAL_API_PAYLOAD_BYTES,
  createInternalApiError,
  createInternalApiErrorResponse,
  createInternalApiRequest,
  createInternalApiResponse,
  deserializeInternalApiError,
  deserializeInternalApiRequest,
  deserializeInternalApiResponse,
  isInternalApiRequest,
  isInternalApiResponse,
  serializeInternalApiError,
  serializeInternalApiRequest,
  serializeInternalApiResponse,
  toInternalApiErrorPayload,
  validateInternalApiError,
  validateInternalApiErrorResponse,
  validateInternalApiRequest,
  validateInternalApiResponse,
  validateInternalApiResponseForRequest,
} from "@/src/shared/internal-api-contract.js";

const PAYLOAD_DIGEST =
  "sha256:0000000000000000000000000000000000000000000000000000000000000000";

function request(overrides: Record<string, unknown> = {}) {
  return {
    schemaVersion: INTERNAL_API_SCHEMA_VERSION,
    operationId: "operation-1",
    payloadDigest: PAYLOAD_DIGEST,
    restoreGeneration: 3,
    payload: { action: "heartbeat" },
    ...overrides,
  };
}

function assertContractError(
  operation: () => unknown,
  code: string,
  field?: string,
): void {
  assert.throws(operation, (error: unknown) => {
    assert.ok(error instanceof InternalApiContractError);
    assert.equal(error.code, code);
    assert.equal(error.field, field);
    return true;
  });
}

test("Browser and Runner share the versioned Envelope for requests and responses", () => {
  const input = request();
  const createdRequest = createInternalApiRequest(input);
  const createdResponse = createInternalApiResponse({
    ...input,
    payload: { accepted: true },
  });

  const serializedRequest = serializeInternalApiRequest(createdRequest);
  const serializedResponse = serializeInternalApiResponse(createdResponse);

  assert.deepEqual(
    deserializeInternalApiRequest(serializedRequest),
    createdRequest,
  );
  assert.deepEqual(
    deserializeInternalApiResponse(serializedResponse),
    createdResponse,
  );
  assert.deepEqual(
    validateInternalApiResponse(createdResponse),
    createdResponse,
  );
  assert.equal(isInternalApiRequest(createdRequest), true);
  assert.equal(isInternalApiResponse(createdResponse), true);
  assert.equal(createdRequest.schemaVersion, INTERNAL_API_SCHEMA_VERSION);
  assert.deepEqual(SUPPORTED_INTERNAL_API_SCHEMA_VERSIONS, [1]);
});

test("unsupported versions are rejected before payload processing", () => {
  let payloadRead = false;
  const hostilePayload = {
    toJSON() {
      payloadRead = true;
      return { action: "unexpected" };
    },
  };

  assertContractError(
    () =>
      validateInternalApiRequest(
        request({ schemaVersion: 2, payload: hostilePayload }),
      ),
    INTERNAL_API_UNSUPPORTED_SCHEMA_VERSION_CODE,
    "schemaVersion",
  );
  assert.equal(payloadRead, false);
});

test("invalid requests do not reach a state-changing callback", () => {
  let mutationCount = 0;
  const invalid = request({ operationId: "" });

  assertContractError(
    () => {
      const validated = validateInternalApiRequest(invalid);
      mutationCount += 1;
      return validated;
    },
    INTERNAL_API_INVALID_REQUEST_CODE,
    "operationId",
  );

  assert.equal(mutationCount, 0);
});

test("the creation and validation paths use the same exact Envelope fields", () => {
  const unknownFieldRequest = Object.assign(request(), {
    authorization: "synthetic-token",
  });

  assertContractError(
    () => createInternalApiRequest(unknownFieldRequest),
    INTERNAL_API_INVALID_REQUEST_CODE,
  );
  assertContractError(
    () => validateInternalApiResponse(unknownFieldRequest),
    INTERNAL_API_INVALID_RESPONSE_CODE,
  );
});

test("payload size is measured in UTF-8 JSON bytes and rejects only values above the limit", () => {
  const fittingPayload = "x".repeat(MAX_INTERNAL_API_PAYLOAD_BYTES - 2);
  const fitting = request({ payload: fittingPayload });
  assert.equal(validateInternalApiRequest(fitting).payload, fittingPayload);

  const oversizedPayload = "x".repeat(MAX_INTERNAL_API_PAYLOAD_BYTES - 1);
  assertContractError(
    () => validateInternalApiRequest(request({ payload: oversizedPayload })),
    "PAYLOAD_TOO_LARGE",
    "payload",
  );

  const unicodePayload = "あ".repeat(Math.ceil(MAX_INTERNAL_API_PAYLOAD_BYTES / 3));
  assertContractError(
    () => validateInternalApiRequest(request({ payload: unicodePayload })),
    "PAYLOAD_TOO_LARGE",
    "payload",
  );
});

test("response coupling requires the same operation and restore generation", () => {
  const input = request();
  const response = {
    ...input,
    payload: { result: "ok" },
  };

  assert.deepEqual(
    validateInternalApiResponseForRequest(input, response).payload,
    response.payload,
  );
  assertContractError(
    () =>
      validateInternalApiResponseForRequest(input, {
        ...response,
        operationId: "operation-2",
      }),
    INTERNAL_API_INVALID_RESPONSE_CODE,
    "operationId",
  );
  assertContractError(
    () =>
      validateInternalApiResponseForRequest(input, {
        ...response,
        restoreGeneration: 4,
      }),
    INTERNAL_API_INVALID_RESPONSE_CODE,
    "restoreGeneration",
  );
});

test("public errors use a fixed safe payload and round-trip through JSON", () => {
  const errorPayload = createInternalApiError(
    INTERNAL_API_INVALID_REQUEST_CODE,
    "payload",
  );
  assert.deepEqual(validateInternalApiError(errorPayload), errorPayload);
  assert.deepEqual(
    deserializeInternalApiError(serializeInternalApiError(errorPayload)),
    errorPayload,
  );
  const errorResponse = createInternalApiErrorResponse({
    ...request(),
    payload: errorPayload,
  });
  assert.deepEqual(validateInternalApiErrorResponse(errorResponse), errorResponse);

  const secret = "synthetic-secret-token";
  const path = "/Users/example/private/repository";
  const unknownError = toInternalApiErrorPayload(
    new Error(`${secret} ${path}`),
  );
  assert.equal(unknownError.code, INTERNAL_API_INTERNAL_ERROR_CODE);
  assert.doesNotMatch(JSON.stringify(unknownError), new RegExp(secret));
  assert.doesNotMatch(JSON.stringify(unknownError), new RegExp(path));
  assert.doesNotMatch(unknownError.message, /token|Users|repository/u);
});

test("malformed error values never echo secret, token, or local path data", () => {
  const secret = "synthetic-secret-token";
  const path = "/Users/example/private/repository";

  const malformedErrors: Array<readonly [unknown, string | undefined]> = [
    [
      { code: INTERNAL_API_INVALID_REQUEST_CODE, message: secret },
      "message",
    ],
    [
      { code: INTERNAL_API_INVALID_REQUEST_CODE, message: "safe", field: path },
      "message",
    ],
    [
      {
        code: INTERNAL_API_INVALID_REQUEST_CODE,
        message: "safe",
        [secret]: path,
      },
      undefined,
    ],
  ];

  for (const [value, field] of malformedErrors) {
    assertContractError(
      () => validateInternalApiError(value),
      "INVALID_ERROR",
      field,
    );
  }

  assertContractError(
    () => validateInternalApiErrorResponse(request({ payload: { error: secret } })),
    "INVALID_ERROR",
  );

  assert.doesNotMatch(
    JSON.stringify(toInternalApiErrorPayload(new Error(`${secret} ${path}`))),
    new RegExp(`${secret}|${path}`),
  );
});

test("serialized malformed messages fail with stable codes", () => {
  assertContractError(
    () => deserializeInternalApiRequest("not-json"),
    "SERIALIZATION_FAILED",
  );
  assertContractError(
    () => deserializeInternalApiResponse("not-json"),
    "SERIALIZATION_FAILED",
  );
  assertContractError(
    () => deserializeInternalApiError("not-json"),
    "SERIALIZATION_FAILED",
  );
});
