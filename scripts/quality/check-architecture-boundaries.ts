import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import * as ts from "typescript";

interface BoundaryConfigEntry {
  name: string;
  roots: string[];
  mayImport: string[];
  packageRoot?: string;
  packageManifest?: string;
}

interface TypeOnlyExtractionSeamConfigEntry {
  from: string;
  to: string;
  reason: string;
}

interface ArchitectureBoundaryConfig {
  boundaries?: unknown;
  typeOnlyExtractionSeams?: unknown;
}

interface PackageManifest {
  dependencies?: unknown;
  devDependencies?: unknown;
  optionalDependencies?: unknown;
  peerDependencies?: unknown;
}

interface ArchitectureBoundary {
  name: string;
  roots: string[];
  mayImport: Set<string>;
  packageRoot?: string;
  packageDependencies?: Set<string>;
}

interface TypeOnlyExtractionSeam {
  from: string;
  to: string;
  reason: string;
}

interface ModuleReference {
  specifier: string;
  typeOnly: boolean;
}

function getRepositoryRoot(): string {
  try {
    const output = execFileSync("git", ["rev-parse", "--show-toplevel"], {
      cwd: process.cwd(),
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    });
    return path.resolve(output.trim());
  } catch {
    throw new Error("unable to determine the Git repository root");
  }
}

const repositoryRoot = getRepositoryRoot();
const configPath = path.join(
  repositoryRoot,
  "config/architecture-boundaries.json",
);

function toPosix(value: string): string {
  return value.split(path.sep).join("/");
}

function normalizeRepositoryPath(value: string): string {
  return toPosix(value).replace(/^\.\//u, "").replace(/\/$/u, "");
}

function isPathWithinRoot(relativePath: string, root: string): boolean {
  const normalizedPath = normalizeRepositoryPath(relativePath);
  const normalizedRoot = normalizeRepositoryPath(root);
  return (
    normalizedPath === normalizedRoot ||
    normalizedPath.startsWith(`${normalizedRoot}/`)
  );
}

function isBoundaryConfigEntry(value: unknown): value is BoundaryConfigEntry {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Partial<BoundaryConfigEntry>;
  const packageRootIsValid =
    candidate.packageRoot === undefined || typeof candidate.packageRoot === "string";
  const packageManifestIsValid =
    candidate.packageManifest === undefined ||
    typeof candidate.packageManifest === "string";
  const packageFieldsArePaired =
    (candidate.packageRoot === undefined) ===
    (candidate.packageManifest === undefined);

  return (
    typeof candidate.name === "string" &&
    Array.isArray(candidate.roots) &&
    candidate.roots.length > 0 &&
    candidate.roots.every((root) => typeof root === "string") &&
    Array.isArray(candidate.mayImport) &&
    candidate.mayImport.every((name) => typeof name === "string") &&
    packageRootIsValid &&
    packageManifestIsValid &&
    packageFieldsArePaired
  );
}

function isTypeOnlyExtractionSeamConfigEntry(
  value: unknown,
): value is TypeOnlyExtractionSeamConfigEntry {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Partial<TypeOnlyExtractionSeamConfigEntry>;
  return (
    typeof candidate.from === "string" &&
    typeof candidate.to === "string" &&
    typeof candidate.reason === "string" &&
    candidate.reason.trim().length > 0
  );
}

function readDependencyNames(value: unknown, field: string): string[] {
  if (value === undefined) return [];
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error(`Package manifest ${field} must be an object.`);
  }

  return Object.keys(value);
}

function readPackageDependencies(manifestRelativePath: string): Set<string> {
  const manifestPath = path.join(repositoryRoot, manifestRelativePath);
  if (!fs.existsSync(manifestPath)) {
    throw new Error(`Package manifest does not exist: ${manifestRelativePath}`);
  }

  const manifest = JSON.parse(
    fs.readFileSync(manifestPath, "utf8"),
  ) as PackageManifest;
  return new Set([
    ...readDependencyNames(manifest.dependencies, "dependencies"),
    ...readDependencyNames(manifest.devDependencies, "devDependencies"),
    ...readDependencyNames(
      manifest.optionalDependencies,
      "optionalDependencies",
    ),
    ...readDependencyNames(manifest.peerDependencies, "peerDependencies"),
  ]);
}

