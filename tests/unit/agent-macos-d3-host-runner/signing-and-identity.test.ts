// Scenario family extracted from the original suite.
import {
  assert,
  test,
  D3_BRIDGE_EXECUTABLE_NAME,
  D3_HOST_BUNDLE_PATH_ENV,
  D3_HOST_REQUEST_SCHEMA_VERSION,
  createD3HostRequest,
  executeD3HostRequest,
  VALID_TEAM_IDENTIFIER,
  VALID_APPLICATION_IDENTIFIER_PREFIX,
  VALID_BUNDLE_IDENTIFIER,
  VALID_APPLICATION_IDENTIFIER,
  VALID_ENTITLEMENTS,
  VALID_INFO_PLIST,
  VALID_PROFILE,
  PASS_RESULT,
  INVALID_MACOS_VERSION_PROBES,
  INVALID_PROFILE_IDENTITY_SHAPES,
  createBundleFixture,
  removeFixture,
  environment,
  successfulPreflightRunner,
} from "./fixtures.js";

test("signed Host, Child, Bridge, profile, deep strict signature, and entitlements gate before fixed Host execution", () => {
  assert.equal(D3_BRIDGE_EXECUTABLE_NAME, "AWOPKeychainBridge");
  const fixture = createBundleFixture();
  try {
    const calls: Array<Readonly<{ command: string; args: readonly string[]; env: NodeJS.ProcessEnv; input?: string }>> = [];
    const result = executeD3HostRequest(
      createD3HostRequest("requestid12345678"),
      {
        env: environment(fixture.bundle),
        platform: "darwin",
        arch: "arm64",
        processRunner: successfulPreflightRunner(calls),
      },
    );

    assert.deepEqual(result, PASS_RESULT);
    assert.equal(
      calls.some((call) =>
        call.command === "/usr/bin/codesign" &&
        call.args.includes("--verify") &&
        call.args.includes("--deep") &&
        call.args.includes("--strict") &&
        call.args.some((arg) => arg.endsWith(".app")),
      ),
      true,
    );
    assert.equal(calls.some((call) => call.command === "/usr/bin/security"), true);
    assert.equal(calls.some((call) => call.command === "/usr/bin/plutil"), true);
    assert.equal(calls.some((call) => call.args.length === 0), true);
    const hostCall = calls.find((call) => call.args.length === 0);
    assert.ok(hostCall);
    assert.equal(hostCall.input, `${JSON.stringify(createD3HostRequest("requestid12345678"))}\n`);
    assert.equal(D3_HOST_BUNDLE_PATH_ENV in hostCall.env, false);
    assert.equal("KEYCHAIN_PATH" in hostCall.env, false);
    assert.equal("AWOP_RUNTIME_ROOT" in hostCall.env, false);
  } finally {
    removeFixture(fixture);
  }
});

test("macOS product version is Host-owned and unsupported versions stop before Host launch", () => {
  const fixture = createBundleFixture();
  const calls: Array<Readonly<{ command: string; args: readonly string[]; env: NodeJS.ProcessEnv; input?: string }>> = [];
  try {
    const result = executeD3HostRequest(
      createD3HostRequest("requestid12345678"),
      {
        env: environment(fixture.bundle),
        platform: "darwin",
        arch: "arm64",
        processRunner: successfulPreflightRunner(calls, PASS_RESULT, undefined, { macosVersion: "25.6.0" }),
      },
    );
    assert.deepEqual(result, {
      schemaVersion: D3_HOST_REQUEST_SCHEMA_VERSION,
      status: "NOT_RUN",
      reasonCode: "D3_UNSUPPORTED_PLATFORM",
      matched: false,
      cleanup: "NOT_RUN",
    });
    assert.equal(calls.some((call) => call.command === fixture.host), false);
  } finally {
    removeFixture(fixture);
  }
});

