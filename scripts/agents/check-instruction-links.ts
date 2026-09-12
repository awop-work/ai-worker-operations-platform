import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export function findBrokenInstructionLinks(files: readonly string[]): string[] {
  const failures: string[] = [];
  for (const file of files) {
    // Examples inside fenced code are not instructions to follow.
    const markdown = readFileSync(file, "utf8").replace(
      /^(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\1[^\n]*$/gmu,
      "",
    );
    for (const match of markdown.matchAll(/\[[^\]\n]*\]\(([^)\n]+)\)/gu)) {
      const href = match[1]!.trim().replace(/^<(.+)>$/u, "$1");
      if (!href || href.startsWith("#") || /^[a-z][a-z0-9+.-]*:/iu.test(href)) continue;
      const target = href.split("#")[0]!;
      if (!existsSync(resolve(dirname(file), target))) failures.push(`${file}: ${href}`);
    }
  }
  return failures;
}

export function listInstructionFiles(repositoryRoot: string): string[] {
  const files = [
    "AGENTS.md",
    "docs/dev/agent-instructions.md",
    "docs/dev/agent-runtime-isolation.md",
    "implementation-tasks/summaries/README.md",
  ].map((path) => join(repositoryRoot, path));
  function visit(directory: string): void {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const path = join(directory, entry.name);
      if (entry.isDirectory()) visit(path);
      else if (entry.isFile() && entry.name.endsWith(".md")) files.push(path);
    }
  }
  visit(join(repositoryRoot, ".agents"));
  return files;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = resolve(process.cwd());
  const files = listInstructionFiles(root);
  const failures = findBrokenInstructionLinks(files);
  for (const failure of failures) console.error(relative(root, failure));
  if (failures.length) process.exitCode = 1;
  else console.log(`Instruction links valid: ${files.length} documents.`);
}
