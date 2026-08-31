import assert from "node:assert/strict";
import test from "node:test";

import {
  KEYCHAIN_ACCESS_POLICY,
  createKeychainItemIdentity,
  parseServerIssuedRunnerBinding,
} from "@/src/local-runner/credential-contract.js";
import {
  KEYCHAIN_OPERATION_OK,
  KeychainCredentialStore,
  KeychainCredentialStoreConfigurationError,
  type SecurityCommandRunner,
} from "@/src/local-runner/keychain-credential-store.js";
import type {
  NativeKeychainBridgeResult,
  NativeKeychainBridgeRunner,
  NativeKeychainRequest,
} from "@/src/local-runner/native/keychain-bridge.js";

const BINDING = parseServerIssuedRunnerBinding({
  status: "registered",
  runnerId: "runner-1",
  ownerUserId: "owner-1",
  controlServerOrigin: "https://control.example.test",
});
const IDENTITY = createKeychainItemIdentity(BINDING);
const OTHER_BINDING = parseServerIssuedRunnerBinding({
  status: "registered",
  runnerId: "runner-2",
  ownerUserId: BINDING.ownerUserId,
  controlServerOrigin: BINDING.canonicalControlServerOrigin,
});
const OTHER_IDENTITY = createKeychainItemIdentity({
  ...OTHER_BINDING,
});
const CREDENTIAL_A = "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";
const CREDENTIAL_B = "AQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQE";
const LOGIN_KEYCHAIN_PATH =
  "/Users/test/Library/Keychains/login.keychain-db";

type Command = Readonly<{
  args: readonly string[];
}>;

class FakeSecurityRunner implements SecurityCommandRunner {
  readonly commands: Command[] = [];
  loginKeychainPath = LOGIN_KEYCHAIN_PATH;
  loginKeychainFailure:
    | "unavailable"
    | "malformed"
    | "mismatch"
    | "stderr"
    | undefined;

  run(args: readonly string[]) {
    this.commands.push({ args: [...args] });
    if (args[0] !== "login-keychain") {
      return { exitCode: 1, stdout: "", stderr: "unknown command" };
    }

    if (this.loginKeychainFailure === "unavailable") {
      return {
        exitCode: 1,
        stdout: "",
        stderr: "login keychain unavailable: operating system detail",
      };
    }
    if (this.loginKeychainFailure === "malformed") {
      return { exitCode: 0, stdout: "not-a-keychain\n", stderr: "" };
    }
    if (this.loginKeychainFailure === "mismatch") {
      return {
        exitCode: 0,
        stdout: "/Users/test/Library/Keychains/other.keychain-db\n",
        stderr: "",
      };
    }
    if (this.loginKeychainFailure === "stderr") {
      return {
        exitCode: 0,
        stdout: `${this.loginKeychainPath}\n`,
        stderr: "unexpected operating system detail",
      };
    }
    return {
      exitCode: 0,
      stdout: `${this.loginKeychainPath}\n`,
      stderr: "",
    };
  }
}

class FakeNativeKeychainRunner implements NativeKeychainBridgeRunner {
  readonly requests: NativeKeychainRequest[] = [];
  credential: string | undefined;
  failure:
    | "locked"
    | "denied"
    | "missing"
    | "cleanup"
    | "unknown"
    | "malformed"
    | "missing-value"
    | undefined;
  failUpdateWithoutMutation = false;

  run(request: NativeKeychainRequest): NativeKeychainBridgeResult {
    this.requests.push({ ...request });

    if (this.failure === "unknown") {
      throw new Error("credential, query, and OS detail must not escape");
    }
    if (this.failure === "locked" || this.failure === "denied") {
      return { status: "access-denied" };
    }
    if (this.failure === "malformed" && request.operation === "get") {
      return { status: "ok", value: "not-a-valid-credential" };
    }
    if (this.failure === "missing-value" && request.operation === "get") {
      return { status: "ok" };
    }

    if (request.operation === "save") {
      if (this.credential !== undefined) {
        return { status: "unavailable" };
      }
      this.credential = request.credential;
      return { status: "ok" };
    }

    if (request.operation === "get") {
      if (this.credential === undefined) {
        return { status: "not-found" };
      }
      return { status: "ok", value: this.credential };
    }

    if (request.operation === "update") {
      if (this.credential === undefined) {
        return { status: "not-found" };
      }
      if (this.failUpdateWithoutMutation) {
        return { status: "unavailable" };
      }
      this.credential = request.credential;
      return { status: "ok" };
    }

    if (this.failure === "cleanup") {
      return { status: "unavailable" };
    }
    if (this.credential === undefined) {
      return { status: "not-found" };
    }
    this.credential = undefined;
    return { status: "ok" };
  }
}