for (const probe of INVALID_MACOS_VERSION_PROBES) {
  test(`sw_vers ${probe.label} stops before the Host executable`, () => {
    const fixture = createBundleFixture();
    const calls: Array<Readonly<{ command: string; args: readonly string[]; env: NodeJS.ProcessEnv; input?: string }>> = [];
    try {
      const result = executeD3HostRequest(
        createD3HostRequest("requestid12345678"),
        {
          env: environment(fixture.bundle),
          platform: "darwin",
          arch: "arm64",
          processRunner: successfulPreflightRunner(calls, PASS_RESULT, undefined, {
            macosVersionResult: probe.result,
          }),
        },
      );
      assert.deepEqual(result, {
        schemaVersion: D3_HOST_REQUEST_SCHEMA_VERSION,
        status: "NOT_RUN",
        reasonCode: "D3_UNSUPPORTED_PLATFORM",
        matched: false,
        cleanup: "NOT_RUN",
      });
      assert.equal(calls.some((call) => call.command === fixture.host), false);
      assert.equal(calls.some((call) => call.args.length === 0), false);
    } finally {
      removeFixture(fixture);
    }
  });
}

test("decoded profile identity must match Info.plist and every signed Host, Child, and Bridge identity", () => {
  const fixture = createBundleFixture();
  const request = createD3HostRequest("requestid12345678");
  try {
    const profileMismatch = executeD3HostRequest(request, {
      env: environment(fixture.bundle),
      platform: "darwin",
      arch: "arm64",
      processRunner: successfulPreflightRunner([], PASS_RESULT, undefined, {
        profile: VALID_PROFILE.replace(
          VALID_APPLICATION_IDENTIFIER,
          `${VALID_APPLICATION_IDENTIFIER_PREFIX}.com.awop.other`,
        ),
      }),
    });
    assert.equal(profileMismatch.status, "NOT_RUN");
    assert.equal(profileMismatch.reasonCode, "D3_PROVISIONING_PROFILE_INVALID");

    const infoMismatchFixture = createBundleFixture({
      infoPlist: VALID_INFO_PLIST.replace(
        `<key>CFBundleIdentifier</key><string>${VALID_BUNDLE_IDENTIFIER}</string>`,
        "<key>CFBundleIdentifier</key><string>com.awop.other</string>",
      ),
    });
    try {
      const infoMismatch = executeD3HostRequest(request, {
        env: environment(infoMismatchFixture.bundle),
        platform: "darwin",
        arch: "arm64",
        processRunner: successfulPreflightRunner([]),
      });
      assert.equal(infoMismatch.status, "NOT_RUN");
      assert.equal(infoMismatch.reasonCode, "D3_PROVISIONING_PROFILE_INVALID");
    } finally {
      removeFixture(infoMismatchFixture);
    }

    const hostMismatch = executeD3HostRequest(request, {
      env: environment(fixture.bundle),
      platform: "darwin",
      arch: "arm64",
      processRunner: successfulPreflightRunner([], PASS_RESULT, undefined, {
        hostEntitlements: VALID_ENTITLEMENTS.replace(
          VALID_APPLICATION_IDENTIFIER,
          `${VALID_APPLICATION_IDENTIFIER_PREFIX}.com.awop.host`,
        ),
      }),
    });
    assert.equal(hostMismatch.status, "NOT_RUN");
    assert.equal(hostMismatch.reasonCode, "D3_ENTITLEMENTS_INVALID");

    const childMismatch = executeD3HostRequest(request, {
      env: environment(fixture.bundle),
      platform: "darwin",
      arch: "arm64",
      processRunner: successfulPreflightRunner([], PASS_RESULT, undefined, {
        childEntitlements: VALID_ENTITLEMENTS.replace(
          VALID_APPLICATION_IDENTIFIER,
          `${VALID_APPLICATION_IDENTIFIER_PREFIX}.com.awop.child`,
        ),
      }),
    });
    assert.equal(childMismatch.status, "NOT_RUN");
    assert.equal(childMismatch.reasonCode, "D3_ENTITLEMENTS_INVALID");

    const bridgeMismatch = executeD3HostRequest(request, {
      env: environment(fixture.bundle),
      platform: "darwin",
      arch: "arm64",
      processRunner: successfulPreflightRunner([], PASS_RESULT, undefined, {
        bridgeEntitlements: VALID_ENTITLEMENTS.replace(
          VALID_APPLICATION_IDENTIFIER,
          `${VALID_APPLICATION_IDENTIFIER_PREFIX}.com.awop.bridge`,
        ),
      }),
    });
    assert.equal(bridgeMismatch.status, "NOT_RUN");
    assert.equal(bridgeMismatch.reasonCode, "D3_ENTITLEMENTS_INVALID");
  } finally {
    removeFixture(fixture);
  }
});

