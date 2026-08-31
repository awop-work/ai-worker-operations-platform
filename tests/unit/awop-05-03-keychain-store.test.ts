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
  credential: string | undefined;
  failure: "locked" | "denied" | "missing" | "cleanup" | "unknown" | undefined;
  loginKeychainPath = LOGIN_KEYCHAIN_PATH;
  loginKeychainFailure:
    | "unavailable"
    | "malformed"
    | "mismatch"
    | "stderr"
    | undefined;

  run(args: readonly string[]) {
    this.commands.push({ args: [...args] });
    const command = args[0];
    if (command === "login-keychain") {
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
    if (this.failure !== undefined) {
      const failure = this.failure;
      if (failure === "missing" && command === "find-generic-password") {
        return { exitCode: 1, stdout: "", stderr: "SecKeychain item not found" };
      }
      if (failure === "locked") {
        return { exitCode: 1, stdout: "", stderr: "Keychain is locked" };
      }
      if (failure === "denied") {
        return { exitCode: 1, stdout: "", stderr: "User interaction is not allowed" };
      }
      if (failure === "cleanup" && command === "delete-generic-password") {
        return { exitCode: 1, stdout: "", stderr: "delete failed: operating system detail" };
      }
      if (failure === "unknown") {
        throw new Error("credential, query, and OS detail must not escape");
      }
    }

    if (command === "find-generic-password") {
      if (this.credential === undefined) {
        return { exitCode: 1, stdout: "", stderr: "item not found" };
      }
      return { exitCode: 0, stdout: `${this.credential}\n`, stderr: "" };
    }

    if (command === "delete-generic-password") {
      if (this.credential === undefined) {
        return { exitCode: 1, stdout: "", stderr: "item not found" };
      }
      this.credential = undefined;
      return { exitCode: 0, stdout: "", stderr: "" };
    }

    return { exitCode: 1, stdout: "", stderr: "unknown command" };
  }
}

