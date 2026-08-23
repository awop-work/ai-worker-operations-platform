import assert from "node:assert/strict";
import { test } from "node:test";

import {
  classifyHostname,
  createEgressPolicy,
  inspectDestination,
  requestThroughPolicy,
  runEgressSpike,
} from "../../scripts/spikes/awop-05-01-egress-control/index.js";

test("repository policy defaults to deny across IPv4, IPv6, DNS, localhost, LAN, and link-local hosts", () => {
  const repositoryPolicy = createEgressPolicy({ channel: "repository" });
  const cases = [
    ["http://127.0.0.1:8080", "LOOPBACK_IPV4"],
    ["http://[::1]:8080", "LOOPBACK_IPV6"],
    ["http://localhost:8080", "LOCALHOST"],
    ["http://10.0.0.8", "LAN_IPV4"],
    ["http://[fd00::8]", "LAN_IPV6"],
    ["http://169.254.169.254", "LINK_LOCAL_IPV4"],
    ["http://[fe80::8]", "LINK_LOCAL_IPV6"],
    ["https://repo.example.invalid", "DNS"],
    ["https://203.0.113.8", "IPV4"],
    ["https://[2001:db8::8]", "IPV6"],
  ];

  for (const [destination, hostClass] of cases) {
    const decision = inspectDestination(destination, repositoryPolicy);
    assert.equal(decision.decision, "DENY");
    assert.equal(decision.hostClass, hostClass);
    assert.equal(decision.reason, "repository-default-deny");
  }
});

test("provider and repository allowlists are separate policies", () => {
  const providerPolicy = createEgressPolicy({
    channel: "provider",
    allowedOrigins: ["https://provider.invalid"],
  });
  const repositoryPolicy = createEgressPolicy({ channel: "repository" });

  assert.equal(inspectDestination("https://provider.invalid/task", providerPolicy).decision, "ALLOW");
  assert.equal(inspectDestination("https://provider.invalid/task", repositoryPolicy).decision, "DENY");
  assert.equal(inspectDestination("https://not-allowed.invalid/task", providerPolicy).decision, "DENY");
  assert.equal(inspectDestination("https://provider.invalid.evil/task", providerPolicy).decision, "DENY");
});

test("private, loopback, and link-local destinations require explicit origins", () => {
  const policy = createEgressPolicy({
    channel: "repository",
    allowedOrigins: [
      "http://127.0.0.1:8080",
      "http://[::1]:8080",
      "http://localhost:8080",
      "http://10.0.0.8",
      "http://[fd00::8]",
      "http://169.254.169.254",
      "http://[fe80::8]",
    ],
  });
  const allowed = [
    "http://127.0.0.1:8080/health",
    "http://[::1]:8080/health",
    "http://localhost:8080/health",
    "http://10.0.0.8/health",
    "http://[fd00::8]/health",
    "http://169.254.169.254/health",
    "http://[fe80::8]/health",
  ];

  for (const destination of allowed) {
    assert.equal(inspectDestination(destination, policy).decision, "ALLOW");
  }
  assert.equal(inspectDestination("http://127.0.0.1:8081/health", policy).decision, "DENY");
});

test("policy validation rejects missing channel, non-HTTP origins, and non-deny defaults", () => {
  assert.throws(() => createEgressPolicy(), {
    name: "TypeError",
    message: "egress-channel-required",
  });
  assert.throws(() => createEgressPolicy({ channel: "repository", allowedOrigins: ["file:///tmp"] }), {
    name: "TypeError",
    message: "http-origin-required",
  });
  assert.throws(() => inspectDestination("https://example.invalid", {
    channel: "repository",
    defaultDecision: "ALLOW",
    allowedOrigins: [],
  }), {
    name: "TypeError",
    message: "default-deny-required",
  });
});

test("pre-connect denial does not invoke a requester and explicit allow invokes it once", async () => {
  const policy = createEgressPolicy({
    channel: "repository",
    allowedOrigins: ["http://127.0.0.1:8080"],
  });
  let requestCount = 0;
  const denied = await requestThroughPolicy("http://localhost:8080/health", policy, async () => {
    requestCount += 1;
    return "unexpected";
  });
  assert.equal(denied.decision, "DENY");
  assert.equal(denied.requestAttempted, false);

  const allowed = await requestThroughPolicy("http://127.0.0.1:8080/health", policy, async () => {
    requestCount += 1;
    return "synthetic-response";
  });
  assert.equal(allowed.decision, "ALLOW");
  assert.equal(allowed.requestAttempted, true);
  assert.equal(allowed.response, "synthetic-response");
  assert.equal(requestCount, 1);
});

test("proxy environment values do not change pre-connect deny decisions", () => {
  const previous = {
    HTTP_PROXY: process.env.HTTP_PROXY,
    HTTPS_PROXY: process.env.HTTPS_PROXY,
    ALL_PROXY: process.env.ALL_PROXY,
  };
  const policy = createEgressPolicy({ channel: "repository" });
  try {
    process.env.HTTP_PROXY = "http://proxy.invalid";
    process.env.HTTPS_PROXY = "http://proxy.invalid";
    process.env.ALL_PROXY = "http://proxy.invalid";
    const decision = inspectDestination("https://outside.example.invalid", policy);
    assert.equal(decision.decision, "DENY");
    assert.equal(decision.hostClass, "DNS");
  } finally {
    for (const [name, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  }
});

test("host classification does not perform DNS resolution", () => {
  assert.equal(classifyHostname("example.invalid"), "DNS");
  assert.equal(classifyHostname("localhost"), "LOCALHOST");
  assert.equal(classifyHostname("not-an-ip-address"), "DNS");
});

test(
  "non-macOS environments are reported as unsupported or release blocked",
  { skip: process.platform === "darwin" ? "macOS is the supported egress spike platform" : false },
  async () => {
    const result = await runEgressSpike();
    assert.deepEqual(result, {
      status: "RELEASE_BLOCKER",
      platform: process.platform,
      reason: "macos-required",
      checks: [],
    });
  },
);
