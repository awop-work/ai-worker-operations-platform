import { existsSync } from "node:fs";
import { readdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as ts from "typescript";

const DEFAULT_ALIAS_PREFIX = "@/";

export interface AliasRewriteOptions {
  repositoryRoot: string;
  rootDir: string;
  outDir: string;
  includePaths?: string[];
  aliasPrefix?: string;
}

interface Replacement {
  start: number;
  end: number;
  value: string;
}

function normalizePath(value: string): string {
  return value.split(path.sep).join("/");
}

function isOutsideRoot(relativePath: string): boolean {
  return relativePath === ".." || relativePath.startsWith(`..${path.sep}`) || path.isAbsolute(relativePath);
}

function emittedCandidates(relativeSourcePath: string): string[] {
  const extension = path.extname(relativeSourcePath);

  if (extension === ".ts" || extension === ".tsx") {
    return [`${relativeSourcePath.slice(0, -extension.length)}.js`];
  }
  if (extension === ".mts") {
    return [`${relativeSourcePath.slice(0, -extension.length)}.mjs`];
  }
  if (extension === ".cts") {
    return [`${relativeSourcePath.slice(0, -extension.length)}.cjs`];
  }
  if (extension === ".js" || extension === ".mjs" || extension === ".cjs" || extension === ".json") {
    return [relativeSourcePath];
  }

  return [`${relativeSourcePath}.js`, path.join(relativeSourcePath, "index.js")];
}

export function resolveAliasSpecifier(
  importerPath: string,
  specifier: string,
  options: AliasRewriteOptions,
): string {
  const aliasPrefix = options.aliasPrefix ?? DEFAULT_ALIAS_PREFIX;
  if (!specifier.startsWith(aliasPrefix)) {
    return specifier;
  }

  const repositoryRoot = path.resolve(options.repositoryRoot);
  const rootDir = path.resolve(repositoryRoot, options.rootDir);
  const outDir = path.resolve(repositoryRoot, options.outDir);
  const repositoryRelativeTarget = specifier.slice(aliasPrefix.length);
  const sourceTarget = path.resolve(repositoryRoot, repositoryRelativeTarget);
  const relativeSourceTarget = path.relative(rootDir, sourceTarget);

  if (isOutsideRoot(relativeSourceTarget)) {
    throw new Error(
      `Alias target ${specifier} is outside configured rootDir ${normalizePath(options.rootDir)}`,
    );
  }

  const candidates = emittedCandidates(relativeSourceTarget).map((candidate) => path.resolve(outDir, candidate));
  const emittedTarget = candidates.find((candidate) => existsSync(candidate));
  if (!emittedTarget) {
    const expected = candidates.map((candidate) => normalizePath(path.relative(repositoryRoot, candidate))).join(", ");
    throw new Error(`Cannot resolve emitted target for ${specifier}; expected one of: ${expected}`);
  }

  let relativeSpecifier = normalizePath(path.relative(path.dirname(importerPath), emittedTarget));
  if (!relativeSpecifier.startsWith(".")) {
    relativeSpecifier = `./${relativeSpecifier}`;
  }
  return relativeSpecifier;
}

function moduleSpecifierLiteral(node: ts.Node): ts.StringLiteralLike | undefined {
  if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
    return node.moduleSpecifier && ts.isStringLiteralLike(node.moduleSpecifier)
      ? node.moduleSpecifier
      : undefined;
  }

  if (
    ts.isCallExpression(node) &&
    node.expression.kind === ts.SyntaxKind.ImportKeyword &&
    node.arguments.length === 1 &&
    ts.isStringLiteralLike(node.arguments[0])
  ) {
    return node.arguments[0];
  }

  return undefined;
}

async function rewriteJavaScriptFile(filePath: string, options: AliasRewriteOptions): Promise<number> {
  const sourceText = await readFile(filePath, "utf8");
  const sourceFile = ts.createSourceFile(filePath, sourceText, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
  const aliasPrefix = options.aliasPrefix ?? DEFAULT_ALIAS_PREFIX;
  const replacements: Replacement[] = [];

  const visit = (node: ts.Node): void => {
    const literal = moduleSpecifierLiteral(node);
    if (literal?.text.startsWith(aliasPrefix)) {
      replacements.push({
        start: literal.getStart(sourceFile) + 1,
        end: literal.getEnd() - 1,
        value: resolveAliasSpecifier(filePath, literal.text, options),
      });
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);

  if (replacements.length === 0) {
    return 0;
  }

  let rewritten = sourceText;
  for (const replacement of replacements.sort((left, right) => right.start - left.start)) {
    rewritten = `${rewritten.slice(0, replacement.start)}${replacement.value}${rewritten.slice(replacement.end)}`;
  }
  await writeFile(filePath, rewritten, "utf8");
  return replacements.length;
}

async function collectJavaScriptFiles(entryPath: string): Promise<string[]> {
  const entryStat = await stat(entryPath);
  if (entryStat.isFile()) {
    return /\.(?:c|m)?js$/u.test(entryPath) ? [entryPath] : [];
  }

  const entries = await readdir(entryPath, { withFileTypes: true });
  const files: string[] = [];

  for (const entry of entries) {
    const childPath = path.join(entryPath, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await collectJavaScriptFiles(childPath)));
      continue;
    }
    if (entry.isFile() && /\.(?:c|m)?js$/u.test(entry.name)) {
      files.push(childPath);
    }
  }

  return files;
}

export async function rewriteAliasImports(options: AliasRewriteOptions): Promise<number> {
  const repositoryRoot = path.resolve(options.repositoryRoot);
  const outDir = path.resolve(repositoryRoot, options.outDir);
  const scanRoots = options.includePaths?.length
    ? options.includePaths.map((includePath) => path.resolve(outDir, includePath))
    : [outDir];
  const files = (await Promise.all(scanRoots.map((scanRoot) => collectJavaScriptFiles(scanRoot)))).flat();
  let rewrittenImports = 0;

  for (const filePath of files) {
    rewrittenImports += await rewriteJavaScriptFile(filePath, options);
  }

  return rewrittenImports;
}

function readOption(args: string[], name: string): string | undefined {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : undefined;
}

function readOptions(args: string[], name: string): string[] {
  const values: string[] = [];
  for (let index = 0; index < args.length; index += 1) {
    if (args[index] === name && args[index + 1]) {
      values.push(args[index + 1]);
      index += 1;
    }
  }
  return values;
}

async function runCli(): Promise<void> {
  const args = process.argv.slice(2);
  const rootDir = readOption(args, "--root-dir");
  const outDir = readOption(args, "--out-dir");
  const repositoryRoot = readOption(args, "--repository-root") ?? process.cwd();
  const includePaths = readOptions(args, "--include");

  if (!rootDir || !outDir) {
    throw new Error("Usage: rewrite-import-aliases --root-dir <path> --out-dir <path> [--include <path>]");
  }

  const count = await rewriteAliasImports({ repositoryRoot, rootDir, outDir, includePaths });
  process.stdout.write(`Rewrote ${count} aliased import specifier(s) in ${normalizePath(outDir)}.\n`);
}

const currentFile = fileURLToPath(import.meta.url);
if (process.argv[1] && path.resolve(process.argv[1]) === currentFile) {
  runCli().catch((error: unknown) => {
    const message = error instanceof Error ? error.message : "Unknown import alias rewrite error";
    process.stderr.write(`${message}\n`);
    process.exitCode = 1;
  });
}