function store(
  runner: FakeSecurityRunner,
  nativeRunner: FakeNativeKeychainRunner,
): KeychainCredentialStore {
  return new KeychainCredentialStore(
    BINDING,
    runner,
    KEYCHAIN_ACCESS_POLICY,
    nativeRunner,
  );
}

function assertFailure(
  result: { ok: boolean; status: string; reasonCode?: string },
  reasonCode: string,
): void {
  assert.deepEqual(result, {
    ok: false,
    status: "PAUSED",
    reasonCode,
  });
}

function assertUsesResolvedLoginKeychain(
  request: NativeKeychainRequest,
): void {
  assert.equal(request.keychainPath, LOGIN_KEYCHAIN_PATH);
}

function assertCredential(
  request: NativeKeychainRequest,
  credential: string,
): void {
  if (request.operation !== "save" && request.operation !== "update") {
    assert.fail("expected a write request");
  }
  assert.equal(request.credential, credential);
}

test("save/get use the native bridge and never put the credential in CLI argv", () => {
  const runner = new FakeSecurityRunner();
  const nativeRunner = new FakeNativeKeychainRunner();
  const keychain = store(runner, nativeRunner);

  assert.deepEqual(keychain.save(IDENTITY, CREDENTIAL_A), {
    ok: true,
    status: KEYCHAIN_OPERATION_OK,
  });
  assert.deepEqual(keychain.get(IDENTITY), {
    ok: true,
    status: KEYCHAIN_OPERATION_OK,
    value: CREDENTIAL_A,
  });

  assert.deepEqual(
    nativeRunner.requests.map(({ operation }) => operation),
    ["save", "get"],
  );
  assertCredential(nativeRunner.requests[0] as NativeKeychainRequest, CREDENTIAL_A);
  assert.equal(JSON.stringify(runner.commands).includes(CREDENTIAL_A), false);
  assert.equal(runner.commands.length, 1);
  assert.deepEqual(runner.commands[0]?.args, ["login-keychain", "-d", "user"]);
  for (const request of nativeRunner.requests) {
    assertUsesResolvedLoginKeychain(request);
  }
});

test("save does not overwrite an existing item", () => {
  const runner = new FakeSecurityRunner();
  const nativeRunner = new FakeNativeKeychainRunner();
  const keychain = store(runner, nativeRunner);

  assert.equal(keychain.save(IDENTITY, CREDENTIAL_A).ok, true);
  assertFailure(
    keychain.save(IDENTITY, CREDENTIAL_B),
    "CREDENTIAL_UNAVAILABLE",
  );
  assert.equal(nativeRunner.credential, CREDENTIAL_A);
  assert.deepEqual(
    nativeRunner.requests.map(({ operation }) => operation),
    ["save", "save"],
  );
  assert.equal(JSON.stringify(runner.commands).includes(CREDENTIAL_B), false);
});

test("update replaces the item with one atomic native operation", () => {
  const runner = new FakeSecurityRunner();
  const nativeRunner = new FakeNativeKeychainRunner();
  const keychain = store(runner, nativeRunner);
  nativeRunner.credential = CREDENTIAL_A;

  assert.deepEqual(keychain.update(IDENTITY, CREDENTIAL_B), {
    ok: true,
    status: KEYCHAIN_OPERATION_OK,
  });
  assert.equal(nativeRunner.credential, CREDENTIAL_B);
  assert.deepEqual(
    nativeRunner.requests.map(({ operation }) => operation),
    ["update"],
  );
  assertCredential(nativeRunner.requests[0] as NativeKeychainRequest, CREDENTIAL_B);
  assert.equal(JSON.stringify(runner.commands).includes(CREDENTIAL_B), false);
});