function readBoundaryConfig(): {
  boundaries: ArchitectureBoundary[];
  typeOnlyExtractionSeams: TypeOnlyExtractionSeam[];
} {
  const parsed = JSON.parse(
    fs.readFileSync(configPath, "utf8"),
  ) as ArchitectureBoundaryConfig;

  if (!Array.isArray(parsed.boundaries) || parsed.boundaries.length === 0) {
    throw new Error("Architecture boundary configuration has no boundaries.");
  }

  const names = new Set<string>();
  const boundaries = parsed.boundaries.map((boundary): ArchitectureBoundary => {
    if (!isBoundaryConfigEntry(boundary)) {
      throw new Error("Architecture boundary configuration is invalid.");
    }

    if (names.has(boundary.name)) {
      throw new Error(`Duplicate architecture boundary: ${boundary.name}`);
    }
    names.add(boundary.name);

    const roots = boundary.roots.map(normalizeRepositoryPath);
    const packageRoot =
      boundary.packageRoot === undefined
        ? undefined
        : normalizeRepositoryPath(boundary.packageRoot);
    const packageManifest =
      boundary.packageManifest === undefined
        ? undefined
        : normalizeRepositoryPath(boundary.packageManifest);

    if (
      packageRoot !== undefined &&
      !roots.some((root) => isPathWithinRoot(packageRoot, root))
    ) {
      throw new Error(
        `Package root for ${boundary.name} is outside its architecture roots: ${packageRoot}`,
      );
    }
    if (
      packageRoot !== undefined &&
      packageManifest !== undefined &&
      !isPathWithinRoot(packageManifest, packageRoot)
    ) {
      throw new Error(
        `Package manifest for ${boundary.name} is outside its package root: ${packageManifest}`,
      );
    }

    return {
      name: boundary.name,
      roots,
      mayImport: new Set(boundary.mayImport),
      packageRoot,
      packageDependencies:
        packageManifest === undefined
          ? undefined
          : readPackageDependencies(packageManifest),
    };
  });

  for (const boundary of boundaries) {
    for (const importedBoundary of boundary.mayImport) {
      if (!names.has(importedBoundary)) {
        throw new Error(
          `Unknown architecture boundary in mayImport: ${importedBoundary}`,
        );
      }
    }
  }

  const seams = parsed.typeOnlyExtractionSeams ?? [];
  if (!Array.isArray(seams)) {
    throw new Error("Architecture type-only extraction seams are invalid.");
  }

  const typeOnlyExtractionSeams = seams.map(
    (seam): TypeOnlyExtractionSeam => {
      if (!isTypeOnlyExtractionSeamConfigEntry(seam)) {
        throw new Error("Architecture type-only extraction seam is invalid.");
      }

      return {
        from: normalizeRepositoryPath(seam.from),
        to: normalizeRepositoryPath(seam.to),
        reason: seam.reason,
      };
    },
  );

  return { boundaries, typeOnlyExtractionSeams };
}

function classifyPath(
  relativePath: string,
  boundaries: readonly ArchitectureBoundary[],
): ArchitectureBoundary | undefined {
  const normalized = normalizeRepositoryPath(relativePath);
  let matchedBoundary: ArchitectureBoundary | undefined;
  let matchedRootLength = -1;

  for (const boundary of boundaries) {
    for (const root of boundary.roots) {
      const matches =
        normalized === root || normalized.startsWith(`${root}/`);
      if (!matches) continue;

      if (root.length > matchedRootLength) {
        matchedBoundary = boundary;
        matchedRootLength = root.length;
        continue;
      }

      if (
        root.length === matchedRootLength &&
        matchedBoundary !== undefined &&
        matchedBoundary.name !== boundary.name
      ) {
        throw new Error(
          `Ambiguous architecture boundary for ${normalized}: ` +
            `${matchedBoundary.name}, ${boundary.name}`,
        );
      }
    }
  }

  return matchedBoundary;
}

