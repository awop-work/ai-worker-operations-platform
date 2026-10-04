import { spawn, type ChildProcess, type SpawnOptions } from "node:child_process";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { HTTPS_ORIGIN, LocalHttpsError, readHttpsFiles, readWebOrigin, validateHttpsCertificate } from "./configure-local-https.js";
import { readRequiredLocalFile } from "./setup-local-environment.js";

export function localWebCommand(repositoryRoot: string): Readonly<{ cwd: string; args: string[] }> {
  const root = resolve(repositoryRoot);
  const origin = readWebOrigin(root);
  const files = readHttpsFiles(root);
  const args = ["dev", "--webpack", "--hostname", "127.0.0.1", "--port", "3000"];
  if (files !== undefined) {
    if (origin !== HTTPS_ORIGIN) throw new LocalHttpsError("HTTPS settings require matching HTTPS APP_BASE_URL; run make local-https.");
    validateHttpsCertificate(files);
    args.push("--experimental-https", "--experimental-https-cert", files.certificate,
      "--experimental-https-key", files.key);
  } else if (origin.startsWith("https:")) {
    throw new LocalHttpsError("HTTPS is not prepared; run make local-https with a valid certificate and private key.");
  }
  const cwd = resolve(root, "../awop-web");
  const nextCommand = resolve(cwd, "node_modules/next/dist/bin/next");
  readRequiredLocalFile(nextCommand, "Installed Next.js development command");
  return { cwd, args: [nextCommand, ...args] };
}

type Launch = (command: string, args: string[], options: SpawnOptions) => ChildProcess;
export function startLocalWeb(repositoryRoot: string, launch: Launch = spawn): Promise<Readonly<{
  code: number | null; signal: NodeJS.Signals | null;
}>> {
  const command = localWebCommand(repositoryRoot);
  // Do not let inherited origin/port overrides defeat the validated local configuration.
  const env = { ...process.env };
  delete env.APP_BASE_URL;
  delete env.PORT;
  const child = launch(process.execPath, command.args, { cwd: command.cwd, stdio: "inherit", env, shell: false });
  return new Promise((resolveResult, reject) => {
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
      reject(new LocalHttpsError("Could not start the installed Next.js development command."));
    });
    child.once("exit", (code, signal) => {
      cleanup();
      resolveResult({ code, signal });
    });
  });
}

const commandPath = process.argv[1];
if (commandPath !== undefined && import.meta.url === pathToFileURL(resolve(commandPath)).href) {
  try {
    const result = await startLocalWeb(process.cwd());
    if (result.signal !== null) process.kill(process.pid, result.signal);
    else process.exitCode = result.code ?? 1;
  } catch (error: unknown) {
    // Errors from OS/process APIs can include local paths; keep CLI output configuration-only.
    console.error(error instanceof LocalHttpsError ? error.message : "Web startup failed. Validate local configuration and installed Next.js with make local-config.");
    process.exitCode = 1;
  }
}