test("update and delete never create or remove an item when it is missing", () => {
  const runner = new FakeSecurityRunner();
  const nativeRunner = new FakeNativeKeychainRunner();
  const keychain = store(runner, nativeRunner);

  assertFailure(
    keychain.update(IDENTITY, CREDENTIAL_B),
    "CREDENTIAL_NOT_FOUND",
  );
  assertFailure(keychain.delete(IDENTITY), "CREDENTIAL_NOT_FOUND");
  assert.equal(nativeRunner.credential, undefined);
  assert.deepEqual(
    nativeRunner.requests.map(({ operation }) => operation),
    ["update", "delete"],
  );
});

test("failed update preserves the previous credential and never deletes first", () => {
  const runner = new FakeSecurityRunner();
  const nativeRunner = new FakeNativeKeychainRunner();
  const keychain = store(runner, nativeRunner);
  nativeRunner.credential = CREDENTIAL_A;
  nativeRunner.failUpdateWithoutMutation = true;

  assertFailure(
    keychain.update(IDENTITY, CREDENTIAL_B),
    "CREDENTIAL_UNAVAILABLE",
  );
  assert.equal(nativeRunner.credential, CREDENTIAL_A);
  assert.deepEqual(
    nativeRunner.requests.map(({ operation }) => operation),
    ["update"],
  );
  assert.equal(
    nativeRunner.requests.some(({ operation }) => operation === "delete"),
    false,
  );
});

test("all CRUD requests use the resolved Login Keychain", () => {
  const runner = new FakeSecurityRunner();
  const nativeRunner = new FakeNativeKeychainRunner();
  const keychain = store(runner, nativeRunner);
  nativeRunner.credential = CREDENTIAL_A;

  assert.equal(keychain.get(IDENTITY).ok, true);
  assert.equal(keychain.update(IDENTITY, CREDENTIAL_B).ok, true);
  assert.equal(keychain.delete(IDENTITY).ok, true);

  assert.deepEqual(
    nativeRunner.requests.map(({ operation }) => operation),
    ["get", "update", "delete"],
  );
  for (const request of nativeRunner.requests) {
    assertUsesResolvedLoginKeychain(request);
    assert.equal(request.keychainPath.includes("default"), false);
  }
});

test("missing, locked, and access-denied states fail closed", () => {
  const runner = new FakeSecurityRunner();
  const nativeRunner = new FakeNativeKeychainRunner();
  const keychain = store(runner, nativeRunner);

  assertFailure(keychain.get(IDENTITY), "CREDENTIAL_NOT_FOUND");
  nativeRunner.failure = "locked";
  assertFailure(keychain.get(IDENTITY), "CREDENTIAL_ACCESS_DENIED");
  nativeRunner.failure = "denied";
  assertFailure(keychain.delete(IDENTITY), "CREDENTIAL_ACCESS_DENIED");
});

test("delete treats cleanup failure as failure and removes only after success", () => {
  const runner = new FakeSecurityRunner();
  const nativeRunner = new FakeNativeKeychainRunner();
  const keychain = store(runner, nativeRunner);
  nativeRunner.credential = CREDENTIAL_A;
  nativeRunner.failure = "cleanup";

  assertFailure(keychain.delete(IDENTITY), "CREDENTIAL_UNAVAILABLE");
  assert.equal(nativeRunner.credential, CREDENTIAL_A);
  nativeRunner.failure = undefined;
  assert.deepEqual(keychain.delete(IDENTITY), {
    ok: true,
    status: KEYCHAIN_OPERATION_OK,
  });
  assert.equal(nativeRunner.credential, undefined);
});

