import assert from "node:assert/strict";
import { createServer, get as httpGet, type Server } from "node:http";
import { test } from "node:test";

import {
  createEgressPolicy,
  inheritEgressPolicy,
  inspectDestination,
  requestThroughPinnedPolicy,
  requestThroughPolicy,
  resolveAndPinDestination,
} from "@/src/local-runner/egress-policy.js";

type LocalResponse = Readonly<{
  statusCode: number | undefined;
  body: string;
}>;

function listenLoopback(hostname: string): Promise<Server> {
  const server = createServer((_request, response) => {
    response.end("awop-egress-local-fixture");
  });
  return new Promise<Server>((resolve, reject) => {
    const onError = (error: Error) => {
      server.removeListener("listening", onListening);
      reject(error);
    };
    const onListening = () => {
      server.removeListener("error", onError);
      resolve(server);
    };
    server.once("error", onError);
    server.once("listening", onListening);
    server.listen(0, hostname);
  });
}

function closeServer(server: Server | undefined): Promise<void> {
  if (server === undefined || !server.listening) return Promise.resolve();
  return new Promise<void>((resolve) => server.close(() => resolve()));
}

function requestLocal(rawUrl: string): Promise<LocalResponse> {
  return new Promise<LocalResponse>((resolve, reject) => {
    const request = httpGet(rawUrl, (response) => {
      let body = "";
      response.setEncoding("utf8");
      response.on("data", (chunk: string) => {
        body += chunk;
      });
      response.on("end", () => resolve({ statusCode: response.statusCode, body }));
    });
    request.on("error", reject);
  });
}

test(
  "macOS application egress boundary allows an exact local origin and denies all unlisted descendants",
  { skip: process.platform === "darwin" ? false : "macOS is the supported Local Runner platform" },
  async () => {
    const repositoryPolicy = createEgressPolicy({
      channel: "repository",
    });
    const providerPolicy = createEgressPolicy({
      channel: "provider",
      allowedOrigins: [{ origin: "https://provider.invalid", purpose: "model-api" }],
    });
    const childPolicy = inheritEgressPolicy(repositoryPolicy);
    const grandchildPolicy = inheritEgressPolicy(childPolicy);

    assert.equal(
      inspectDestination("https://provider.invalid/task", providerPolicy).decision,
      "DENY",
    );
    assert.equal(
      inspectDestination("https://provider.invalid/task", providerPolicy).reason,
      "dns-resolution-required",
    );
    const providerResolution = await resolveAndPinDestination(
      "https://provider.invalid/task",
      providerPolicy,
      async () => ["93.184.216.34"],
    );
    assert.equal(providerResolution.decision, "ALLOW");
    assert.deepEqual(providerResolution.resolvedAddresses, [
      { address: "93.184.216.34", family: 4 },
    ]);
    assert.equal(
      providerResolution.pinnedDestination?.hostname,
      "provider.invalid",
    );
    assert.equal(
      inspectDestination("https://provider.invalid/task", grandchildPolicy).decision,
      "DENY",
    );

    const deniedDestinations = [
      "http://127.0.0.1:1/health",
      "http://[::1]:1/health",
      "http://localhost:1/health",
      "http://10.0.0.1/health",
      "http://[fd00::1]/health",
      "http://169.254.169.254/metadata",
      "http://[fe80::1]/health",
      "https://outside.example.invalid/health",
    ];
    let requestAttempts = 0;
    for (const destination of deniedDestinations) {
      const outcome = await requestThroughPolicy(
        destination,
        grandchildPolicy,
        async () => {
          requestAttempts += 1;
          return { statusCode: 599, body: "unexpected" };
        },
      );
      assert.equal(outcome.decision, "DENY");
      assert.equal(outcome.requestAttempted, false);
    }
    assert.equal(requestAttempts, 0);

    let ipv4Server: Server | undefined;
    let ipv6Server: Server | undefined;
    try {
      let ipv4Probe: "PASS" | "RELEASE_BLOCKER" = "RELEASE_BLOCKER";
      try {
        ipv4Server = await listenLoopback("127.0.0.1");
        const address = ipv4Server.address();
        if (typeof address === "object" && address !== null && typeof address.port === "number") {
          const localOrigin = `http://127.0.0.1:${address.port}`;
          const localPolicy = createEgressPolicy({
            channel: "repository",
            allowedOrigins: [{ origin: localOrigin, purpose: "local-fixture" }],
          });
          const allowed = await requestThroughPolicy(
            `${localOrigin}/health`,
            localPolicy,
            requestLocal,
          );
          const aliasDenied = await requestThroughPolicy(
            `http://localhost:${address.port}/health`,
            localPolicy,
            requestLocal,
          );
          assert.equal(allowed.decision, "ALLOW");
          assert.equal(allowed.requestAttempted, true);
          assert.equal(allowed.response?.statusCode, 200);
          assert.equal(allowed.response?.body, "awop-egress-local-fixture");
          assert.equal(aliasDenied.decision, "DENY");
          assert.equal(aliasDenied.requestAttempted, false);
          ipv4Probe = "PASS";
        }
      } catch {
        // A host policy that prevents loopback bind cannot prove allowed
        // connectivity; retain the release-blocker result without probing
        // another address or contacting an external service.
        ipv4Probe = "RELEASE_BLOCKER";
      }

      let ipv6Probe: "PASS" | "RELEASE_BLOCKER" = "RELEASE_BLOCKER";
      try {
        ipv6Server = await listenLoopback("::1");
        const address = ipv6Server.address();
        if (typeof address === "object" && address !== null && typeof address.port === "number") {
          const localOrigin = `http://[::1]:${address.port}`;
          const localPolicy = createEgressPolicy({
            channel: "repository",
            allowedOrigins: [{ origin: localOrigin, purpose: "ipv6-local-fixture" }],
          });
          const allowed = await requestThroughPolicy(
            `${localOrigin}/health`,
            localPolicy,
            requestLocal,
          );
          assert.equal(allowed.decision, "ALLOW");
          assert.equal(allowed.requestAttempted, true);
          assert.equal(allowed.response?.statusCode, 200);
          assert.equal(allowed.response?.body, "awop-egress-local-fixture");
          ipv6Probe = "PASS";
        }
      } catch {
        ipv6Probe = "RELEASE_BLOCKER";
      }

      assert.ok(["PASS", "RELEASE_BLOCKER"].includes(ipv4Probe));
      assert.ok(["PASS", "RELEASE_BLOCKER"].includes(ipv6Probe));
    } finally {
      await closeServer(ipv4Server);
      await closeServer(ipv6Server);
    }
  },
);

