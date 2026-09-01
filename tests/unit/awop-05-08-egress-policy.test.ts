import assert from "node:assert/strict";
import { test } from "node:test";

import {
  EGRESS_POLICY_CHANNEL_INVALID_CODE,
  EGRESS_POLICY_DEFAULT_DENY_REQUIRED_CODE,
  EGRESS_POLICY_ORIGIN_INVALID_CODE,
  EGRESS_POLICY_POLICY_INVALID_CODE,
  EgressPolicyError,
  assertEgressPolicy,
  classifyHostname,
  createEgressPolicy,
  inheritEgressPolicy,
  inspectDestination,
  requestThroughPinnedPolicy,
  requestThroughPolicy,
  resolveAndPinDestination,
} from "@/src/local-runner/egress-policy.js";

function expectPolicyCode(code: string): (error: unknown) => boolean {
  return (error: unknown): boolean => {
    assert.ok(error instanceof EgressPolicyError);
    assert.equal(error.code, code);
    return true;
  };
}

test("creates immutable Repository and Provider policies with purpose-carrying rules", () => {
  const repositoryPolicy = createEgressPolicy({
    channel: "repository",
    allowedOrigins: [
      { origin: "https://repo.invalid", purpose: "source-metadata" },
      "https://packages.invalid:443",
      "https://repo.invalid",
    ],
  });
  const providerPolicy = createEgressPolicy({
    channel: "provider",
    allowedOrigins: [{ origin: "https://provider.invalid", purpose: "model-api" }],
  });

  assert.equal(repositoryPolicy.channel, "repository");
  assert.equal(providerPolicy.channel, "provider");
  assert.equal(repositoryPolicy.defaultDecision, "DENY");
  assert.equal(repositoryPolicy.descendantBoundary, "INHERIT_SAME_POLICY");
  assert.deepEqual(repositoryPolicy.allowedOrigins, [
    "https://repo.invalid",
    "https://packages.invalid",
  ]);
  assert.deepEqual(repositoryPolicy.allowlist, [
    { origin: "https://repo.invalid", purpose: "source-metadata" },
    { origin: "https://packages.invalid", purpose: "explicit-origin" },
  ]);
  assert.equal(Object.isFrozen(repositoryPolicy), true);
  assert.equal(Object.isFrozen(repositoryPolicy.allowedOrigins), true);
  assert.equal(Object.isFrozen(repositoryPolicy.allowlist), true);
  assert.notEqual(repositoryPolicy, providerPolicy);
  assert.equal(
    inspectDestination("https://provider.invalid/task", providerPolicy).decision,
    "DENY",
  );
  assert.equal(
    inspectDestination("https://provider.invalid/task", providerPolicy).reason,
    "dns-resolution-required",
  );
  assert.equal(
    inspectDestination("https://provider.invalid/task", repositoryPolicy).decision,
    "DENY",
  );
});

test("Repository policy defaults to deny across IPv4, IPv6, DNS, localhost, LAN, and link-local hosts", () => {
  const policy = createEgressPolicy({ channel: "repository" });
  const cases = [
    ["http://127.0.0.1:8080", "LOOPBACK_IPV4"],
    ["http://[::1]:8080", "LOOPBACK_IPV6"],
    ["http://localhost:8080", "LOCALHOST"],
    ["http://10.0.0.8", "LAN_IPV4"],
    ["http://172.16.0.8", "LAN_IPV4"],
    ["http://192.168.1.8", "LAN_IPV4"],
    ["http://[fd00::8]", "LAN_IPV6"],
    ["http://169.254.169.254", "LINK_LOCAL_IPV4"],
    ["http://[fe80::8]", "LINK_LOCAL_IPV6"],
    ["https://repo.example.invalid", "DNS"],
    ["https://203.0.113.8", "IPV4"],
    ["https://[2001:db8::8]", "IPV6"],
  ] as const;

  for (const [destination, hostClass] of cases) {
    const decision = inspectDestination(destination, policy);
    assert.equal(decision.decision, "DENY");
    assert.equal(decision.hostClass, hostClass);
    assert.equal(decision.reason, "repository-default-deny");
  }
});