function store(runner: FakeSecurityRunner): KeychainCredentialStore {
  return new KeychainCredentialStore(BINDING, runner, KEYCHAIN_ACCESS_POLICY);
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

function operationCommands(runner: FakeSecurityRunner): readonly Command[] {
  return runner.commands.filter(({ args }) => args[0] !== "login-keychain");
}

function assertUsesResolvedLoginKeychain(command: Command): void {
  assert.equal(command.args.at(-1), LOGIN_KEYCHAIN_PATH);
}

test("save and update fail closed without an approved credential input boundary", () => {
  const runner = new FakeSecurityRunner();
  const keychain = store(runner);
  runner.credential = CREDENTIAL_A;

  assertFailure(keychain.save(IDENTITY, CREDENTIAL_A), "CREDENTIAL_UNAVAILABLE");
  assertFailure(
    keychain.update(IDENTITY, CREDENTIAL_B),
    "CREDENTIAL_UNAVAILABLE",
  );
  assert.equal(runner.credential, CREDENTIAL_A);
  assert.equal(operationCommands(runner).length, 0);
  assert.equal(JSON.stringify(runner.commands).includes(CREDENTIAL_A), false);
  assert.equal(JSON.stringify(runner.commands).includes(CREDENTIAL_B), false);
});

test("get and delete continue to use the resolved Login Keychain", () => {
  const runner = new FakeSecurityRunner();
  const keychain = store(runner);
  runner.credential = CREDENTIAL_A;

  assert.deepEqual(keychain.get(IDENTITY), {
    ok: true,
    status: KEYCHAIN_OPERATION_OK,
    value: CREDENTIAL_A,
  });
  assert.deepEqual(keychain.delete(IDENTITY), {
    ok: true,
    status: KEYCHAIN_OPERATION_OK,
  });

  const resolver = runner.commands.find(
    ({ args }) => args[0] === "login-keychain",
  );
  assert.ok(resolver);
  assert.deepEqual(resolver.args, ["login-keychain", "-d", "user"]);

  const operations = operationCommands(runner);
  assert.deepEqual(
    operations.map(({ args }) => args[0]),
    ["find-generic-password", "delete-generic-password"],
  );
  for (const operation of operations) {
    assertUsesResolvedLoginKeychain(operation);
    assert.equal(operation.args.includes("default"), false);
  }
});

test("update preserves the existing credential while writes are unavailable", () => {
  const runner = new FakeSecurityRunner();
  const keychain = store(runner);
  runner.credential = CREDENTIAL_A;

  assertFailure(
    keychain.update(IDENTITY, CREDENTIAL_B),
    "CREDENTIAL_UNAVAILABLE",
  );
  assert.equal(runner.credential, CREDENTIAL_A);
  assert.equal(operationCommands(runner).length, 0);
});

test("an unavailable update and missing delete never mutate an item", () => {
  const runner = new FakeSecurityRunner();
  const keychain = store(runner);

  assertFailure(keychain.update(IDENTITY, CREDENTIAL_B), "CREDENTIAL_UNAVAILABLE");
  assertFailure(keychain.delete(IDENTITY), "CREDENTIAL_NOT_FOUND");
  assert.equal(runner.credential, undefined);
  assert.equal(runner.commands.some(({ args }) => args.includes("-U")), false);
});

test("missing, locked, and access-denied states fail closed", () => {
  const runner = new FakeSecurityRunner();
  const keychain = store(runner);

  runner.failure = "missing";
  assertFailure(keychain.get(IDENTITY), "CREDENTIAL_NOT_FOUND");
  runner.failure = "locked";
  assertFailure(keychain.get(IDENTITY), "CREDENTIAL_ACCESS_DENIED");
  runner.failure = "denied";
  assertFailure(keychain.get(IDENTITY), "CREDENTIAL_ACCESS_DENIED");
  assert.deepEqual(keychain.get(IDENTITY), {
    ok: false,
    status: "PAUSED",
    reasonCode: "CREDENTIAL_ACCESS_DENIED",
  });
});

test("delete treats cleanup failure as failure and removes only after success", () => {
  const runner = new FakeSecurityRunner();
  const keychain = store(runner);
  runner.credential = CREDENTIAL_A;
  runner.failure = "cleanup";

  assertFailure(keychain.delete(IDENTITY), "CREDENTIAL_UNAVAILABLE");
  assert.equal(runner.credential, CREDENTIAL_A);
  runner.failure = undefined;
  assert.deepEqual(keychain.delete(IDENTITY), {
    ok: true,
    status: KEYCHAIN_OPERATION_OK,
  });
  assert.equal(runner.credential, undefined);
});

test("wrong identity and malformed credential fail closed without a command", () => {
  const runner = new FakeSecurityRunner();
  const keychain = store(runner);
  const wrongOwner = createKeychainItemIdentity({
    ...BINDING,
    ownerUserId: "other-owner",
  });

  assertFailure(keychain.save(wrongOwner, CREDENTIAL_A), "CREDENTIAL_UNAVAILABLE");
  assertFailure(keychain.save(IDENTITY, "credential-not-valid"), "CREDENTIAL_UNAVAILABLE");
  assert.equal(operationCommands(runner).length, 0);
});

test("malformed output and unknown backend errors never expose values or OS details", () => {
  const runner = new FakeSecurityRunner();
  const keychain = store(runner);
  runner.credential = "not-a-valid-credential";
  const malformed = keychain.get(IDENTITY);
  assertFailure(malformed, "CREDENTIAL_UNAVAILABLE");
  assert.equal(JSON.stringify(malformed).includes("not-a-valid-credential"), false);

  runner.failure = "unknown";
  const failure = keychain.delete(IDENTITY);
  assertFailure(failure, "CREDENTIAL_UNAVAILABLE");
  assert.equal(JSON.stringify(failure).includes("credential, query"), false);
});

test("store rejects an invalid policy and never accepts an arbitrary runner", () => {
  const runner = new FakeSecurityRunner();
  assert.throws(
    () => new KeychainCredentialStore(BINDING, runner, { ...KEYCHAIN_ACCESS_POLICY, allowExport: true }),
    /Keychain is unavailable/u,
  );
  assert.throws(
    () => new KeychainCredentialStore(BINDING, {}, KEYCHAIN_ACCESS_POLICY),
    /Keychain is unavailable/u,
  );
  assert.throws(
    () =>
      new KeychainCredentialStore(BINDING, runner, {
        ...KEYCHAIN_ACCESS_POLICY,
        keychain: "default",
      }),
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
    runner.loginKeychainFailure = failure;

    assert.throws(
      () => new KeychainCredentialStore(BINDING, runner, KEYCHAIN_ACCESS_POLICY),
      (error: unknown) =>
        error instanceof KeychainCredentialStoreConfigurationError &&
        error.message === "Runner Credential Keychain is unavailable.",
    );
    assert.equal(operationCommands(runner).length, 0);
    assert.equal(
      runner.commands.some(({ args }) => args.includes("default")),
      false,
    );
  }
});

test("item identity remains exact and scoped to the server binding", () => {
  const runner = new FakeSecurityRunner();
  const keychain = store(runner);
  assertFailure(keychain.delete(OTHER_IDENTITY), "CREDENTIAL_UNAVAILABLE");
  assert.equal(operationCommands(runner).length, 0);
  assert.equal(IDENTITY.account.includes(BINDING.runnerId), true);
});