test("Provisioning Profile TeamIdentifier must match its entitlement team identity", () => {
  const fixture = createBundleFixture();
  const calls: Array<Readonly<{ command: string; args: readonly string[]; env: NodeJS.ProcessEnv; input?: string }>> = [];
  try {
    const result = executeD3HostRequest(
      createD3HostRequest("requestid12345678"),
      {
        env: environment(fixture.bundle),
        platform: "darwin",
        arch: "arm64",
        processRunner: successfulPreflightRunner(calls, PASS_RESULT, undefined, {
          profile: VALID_PROFILE.replace(
            `<key>TeamIdentifier</key><array><string>${VALID_TEAM_IDENTIFIER}</string></array>`,
            "<key>TeamIdentifier</key><array><string>OTHER12345</string></array>",
          ),
        }),
      },
    );
    assert.deepEqual(result, {
      schemaVersion: D3_HOST_REQUEST_SCHEMA_VERSION,
      status: "NOT_RUN",
      reasonCode: "D3_PROVISIONING_PROFILE_INVALID",
      matched: false,
      cleanup: "NOT_RUN",
    });
    assert.equal(calls.some((call) => call.command === fixture.host), false);
    assert.equal(calls.some((call) => call.args.length === 0), false);
  } finally {
    removeFixture(fixture);
  }
});

test("Provisioning Profile ApplicationIdentifierPrefix must match its entitlement application identity", () => {
  const fixture = createBundleFixture();
  const calls: Array<Readonly<{ command: string; args: readonly string[]; env: NodeJS.ProcessEnv; input?: string }>> = [];
  try {
    const result = executeD3HostRequest(
      createD3HostRequest("requestid12345678"),
      {
        env: environment(fixture.bundle),
        platform: "darwin",
        arch: "arm64",
        processRunner: successfulPreflightRunner(calls, PASS_RESULT, undefined, {
          profile: VALID_PROFILE.replace(
            `<key>ApplicationIdentifierPrefix</key><array><string>${VALID_APPLICATION_IDENTIFIER_PREFIX}</string></array>`,
            "<key>ApplicationIdentifierPrefix</key><array><string>OTHER12345</string></array>",
          ),
        }),
      },
    );
    assert.deepEqual(result, {
      schemaVersion: D3_HOST_REQUEST_SCHEMA_VERSION,
      status: "NOT_RUN",
      reasonCode: "D3_PROVISIONING_PROFILE_INVALID",
      matched: false,
      cleanup: "NOT_RUN",
    });
    assert.equal(calls.some((call) => call.command === fixture.host), false);
    assert.equal(calls.some((call) => call.args.length === 0), false);
  } finally {
    removeFixture(fixture);
  }
});