test("private destinations require exact explicit origins, including IPv4-mapped IPv6", () => {
  const policy = createEgressPolicy({
    channel: "repository",
    allowedOrigins: [
      { origin: "http://127.0.0.1:8080", purpose: "local-test-service" },
      { origin: "http://[::1]:8080", purpose: "ipv6-test-service" },
      { origin: "http://10.0.0.8", purpose: "approved-lan-service" },
      { origin: "http://[fd00::8]", purpose: "approved-ipv6-lan-service" },
      { origin: "http://169.254.169.254", purpose: "approved-link-local-service" },
      { origin: "http://[fe80::8]", purpose: "approved-ipv6-link-local-service" },
    ],
  });

  const allowed = [
    "http://127.0.0.1:8080/health",
    "http://[::1]:8080/health",
    "http://10.0.0.8/health",
    "http://[fd00::8]/health",
    "http://169.254.169.254/health",
    "http://[fe80::8]/health",
  ];
  for (const destination of allowed) {
    assert.equal(inspectDestination(destination, policy).decision, "ALLOW");
  }

  assert.equal(
    inspectDestination("http://127.0.0.1:8081/health", policy).decision,
    "DENY",
  );
  assert.equal(classifyHostname("::ffff:127.0.0.1"), "LOOPBACK_IPV4");
  assert.equal(classifyHostname("::ffff:169.254.1.1"), "LINK_LOCAL_IPV4");
});

test("origin matching is exact and does not treat a subdomain, path, or port as an allowlist match", async () => {
  const policy = createEgressPolicy({
    channel: "repository",
    allowedOrigins: ["https://repo.invalid"],
  });

  assert.equal(
    inspectDestination("https://repo.invalid/task", policy).decision,
    "DENY",
  );
  const resolved = await resolveAndPinDestination(
    "https://repo.invalid/task",
    policy,
    async () => ["93.184.216.34"],
  );
  assert.equal(resolved.decision, "ALLOW");
  assert.deepEqual(resolved.resolvedAddresses, [
    { address: "93.184.216.34", family: 4 },
  ]);
  assert.equal(
    resolved.pinnedDestination?.resolvedAddresses[0]?.address,
    "93.184.216.34",
  );
  assert.equal(
    inspectDestination("https://repo.invalid.evil/task", policy).decision,
    "DENY",
  );
  assert.equal(
    inspectDestination("https://sub.repo.invalid/task", policy).decision,
    "DENY",
  );
  assert.equal(
    inspectDestination("http://repo.invalid/task", policy).decision,
    "DENY",
  );
  assert.equal(
    inspectDestination("https://repo.invalid:444/task", policy).decision,
    "DENY",
  );
});

test("invalid policy configuration and forged default-allow policy fail closed", () => {
  assert.throws(
    () => createEgressPolicy(),
    expectPolicyCode(EGRESS_POLICY_CHANNEL_INVALID_CODE),
  );
  assert.throws(
    () => createEgressPolicy({ channel: "repository", allowedOrigins: ["file:///tmp"] }),
    expectPolicyCode(EGRESS_POLICY_ORIGIN_INVALID_CODE),
  );
  assert.throws(
    () => createEgressPolicy({
      channel: "repository",
      allowedOrigins: [{ origin: "https://repo.invalid" }],
    }),
    expectPolicyCode(EGRESS_POLICY_ORIGIN_INVALID_CODE),
  );
  assert.throws(
    () => inspectDestination("https://repo.invalid", {
      channel: "repository",
      defaultDecision: "ALLOW",
      allowedOrigins: [],
    }),
    expectPolicyCode(EGRESS_POLICY_DEFAULT_DENY_REQUIRED_CODE),
  );
  assert.throws(
    () => assertEgressPolicy(Object.freeze({
      channel: "repository",
      defaultDecision: "DENY",
      allowedOrigins: Object.freeze([]),
      allowlist: Object.freeze([]),
      descendantBoundary: "INHERIT_SAME_POLICY",
      inheritForDescendant: () => undefined,
      assertValid: () => undefined,
    })),
    expectPolicyCode(EGRESS_POLICY_POLICY_INVALID_CODE),
  );
});

test("deny decisions never invoke the requester and allowed decisions invoke it once", async () => {
  const policy = createEgressPolicy({
    channel: "repository",
    allowedOrigins: ["http://127.0.0.1:8080"],
  });
  let requestCount = 0;

  const denied = await requestThroughPolicy(
    "http://localhost:8080/health",
    policy,
    async () => {
      requestCount += 1;
      return "unexpected";
    },
  );
  assert.equal(denied.decision, "DENY");
  assert.equal(denied.requestAttempted, false);

  const allowed = await requestThroughPolicy(
    "http://127.0.0.1:8080/health",
    policy,
    async (url) => {
      requestCount += 1;
      return url;
    },
  );
  assert.equal(allowed.decision, "ALLOW");
  assert.equal(allowed.requestAttempted, true);
  assert.equal(allowed.response, "http://127.0.0.1:8080/health");
  assert.equal(requestCount, 1);
});

