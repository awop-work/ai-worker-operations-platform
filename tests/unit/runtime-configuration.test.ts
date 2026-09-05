import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import test from "node:test";

import {
  ConfigurationError,
  readHttpOrigin,
  toSafeConfigurationMessage,
} from "@/src/shared/runtime-configuration.js";

const runnerEntry = fileURLToPath(
  new URL("../../src/local-runner/main.js", import.meta.url),
);

const disabledRunnerStartupReport = {
  service: "local-runner",
  status: "DISABLED",
  taskReceipt: "DISABLED",
  releaseStatus: "RELEASE_BLOCKER",
  reason: "production-wire-unavailable",
} as const;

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

test("RunnerはProduction wire未構成時に安全停止する", () => {
  const result = spawnSync(process.execPath, [runnerEntry], {
    encoding: "utf8",
    env: {},
  });

  assert.equal(result.status, 1);
  assert.equal(result.stdout, "");
  assert.deepEqual(
    JSON.parse(result.stderr.trim()),
    disabledRunnerStartupReport,
  );
});

test("Runnerは未構成wireの安全停止結果へ設定値を出さない", () => {
  const secret = "runner-synthetic-secret";
  const result = spawnSync(process.execPath, [runnerEntry], {
    encoding: "utf8",
    env: {
      CONTROL_SERVER_URL: `https://user:${secret}@example.test`,
    },
  });

  assert.equal(result.status, 1);
  assert.equal(result.stdout, "");
  assert.deepEqual(
    JSON.parse(result.stderr.trim()),
    disabledRunnerStartupReport,
  );
  assert.doesNotMatch(result.stdout, new RegExp(secret));
  assert.doesNotMatch(result.stderr, new RegExp(secret));
});

test("Runnerはwire未構成時に通常Healthではなく安全停止JSONを出力する", () => {
  const result = spawnSync(process.execPath, [runnerEntry], {
    encoding: "utf8",
    env: { CONTROL_SERVER_URL: "http://127.0.0.1:3000" },
  });

  assert.equal(result.status, 1);
  assert.equal(result.stdout, "");
  assert.deepEqual(
    JSON.parse(result.stderr.trim()),
    disabledRunnerStartupReport,
  );
});
