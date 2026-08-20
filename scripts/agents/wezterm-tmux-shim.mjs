#!/usr/bin/env node
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const metadataPath = join(root, ".agents/runtime/session.json");

function loadMetadata() {
  if (!existsSync(metadataPath)) return null;
  try {
    return JSON.parse(readFileSync(metadataPath, "utf8"));
  } catch {
    return null;
  }
}

function execWezTerm(command, args) {
  const result = spawnSync(command, args, { cwd: root, encoding: "utf8", stdio: "pipe" });
  if (result.error) return { status: 1, stdout: "", stderr: result.error.message };
  return result;
}

function livePaneIds(command) {
  const result = execWezTerm(command, ["cli", "list", "--format", "json"]);
  if (result.status !== 0) return new Set();
  try {
    return new Set(JSON.parse(result.stdout || "[]").map((row) => String(row.pane_id)));
  } catch {
    return new Set();
  }
}

function hasSession(metadata, requestedName) {
  if (!metadata || metadata.transport !== "wezterm") return false;
  if (requestedName && metadata.session_name !== requestedName) return false;
  const command = metadata.wezterm_command || "wezterm";
  const live = livePaneIds(command);
  return Boolean(metadata.panes?.coordinator && live.has(String(metadata.panes.coordinator)));
}

function sendKeys(metadata, args) {
  const command = metadata?.wezterm_command || "wezterm";
  const targetIndex = args.indexOf("-t");
  const paneId = targetIndex >= 0 ? args[targetIndex + 1] : null;
  if (!paneId) return 1;

  const literalIndex = args.indexOf("-l");
  let text;
  if (literalIndex >= 0) {
    text = args.slice(literalIndex + 1).join(" ");
  } else {
    const tokens = args.filter((arg, index) => index !== targetIndex && index !== targetIndex + 1);
    text = tokens.includes("Enter") ? "\n" : tokens.join(" ");
  }

  const result = execWezTerm(command, [
    "cli",
    "send-text",
    "--pane-id",
    String(paneId),
    "--no-paste",
    text,
  ]);
  return result.status ?? 1;
}

const metadata = loadMetadata();
const [subcommand, ...args] = process.argv.slice(2);
let status = 1;

if (subcommand === "has-session") {
  const targetIndex = args.indexOf("-t");
  const requestedName = targetIndex >= 0 ? args[targetIndex + 1] : null;
  status = hasSession(metadata, requestedName) ? 0 : 1;
} else if (subcommand === "send-keys") {
  status = sendKeys(metadata, args);
}

process.exitCode = status;