test("Provisioning Profile rejects the legacy unqualified application identity key", () => {
  const fixture = createBundleFixture();
  const calls: Array<Readonly<{ command: string; args: readonly string[]; env: NodeJS.ProcessEnv; input?: string }>> = [];
  try {
    const result = executeD3HostRequest(
      createD3HostRequest("requestid12345678"),
      {
        env: environment(fixture.bundle),
        platform: "darwin",
        arch: "arm64",
        processRunner: successfulPreflightRunner(calls, PASS_RESULT, undefined, {
          profile: VALID_PROFILE.replace(
            "<key>com.apple.application-identifier</key>",
            "<key>application-identifier</key>",
          ),
        }),
      },
    );
    assert.deepEqual(result, {
      schemaVersion: D3_HOST_REQUEST_SCHEMA_VERSION,
      status: "NOT_RUN",
      reasonCode: "D3_PROVISIONING_PROFILE_INVALID",
      matched: false,
      cleanup: "NOT_RUN",
    });
    assert.equal(calls.some((call) => call.command === fixture.host), false);
    assert.equal(calls.some((call) => call.args.length === 0), false);
  } finally {
    removeFixture(fixture);
  }
});

test("signed Host team identity must match the Provisioning Profile team identity", () => {
  const fixture = createBundleFixture();
  const calls: Array<Readonly<{ command: string; args: readonly string[]; env: NodeJS.ProcessEnv; input?: string }>> = [];
  try {
    const result = executeD3HostRequest(
      createD3HostRequest("requestid12345678"),
      {
        env: environment(fixture.bundle),
        platform: "darwin",
        arch: "arm64",
        processRunner: successfulPreflightRunner(calls, PASS_RESULT, undefined, {
          hostEntitlements: VALID_ENTITLEMENTS.replace(
            `<key>com.apple.developer.team-identifier</key><string>${VALID_TEAM_IDENTIFIER}</string>`,
            "<key>com.apple.developer.team-identifier</key><string>HOST123456</string>",
          ),
        }),
      },
    );
    assert.deepEqual(result, {
      schemaVersion: D3_HOST_REQUEST_SCHEMA_VERSION,
      status: "NOT_RUN",
      reasonCode: "D3_ENTITLEMENTS_INVALID",
      matched: false,
      cleanup: "NOT_RUN",
    });
    assert.equal(calls.some((call) => call.command === fixture.host), false);
    assert.equal(calls.some((call) => call.args.length === 0), false);
  } finally {
    removeFixture(fixture);
  }
});

for (const profileCase of INVALID_PROFILE_IDENTITY_SHAPES) {
  test(`Provisioning Profile rejects ${profileCase.label}`, () => {
    const fixture = createBundleFixture();
    const calls: Array<Readonly<{ command: string; args: readonly string[]; env: NodeJS.ProcessEnv; input?: string }>> = [];
    try {
      const result = executeD3HostRequest(
        createD3HostRequest("requestid12345678"),
        {
          env: environment(fixture.bundle),
          platform: "darwin",
          arch: "arm64",
          processRunner: successfulPreflightRunner(calls, PASS_RESULT, undefined, {
            profile: profileCase.profile,
          }),
        },
      );
      assert.deepEqual(result, {
        schemaVersion: D3_HOST_REQUEST_SCHEMA_VERSION,
        status: "NOT_RUN",
        reasonCode: "D3_PROVISIONING_PROFILE_INVALID",
        matched: false,
        cleanup: "NOT_RUN",
      });
      assert.equal(calls.some((call) => call.command === fixture.host), false);
      assert.equal(calls.some((call) => call.args.length === 0), false);
    } finally {
      removeFixture(fixture);
    }
  });
}

test("the legacy bridge product name is rejected even when the rest of the Bundle is present", () => {
  const fixture = createBundleFixture({ bridgeName: "keychain-bridge" });
  try {
    const result = executeD3HostRequest(
      createD3HostRequest("requestid12345678"),
      {
        env: environment(fixture.bundle),
        platform: "darwin",
        arch: "arm64",
        processRunner: successfulPreflightRunner([]),
      },
    );
    assert.equal(result.status, "NOT_RUN");
    assert.equal(result.reasonCode, "D3_HOST_LAYOUT_INVALID");
  } finally {
    removeFixture(fixture);
  }
});
