import assert from "node:assert/strict";
import test from "node:test";

import { selectTerminalTransport } from "../../scripts/agents/launcher.mjs";

test("WezTerm is preferred when the current terminal is WezTerm", () => {
  assert.deepEqual(
    selectTerminalTransport({
      configured: "auto",
      wezTermDetected: true,
      wezTermCommand: "wezterm",
      tmuxAvailable: true,
    }),
    { transport: "wezterm", wezTermCommand: "wezterm" },
  );
});

test("WezTerm does not require tmux", () => {
  assert.deepEqual(
    selectTerminalTransport({
      configured: "auto",
      wezTermDetected: true,
      wezTermCommand: "/Applications/WezTerm.app/Contents/MacOS/wezterm",
      tmuxAvailable: false,
    }),
    {
      transport: "wezterm",
      wezTermCommand: "/Applications/WezTerm.app/Contents/MacOS/wezterm",
    },
  );
});

test("tmux remains the fallback outside WezTerm", () => {
  assert.deepEqual(
    selectTerminalTransport({
      configured: "auto",
      wezTermDetected: false,
      wezTermCommand: null,
      tmuxAvailable: true,
    }),
    { transport: "tmux", wezTermCommand: null },
  );
});

test("forcing WezTerm gives a specific error when its CLI cannot be found", () => {
  assert.throws(
    () =>
      selectTerminalTransport({
        configured: "wezterm",
        wezTermDetected: true,
        wezTermCommand: null,
        tmuxAvailable: false,
      }),
    /WezTerm CLI was not found/,
  );
});