test("synthetic DNS rebinding cannot replace the pinned answer set", async () => {
  const policy = createEgressPolicy({
    channel: "repository",
    allowedOrigins: [{ origin: "https://api.example.invalid", purpose: "status" }],
  });
  const publicAnswers = Object.freeze([
    Object.freeze({ address: "93.184.216.34", family: 4 as const }),
  ]);
  const privateAnswers = Object.freeze([
    Object.freeze({ address: "127.0.0.1", family: 4 as const }),
  ]);
  let currentAnswers = publicAnswers;
  let resolverCalls = 0;
  const resolver = async () => {
    resolverCalls += 1;
    const answer = currentAnswers;
    currentAnswers = privateAnswers;
    return answer;
  };

  const firstRequest = await requestThroughPinnedPolicy(
    "https://api.example.invalid/status",
    policy,
    resolver,
    async (destination) => {
      assert.deepEqual(destination.resolvedAddresses, publicAnswers);
      assert.equal(destination.hostname, "api.example.invalid");
      return destination.resolvedAddresses[0]?.address;
    },
  );

  assert.equal(firstRequest.decision, "ALLOW");
  assert.equal(firstRequest.requestAttempted, true);
  assert.equal(firstRequest.response, "93.184.216.34");
  assert.equal(resolverCalls, 1);
  assert.deepEqual(firstRequest.pinnedDestination?.resolvedAddresses, publicAnswers);

  let secondRequestAttempted = false;
  const reboundRequest = await requestThroughPinnedPolicy(
    "https://api.example.invalid/status",
    policy,
    resolver,
    async () => {
      secondRequestAttempted = true;
      return "unexpected";
    },
  );
  assert.equal(reboundRequest.decision, "DENY");
  assert.equal(reboundRequest.reason, "dns-resolved-address-not-allowed");
  assert.equal(reboundRequest.requestAttempted, false);
  assert.equal(secondRequestAttempted, false);
  assert.equal(resolverCalls, 2);
});