test("wrong identity and malformed credential fail closed without a bridge request", () => {
  const runner = new FakeSecurityRunner();
  const nativeRunner = new FakeNativeKeychainRunner();
  const keychain = store(runner, nativeRunner);
  const wrongOwner = createKeychainItemIdentity({
    ...BINDING,
    ownerUserId: "other-owner",
  });

  assertFailure(
    keychain.save(wrongOwner, CREDENTIAL_A),
    "CREDENTIAL_UNAVAILABLE",
  );
  assertFailure(
    keychain.save(IDENTITY, "credential-not-valid"),
    "CREDENTIAL_UNAVAILABLE",
  );
  assert.equal(nativeRunner.requests.length, 0);
});

test("malformed bridge output and backend errors never expose values or OS details", () => {
  const runner = new FakeSecurityRunner();
  const nativeRunner = new FakeNativeKeychainRunner();
  const keychain = store(runner, nativeRunner);

  nativeRunner.failure = "malformed";
  const malformed = keychain.get(IDENTITY);
  assertFailure(malformed, "CREDENTIAL_UNAVAILABLE");
  assert.equal(JSON.stringify(malformed).includes("not-a-valid-credential"), false);

  nativeRunner.failure = "missing-value";
  const missingValue = keychain.get(IDENTITY);
  assertFailure(missingValue, "CREDENTIAL_UNAVAILABLE");

  nativeRunner.failure = "unknown";
  const failure = keychain.delete(IDENTITY);
  assertFailure(failure, "CREDENTIAL_UNAVAILABLE");
  assert.equal(JSON.stringify(failure).includes("credential, query"), false);
});

test("store rejects invalid policy and arbitrary runners", () => {
  const runner = new FakeSecurityRunner();
  const nativeRunner = new FakeNativeKeychainRunner();
  assert.throws(
    () =>
      new KeychainCredentialStore(
        BINDING,
        runner,
        {
          ...KEYCHAIN_ACCESS_POLICY,
          allowExport: true,
        },
        nativeRunner,
      ),
    /Keychain is unavailable/u,
  );
  assert.throws(
    () =>
      new KeychainCredentialStore(
        BINDING,
        {},
        KEYCHAIN_ACCESS_POLICY,
        nativeRunner,
      ),
    /Keychain is unavailable/u,
  );
  assert.throws(
    () =>
      new KeychainCredentialStore(
        BINDING,
        runner,
        KEYCHAIN_ACCESS_POLICY,
        {},
      ),
    /Keychain is unavailable/u,
  );
  assert.throws(
    () =>
      new KeychainCredentialStore(
        BINDING,
        runner,
        {
          ...KEYCHAIN_ACCESS_POLICY,
          keychain: "default",
        },
        nativeRunner,
      ),
    (error: unknown) => error instanceof KeychainCredentialStoreConfigurationError,
  );
  assert.equal(runner.commands.length, 0);
});

test("Login Keychain resolution failure or mismatch stops without default fallback", () => {
  for (const failure of [
    "unavailable",
    "malformed",
    "mismatch",
    "stderr",
  ] as const) {
    const runner = new FakeSecurityRunner();
    const nativeRunner = new FakeNativeKeychainRunner();
    runner.loginKeychainFailure = failure;

    assert.throws(
      () =>
        new KeychainCredentialStore(
          BINDING,
          runner,
          KEYCHAIN_ACCESS_POLICY,
          nativeRunner,
        ),
      (error: unknown) =>
        error instanceof KeychainCredentialStoreConfigurationError &&
        error.message === "Runner Credential Keychain is unavailable.",
    );
    assert.equal(nativeRunner.requests.length, 0);
    assert.equal(
      runner.commands.some(({ args }) => args.includes("default")),
      false,
    );
  }
});

test("item identity remains exact and scoped to the server binding", () => {
  const runner = new FakeSecurityRunner();
  const nativeRunner = new FakeNativeKeychainRunner();
  const keychain = store(runner, nativeRunner);
  assertFailure(keychain.delete(OTHER_IDENTITY), "CREDENTIAL_UNAVAILABLE");
  assert.equal(nativeRunner.requests.length, 0);
  assert.equal(IDENTITY.account.includes(BINDING.runnerId), true);
});
