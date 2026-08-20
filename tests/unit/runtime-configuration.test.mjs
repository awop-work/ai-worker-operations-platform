import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import test from "node:test";

import {
  ConfigurationError,
  readHttpOrigin,
  toSafeConfigurationMessage,
} from "../../dist/shared/runtime-configuration.js";

const runnerEntry = fileURLToPath(
  new URL("../../dist/local-runner/main.js", import.meta.url),
);

test("HTTP originを正規化する", () => {
  assert.equal(
    readHttpOrigin(
      { CONTROL_SERVER_URL: "http://127.0.0.1:3000" },
      "CONTROL_SERVER_URL",
    ),
    "http://127.0.0.1:3000",
  );
});

test("不足した設定は項目名だけを示す", () => {
  assert.throws(
    () => readHttpOrigin({}, "CONTROL_SERVER_URL"),
    (error) => {
      assert.ok(error instanceof ConfigurationError);
      assert.equal(
        error.message,
        "Missing required configuration: CONTROL_SERVER_URL",
      );
      return true;
    },
  );
});

test("不正なURLに含まれる値をErrorへ出さない", () => {
  const secret = "synthetic-secret";

  assert.throws(
    () =>
      readHttpOrigin(
        { CONTROL_SERVER_URL: `https://user:${secret}@example.test` },
        "CONTROL_SERVER_URL",
      ),
    (error) => {
      assert.ok(error instanceof ConfigurationError);
      assert.equal(
        error.message,
        "Invalid URL configuration: CONTROL_SERVER_URL",
      );
      assert.doesNotMatch(error.message, new RegExp(secret));
      return true;
    },
  );
});

test("想定外のErrorに含まれる値を安全なMessageへ変換する", () => {
  const secret = "unexpected-synthetic-secret";

  assert.equal(
    toSafeConfigurationMessage(new Error(secret)),
    "Configuration error",
  );
});

test("Runnerは設定不足時に値を出さず終了する", () => {
  const result = spawnSync(process.execPath, [runnerEntry], {
    encoding: "utf8",
    env: {},
  });

  assert.equal(result.status, 1);
  assert.equal(result.stdout, "");
  assert.match(result.stderr, /CONTROL_SERVER_URL/);
});

test("Runnerは不正設定の値を標準出力と標準Errorへ出さない", () => {
  const secret = "runner-synthetic-secret";
  const result = spawnSync(process.execPath, [runnerEntry], {
    encoding: "utf8",
    env: {
      CONTROL_SERVER_URL: `https://user:${secret}@example.test`,
    },
  });

  assert.equal(result.status, 1);
  assert.equal(result.stdout, "");
  assert.equal(
    result.stderr,
    "Invalid URL configuration: CONTROL_SERVER_URL\n",
  );
  assert.doesNotMatch(result.stdout, new RegExp(secret));
  assert.doesNotMatch(result.stderr, new RegExp(secret));
});

test("Runnerは共有Health型のJSONを出力する", () => {
  const result = spawnSync(process.execPath, [runnerEntry], {
    encoding: "utf8",
    env: { CONTROL_SERVER_URL: "http://127.0.0.1:3000" },
  });

  assert.equal(result.status, 0);
  assert.equal(result.stderr, "");
  assert.deepEqual(JSON.parse(result.stdout), {
    schemaVersion: 1,
    service: "local-runner",
    status: "ok",
  });
});
