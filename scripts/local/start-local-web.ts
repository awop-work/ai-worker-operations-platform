import { spawn, type ChildProcess, type SpawnOptions } from "node:child_process";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { checkHttpsCertificate, checkHttpsFiles, checkWebOrigin, HTTPS_ORIGIN } from "./configure-local-https.js";
import { readRequiredLocalFile } from "./setup-local-environment.js";

type WebCommand = Readonly<{ cwd: string; args: string[] }>;

export function localWebCommandResult(repositoryRoot: string): { value: WebCommand } | { message: string } {
  const root = resolve(repositoryRoot);
  const originResult = checkWebOrigin(root);
  if ("message" in originResult) return originResult;
  const origin = originResult.value;
  const filesResult = checkHttpsFiles(root);
  if ("message" in filesResult) return filesResult;
  const files = filesResult.value;
  const args = ["dev", "--webpack", "--hostname", "127.0.0.1", "--port", "3000"];
  if (files !== undefined) {
    if (origin !== HTTPS_ORIGIN) return { message: "HTTPS settings require matching HTTPS APP_BASE_URL; run make local-https." };
    const certificateError = checkHttpsCertificate(files);
    if (certificateError !== undefined) return { message: certificateError };
    args.push("--experimental-https", "--experimental-https-cert", files.certificate,
      "--experimental-https-key", files.key);
  } else if (origin.startsWith("https:")) {
    return { message: "HTTPS is not prepared; run make local-https with a valid certificate and private key." };
  }
  const cwd = resolve(root, "../awop-web");
  const nextCommand = resolve(cwd, "node_modules/next/dist/bin/next");
  readRequiredLocalFile(nextCommand, "Installed Next.js development command");
  return { value: { cwd, args: [nextCommand, ...args] } };
}

export function localWebCommand(repositoryRoot: string): WebCommand {
  const result = localWebCommandResult(repositoryRoot);
  if ("message" in result) throw new Error(result.message);
  return result.value;
}

type Launch = (command: string, args: string[], options: SpawnOptions) => ChildProcess;
type WebExit = Readonly<{ code: number | null; signal: NodeJS.Signals | null }>;

export function startLocalWebResult(repositoryRoot: string, launch: Launch = spawn): Promise<{ value: WebExit } | { message: string }> {
  const commandResult = localWebCommandResult(repositoryRoot);
  if ("message" in commandResult) return Promise.resolve(commandResult);
  const command = commandResult.value;
  // Do not let inherited origin/port overrides defeat the validated local configuration.
  const env = { ...process.env };
  delete env.APP_BASE_URL;
  delete env.PORT;
  const child = launch(process.execPath, command.args, { cwd: command.cwd, stdio: "inherit", env, shell: false });
  return new Promise((resolveResult) => {
    const interrupt = () => { child.kill("SIGINT"); };
    const terminate = () => { child.kill("SIGTERM"); };
    const cleanup = () => {
      process.off("SIGINT", interrupt);
      process.off("SIGTERM", terminate);
    };
    process.on("SIGINT", interrupt);
    process.on("SIGTERM", terminate);
    child.once("error", () => {
      cleanup();
      resolveResult({ message: "Could not start the installed Next.js development command." });
    });
    child.once("exit", (code, signal) => {
      cleanup();
      resolveResult({ value: { code, signal } });
    });
  });
}

export function startLocalWeb(repositoryRoot: string, launch: Launch = spawn): Promise<WebExit> {
  return startLocalWebResult(repositoryRoot, launch).then((result) => {
    if ("message" in result) throw new Error(result.message);
    return result.value;
  });
}

const commandPath = process.argv[1];
if (commandPath !== undefined && import.meta.url === pathToFileURL(resolve(commandPath)).href) {
  try {
    const result = await startLocalWebResult(process.cwd());
    if ("message" in result) { console.error(result.message); process.exitCode = 1; }
    else if (result.value.signal !== null) process.kill(process.pid, result.value.signal);
    else process.exitCode = result.value.code ?? 1;
  } catch {
    // Errors from OS/process APIs can include local paths; keep CLI output configuration-only.
    console.error("Web startup failed. Validate local configuration and installed Next.js with make local-config.");
    process.exitCode = 1;
  }
}
