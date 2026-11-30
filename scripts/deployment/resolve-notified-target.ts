import { readFileSync } from "node:fs";

const [releasePath] = process.argv.slice(2);
if (!releasePath) throw new Error("A release configuration file is required.");
const release = JSON.parse(readFileSync(releasePath, "utf8")) as {
  web: { repository: string };
  controlPlane: { repository: string };
};
const { SOURCE_REPOSITORY, SOURCE_SHA, DEPLOY_TARGET } = process.env;
if (!SOURCE_REPOSITORY || !/^[0-9a-f]{40}$/u.test(SOURCE_SHA ?? "")) {
  throw new Error("A source repository and full merge commit SHA are required.");
}
const targets = new Map([
  [release.web.repository, "web"],
  [release.controlPlane.repository, "control-plane"],
]);
const target = targets.get(SOURCE_REPOSITORY);
if (!target) throw new Error("Unsupported source repository.");
if (DEPLOY_TARGET && DEPLOY_TARGET !== target) {
  throw new Error("The notification target does not match its source repository.");
}
console.log(`targets=${JSON.stringify([target])}`);
