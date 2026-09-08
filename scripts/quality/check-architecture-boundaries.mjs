import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const repositoryRoot = path.resolve(scriptDirectory, "../..");
const configPath = path.join(
  repositoryRoot,
  "config/architecture-boundaries.json",
);

function toPosix(value) {
  return value.split(path.sep).join("/");
}

function readBoundaryConfig() {
  const parsed = JSON.parse(fs.readFileSync(configPath, "utf8"));

  if (!Array.isArray(parsed.boundaries) || parsed.boundaries.length === 0) {
    throw new Error("Architecture boundary configuration has no boundaries.");
  }

  const names = new Set();
  for (const boundary of parsed.boundaries) {
    if (
      typeof boundary.name !== "string" ||
      !Array.isArray(boundary.roots) ||
      boundary.roots.length === 0 ||
      !Array.isArray(boundary.mayImport)
    ) {
      throw new Error("Architecture boundary configuration is invalid.");
    }

    if (names.has(boundary.name)) {
      throw new Error(`Duplicate architecture boundary: ${boundary.name}`);
    }
    names.add(boundary.name);
  }

  return parsed.boundaries.map((boundary) => ({
    name: boundary.name,
    roots: boundary.roots.map((root) => root.replace(/\/$/u, "")),
    mayImport: new Set(boundary.mayImport),
  }));
}

function classifyPath(relativePath, boundaries) {
  const normalized = toPosix(relativePath).replace(/^\.\//u, "");

  for (const boundary of boundaries) {
    if (
      boundary.roots.some(
        (root) => normalized === root || normalized.startsWith(`${root}/`),
      )
    ) {
      return boundary;
    }
  }

  return undefined;
}

function collectSourceFiles(directory) {
  const files = [];

  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const entryPath = path.join(directory, entry.name);

    if (entry.isDirectory()) {
      files.push(...collectSourceFiles(entryPath));
      continue;
    }

    if (/\.(?:c|m)?(?:j|t)sx?$/u.test(entry.name)) {
      files.push(entryPath);
    }
  }

  return files;
}

function collectImportSpecifiers(source) {
  const specifiers = new Set();
  const patterns = [
    /\bfrom\s+["']([^"']+)["']/gu,
    /(?:^|\n)\s*import\s*["']([^"']+)["']/gu,
    /\bimport\s*\(\s*["']([^"']+)["']\s*\)/gu,
    /\brequire\s*\(\s*["']([^"']+)["']\s*\)/gu,
  ];

  for (const pattern of patterns) {
    for (const match of source.matchAll(pattern)) {
      specifiers.add(match[1]);
    }
  }

  return [...specifiers];
}

function resolveRepositoryImport(sourceRelativePath, specifier) {
  if (specifier.startsWith("@/")) {
    return specifier.slice(2);
  }

  if (!specifier.startsWith(".")) {
    return undefined;
  }

  return toPosix(
    path.posix.normalize(
      path.posix.join(path.posix.dirname(sourceRelativePath), specifier),
    ),
  );
}

function checkBoundaries() {
  const boundaries = readBoundaryConfig();
  const sourceRoot = path.join(repositoryRoot, "src");
  const violations = [];

  for (const absolutePath of collectSourceFiles(sourceRoot)) {
    const sourceRelativePath = toPosix(
      path.relative(repositoryRoot, absolutePath),
    );
    const sourceBoundary = classifyPath(sourceRelativePath, boundaries);

    if (!sourceBoundary) {
      continue;
    }

    const source = fs.readFileSync(absolutePath, "utf8");
    for (const specifier of collectImportSpecifiers(source)) {
      const targetPath = resolveRepositoryImport(sourceRelativePath, specifier);
      if (!targetPath) {
        continue;
      }

      const targetBoundary = classifyPath(targetPath, boundaries);
      if (
        targetBoundary &&
        !sourceBoundary.mayImport.has(targetBoundary.name)
      ) {
        violations.push(
          `${sourceRelativePath}: ${sourceBoundary.name} must not import ` +
            `${targetBoundary.name} (${specifier})`,
        );
      }
    }
  }

  if (violations.length > 0) {
    console.error("Architecture boundary violations detected:");
    for (const violation of violations) {
      console.error(`- ${violation}`);
    }
    process.exitCode = 1;
    return;
  }

  console.log("Architecture boundaries are valid.");
}

try {
  checkBoundaries();
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Architecture boundary check failed: ${message}`);
  process.exitCode = 1;
}