test("DNS allow requires every A and AAAA answer to be public and pins the answer set", async () => {
  const policy = createEgressPolicy({
    channel: "repository",
    allowedOrigins: [{ origin: "https://api.example.invalid", purpose: "metadata" }],
  });
  const resolverHosts: string[] = [];
  const resolution = await resolveAndPinDestination(
    "https://api.example.invalid/v1/status?format=json",
    policy,
    async (hostname: string) => {
      resolverHosts.push(hostname);
      return [
        { address: "93.184.216.34", family: 4 },
        { address: "2001:4860:4860::8888", family: 6 },
      ];
    },
  );

  assert.equal(resolution.decision, "ALLOW");
  assert.equal(resolution.reason, "explicit-allowlist");
  assert.deepEqual(resolution.resolvedAddresses, [
    { address: "93.184.216.34", family: 4 },
    { address: "2001:4860:4860::8888", family: 6 },
  ]);
  assert.deepEqual(resolverHosts, ["api.example.invalid"]);
  assert.equal(Object.isFrozen(resolution.resolvedAddresses), true);
  assert.equal(Object.isFrozen(resolution.pinnedDestination), true);
  assert.deepEqual(resolution.pinnedDestination?.resolvedAddresses, resolution.resolvedAddresses);
  assert.equal(resolution.pinnedDestination?.path, "/v1/status?format=json");
});

test("DNS resolution failure, empty answers, invalid answers, and private answers fail closed", async () => {
  const policy = createEgressPolicy({
    channel: "repository",
    allowedOrigins: ["https://api.example.invalid"],
  });
  const cases = [
    { reason: "dns-resolution-required", resolver: undefined },
    {
      reason: "dns-resolution-failed",
      resolver: async () => {
        throw new Error("synthetic resolver failure");
      },
    },
    { reason: "dns-resolution-empty", resolver: async () => [] },
    {
      reason: "dns-resolved-address-invalid",
      resolver: async () => [{ address: "not-an-ip", family: 4 }],
    },
    {
      reason: "dns-resolved-address-not-allowed",
      resolver: async () => [
        { address: "93.184.216.34", family: 4 },
        { address: "192.168.1.8", family: 4 },
      ],
    },
  ] as const;

  for (const { reason, resolver } of cases) {
    let requestCount = 0;
    const outcome = await requestThroughPinnedPolicy(
      "https://api.example.invalid/status",
      policy,
      resolver,
      async () => {
        requestCount += 1;
        return "unexpected";
      },
    );
    assert.equal(outcome.decision, "DENY");
    assert.equal(outcome.reason, reason);
    assert.equal(outcome.requestAttempted, false);
    assert.equal(requestCount, 0);
  }
});

test("DNS resolver objects must provide complete A and AAAA answers", async () => {
  const policy = createEgressPolicy({
    channel: "provider",
    allowedOrigins: ["https://provider.example.invalid"],
  });
  const calls: string[] = [];
  const outcome = await resolveAndPinDestination(
    "https://provider.example.invalid/task",
    policy,
    {
      resolve4: async (hostname: string) => {
        calls.push(`A:${hostname}`);
        return ["93.184.216.34"];
      },
      resolve6: async (hostname: string) => {
        calls.push(`AAAA:${hostname}`);
        return ["2001:4860:4860::8844"];
      },
    },
  );

  assert.equal(outcome.decision, "ALLOW");
  assert.deepEqual(outcome.resolvedAddresses, [
    { address: "93.184.216.34", family: 4 },
    { address: "2001:4860:4860::8844", family: 6 },
  ]);
  assert.deepEqual(calls.sort(), [
    "A:provider.example.invalid",
    "AAAA:provider.example.invalid",
  ]);
});

test("child and grandchild inheritance retain one immutable policy and cannot be forged", async () => {
  const parent = createEgressPolicy({
    channel: "repository",
    allowedOrigins: [{ origin: "https://repo.invalid", purpose: "source" }],
  });
  const child = inheritEgressPolicy(parent);
  const grandchild = inheritEgressPolicy(child);

  assert.strictEqual(child, parent);
  assert.strictEqual(grandchild, parent);
  assert.strictEqual(parent.inheritForDescendant(), parent);
  const resolved = await resolveAndPinDestination(
    "https://repo.invalid/task",
    grandchild,
    async () => ["93.184.216.34"],
  );
  assert.equal(resolved.decision, "ALLOW");
  assert.equal(
    inspectDestination("https://repo.invalid/task", grandchild).reason,
    "dns-resolution-required",
  );
  assert.equal(
    inspectDestination("https://not-allowed.invalid/task", grandchild).decision,
    "DENY",
  );
  assert.throws(
    () => inheritEgressPolicy(Object.freeze({ ...parent, allowedOrigins: Object.freeze([]) })),
    expectPolicyCode(EGRESS_POLICY_POLICY_INVALID_CODE),
  );
});