function collectSourceFiles(directory: string): string[] {
  const files: string[] = [];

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

function importDeclarationIsTypeOnly(node: ts.ImportDeclaration): boolean {
  const importClause = node.importClause;
  if (importClause === undefined) return false;
  if (importClause.isTypeOnly) return true;
  if (importClause.name !== undefined) return false;

  const namedBindings = importClause.namedBindings;
  return (
    namedBindings !== undefined &&
    ts.isNamedImports(namedBindings) &&
    namedBindings.elements.length > 0 &&
    namedBindings.elements.every((element) => element.isTypeOnly)
  );
}

function collectModuleReferences(
  source: string,
  sourceRelativePath: string,
): ModuleReference[] {
  const sourceFile = ts.createSourceFile(
    sourceRelativePath,
    source,
    ts.ScriptTarget.Latest,
    true,
  );
  const references: ModuleReference[] = [];

  function addReference(specifier: string, typeOnly: boolean): void {
    references.push({ specifier, typeOnly });
  }

  function visit(node: ts.Node): void {
    if (
      ts.isImportDeclaration(node) &&
      ts.isStringLiteralLike(node.moduleSpecifier)
    ) {
      addReference(node.moduleSpecifier.text, importDeclarationIsTypeOnly(node));
    } else if (
      ts.isExportDeclaration(node) &&
      node.moduleSpecifier !== undefined &&
      ts.isStringLiteralLike(node.moduleSpecifier)
    ) {
      addReference(node.moduleSpecifier.text, node.isTypeOnly === true);
    } else if (ts.isCallExpression(node) && node.arguments.length > 0) {
      const [firstArgument] = node.arguments;
      if (firstArgument !== undefined && ts.isStringLiteralLike(firstArgument)) {
        if (node.expression.kind === ts.SyntaxKind.ImportKeyword) {
          addReference(firstArgument.text, false);
        } else if (
          ts.isIdentifier(node.expression) &&
          node.expression.text === "require"
        ) {
          addReference(firstArgument.text, false);
        }
      }
    }

    ts.forEachChild(node, visit);
  }

  visit(sourceFile);
  return references;
}

function candidateRepositoryModules(normalized: string): string[] {
  const alternatives = [normalized];
  const extension = path.posix.extname(normalized);

  if (normalized.endsWith(".js")) {
    alternatives.push(`${normalized.slice(0, -3)}.ts`);
    alternatives.push(`${normalized.slice(0, -3)}.tsx`);
  } else if (normalized.endsWith(".jsx")) {
    alternatives.push(`${normalized.slice(0, -4)}.tsx`);
  } else if (extension === "") {
    alternatives.push(`${normalized}.ts`);
    alternatives.push(`${normalized}.tsx`);
    alternatives.push(`${normalized}.js`);
    alternatives.push(`${normalized}.jsx`);
    alternatives.push(`${normalized}/index.ts`);
    alternatives.push(`${normalized}/index.tsx`);
    alternatives.push(`${normalized}/index.js`);
    alternatives.push(`${normalized}/index.jsx`);
  }

  return alternatives;
}

function resolveRepositoryImport(
  sourceRelativePath: string,
  specifier: string,
): string | undefined {
  let candidate: string;
  if (specifier.startsWith("@/")) {
    candidate = specifier.slice(2);
  } else if (specifier === "@awop/protocol") {
    candidate = "src/awop-protocol/index";
  } else if (specifier.startsWith("@awop/protocol/")) {
    candidate = `src/awop-protocol/${specifier.slice("@awop/protocol/".length)}`;
  } else if (specifier.startsWith(".")) {
    candidate = path.posix.normalize(
      path.posix.join(path.posix.dirname(sourceRelativePath), specifier),
    );
  } else {
    return undefined;
  }

  const normalized = normalizeRepositoryPath(candidate);
  for (const alternative of candidateRepositoryModules(normalized)) {
    if (fs.existsSync(path.join(repositoryRoot, alternative))) {
      return alternative;
    }
  }

  return normalized;
}

function getExternalPackageName(specifier: string): string | undefined {
  if (
    specifier.startsWith(".") ||
    specifier.startsWith("@/") ||
    specifier.startsWith("node:")
  ) {
    return undefined;
  }

  const segments = specifier.split("/");
  if (specifier.startsWith("@")) {
    return segments.length >= 2 ? `${segments[0]}/${segments[1]}` : specifier;
  }
  return segments[0];
}

function checkPackageIsolation(
  sourceBoundary: ArchitectureBoundary,
  sourceRelativePath: string,
  reference: ModuleReference,
  targetPath: string | undefined,
): string | undefined {
  const packageRoot = sourceBoundary.packageRoot;
  const packageDependencies = sourceBoundary.packageDependencies;
  if (packageRoot === undefined || packageDependencies === undefined) {
    return undefined;
  }

  if (reference.specifier.startsWith("@/")) {
    return (
      `${sourceRelativePath}: ${sourceBoundary.name} package must not use ` +
      `the repository-root alias (${reference.specifier})`
    );
  }

  if (reference.specifier.startsWith(".")) {
    if (targetPath === undefined || !isPathWithinRoot(targetPath, packageRoot)) {
      return (
        `${sourceRelativePath}: ${sourceBoundary.name} package must not ` +
        `relative-import outside ${packageRoot} (${reference.specifier})`
      );
    }
    return undefined;
  }

  if (reference.specifier.startsWith("node:")) {
    return undefined;
  }

  const packageName = getExternalPackageName(reference.specifier);
  if (
    packageName !== undefined &&
    !packageDependencies.has(packageName)
  ) {
    return (
      `${sourceRelativePath}: ${sourceBoundary.name} package imports undeclared ` +
      `package dependency ${packageName} (${reference.specifier})`
    );
  }

  return undefined;
}

function hasTypeOnlyExtractionSeam(
  sourceRelativePath: string,
  targetPath: string,
  typeOnly: boolean,
  seams: readonly TypeOnlyExtractionSeam[],
): boolean {
  if (!typeOnly) return false;
  return seams.some(
    (seam) => seam.from === sourceRelativePath && seam.to === targetPath,
  );
}

function checkBoundaries(): void {
  const { boundaries, typeOnlyExtractionSeams } = readBoundaryConfig();
  const sourceRoot = path.join(repositoryRoot, "src");
  const violations: string[] = [];
  const usedSeams = new Set<string>();

  for (const absolutePath of collectSourceFiles(sourceRoot)) {
    const sourceRelativePath = normalizeRepositoryPath(
      path.relative(repositoryRoot, absolutePath),
    );
    const sourceBoundary = classifyPath(sourceRelativePath, boundaries);

    if (!sourceBoundary) {
      violations.push(
        `${sourceRelativePath}: source file is not assigned to an architecture boundary`,
      );
      continue;
    }

    const source = fs.readFileSync(absolutePath, "utf8");
    for (const reference of collectModuleReferences(source, sourceRelativePath)) {
      const targetPath = resolveRepositoryImport(
        sourceRelativePath,
        reference.specifier,
      );
      const packageIsolationViolation = checkPackageIsolation(
        sourceBoundary,
        sourceRelativePath,
        reference,
        targetPath,
      );
      if (packageIsolationViolation !== undefined) {
        violations.push(packageIsolationViolation);
        continue;
      }
      if (!targetPath) continue;

      const targetBoundary = classifyPath(targetPath, boundaries);
      if (
        targetBoundary === undefined ||
        sourceBoundary.mayImport.has(targetBoundary.name)
      ) {
        continue;
      }

      if (
        hasTypeOnlyExtractionSeam(
          sourceRelativePath,
          targetPath,
          reference.typeOnly,
          typeOnlyExtractionSeams,
        )
      ) {
        usedSeams.add(`${sourceRelativePath}\u0000${targetPath}`);
        continue;
      }

      const kind = reference.typeOnly ? "type-only import" : "runtime import";
      violations.push(
        `${sourceRelativePath}: ${sourceBoundary.name} must not ${kind} ` +
          `${targetBoundary.name} (${reference.specifier})`,
      );
    }
  }

  for (const seam of typeOnlyExtractionSeams) {
    const key = `${seam.from}\u0000${seam.to}`;
    if (!usedSeams.has(key)) {
      violations.push(
        `${seam.from}: configured type-only extraction seam is unused ` +
          `(${seam.to}); remove or update the seam instead of leaving stale exceptions`,
      );
    }
  }

  if (violations.length > 0) {
    console.error("Architecture boundary violations detected:");
    for (const violation of violations) console.error(`- ${violation}`);
    process.exitCode = 1;
    return;
  }

  console.log("Architecture boundaries are valid.");
  if (typeOnlyExtractionSeams.length > 0) {
    console.log(
      `Validated ${typeOnlyExtractionSeams.length} exact type-only extraction seam(s).`,
    );
  }
}

try {
  checkBoundaries();
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Architecture boundary check failed: ${message}`);
  process.exitCode = 1;
}
