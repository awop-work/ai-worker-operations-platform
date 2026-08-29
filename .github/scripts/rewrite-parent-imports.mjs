import { execFileSync } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import ts from "typescript";

const repositoryRoot = process.cwd();
const trackedFiles = execFileSync("git", ["ls-files", "*.ts", "*.tsx"], {
  cwd: repositoryRoot,
  encoding: "utf8",
})
  .split("\n")
  .filter(Boolean);

function moduleSpecifierLiteral(node) {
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

let changedFiles = 0;
let changedImports = 0;

for (const repositoryRelativeFile of trackedFiles) {
  const filePath = path.resolve(repositoryRoot, repositoryRelativeFile);
  const sourceText = await readFile(filePath, "utf8");
  const scriptKind = repositoryRelativeFile.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  const sourceFile = ts.createSourceFile(filePath, sourceText, ts.ScriptTarget.Latest, true, scriptKind);
  const replacements = [];

  const visit = (node) => {
    const literal = moduleSpecifierLiteral(node);
    if (literal?.text.startsWith("../")) {
      const absoluteTarget = path.resolve(path.dirname(filePath), literal.text);
      const repositoryRelativeTarget = path.relative(repositoryRoot, absoluteTarget);
      if (
        repositoryRelativeTarget === ".." ||
        repositoryRelativeTarget.startsWith(`..${path.sep}`) ||
        path.isAbsolute(repositoryRelativeTarget)
      ) {
        throw new Error(`${repositoryRelativeFile}: import escapes repository: ${literal.text}`);
      }
      const aliasTarget = `@/${repositoryRelativeTarget.split(path.sep).join("/")}`;
      replacements.push({
        start: literal.getStart(sourceFile) + 1,
        end: literal.getEnd() - 1,
        value: aliasTarget,
      });
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);

  if (replacements.length === 0) {
    continue;
  }

  let rewritten = sourceText;
  for (const replacement of replacements.sort((left, right) => right.start - left.start)) {
    rewritten = `${rewritten.slice(0, replacement.start)}${replacement.value}${rewritten.slice(replacement.end)}`;
  }
  await writeFile(filePath, rewritten, "utf8");
  changedFiles += 1;
  changedImports += replacements.length;
}

process.stdout.write(`Converted ${changedImports} parent-relative import(s) across ${changedFiles} file(s).\n`);
