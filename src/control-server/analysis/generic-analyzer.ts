import {
  ANALYZER_INTERFACE_VERSION,
  GENERIC_ANALYZER_ID,
  GENERIC_ANALYZER_INPUT_INVALID_CODE,
  GENERIC_ANALYZER_REPOSITORY_ROOT_INVALID_CODE,
  GENERIC_ANALYZER_VERSION,
  GenericAnalyzerError,
  type GenericAnalyzer,
  type GenericAnalyzerErrorCode,
  type GenericAnalyzerGitRunner,
  type GenericAnalyzerOptions,
  type GenericAnalyzerResult,
} from "./generic-analyzer-contract.js";
import {
  parseAnalysisMode,
  parseGenericAnalyzerInput,
  parseGenericAnalyzerOptions,
  parseRepositoryRoot,
  parseRevision,
} from "./generic-analyzer-input.js";
import {
  defaultGenericAnalyzerGitRunner,
  parseGitDiff,
  parseGitRepositoryRoot,
  readGenericGitTree,
  resolveCommitSha,
  resolveOptionalCommitSha,
  resolveTreeSha,
  runGenericAnalyzerGit,
} from "./generic-analyzer-git.js";
import {
  asDirectoryEntries,
  asFileEntries,
  createAnalysisScope,
  createChangeProposals,
  createDiffChangeProposals,
  entriesForDiff,
  inspectGenericAnalyzerEntries,
} from "./generic-analyzer-analysis.js";

export * from "./generic-analyzer-contract.js";
export {
  normalizeRepositoryRelativePath,
  toRepositoryRelativePath,
} from "./generic-analyzer-input.js";

function fail(code: GenericAnalyzerErrorCode): never {
  throw new GenericAnalyzerError(code);
}

function analyzeWithRunner(
  input: unknown,
  runner: GenericAnalyzerGitRunner,
): GenericAnalyzerResult {
  const parsedInput = parseGenericAnalyzerInput(input);
  const repositoryRoot = parseRepositoryRoot(parsedInput.repositoryRoot);

  const gitRoot = parseGitRepositoryRoot(
    runGenericAnalyzerGit(
      runner,
      ["rev-parse", "--show-toplevel"],
      repositoryRoot,
    ),
  );
  if (gitRoot !== repositoryRoot) {
    return fail(GENERIC_ANALYZER_REPOSITORY_ROOT_INVALID_CODE);
  }

  const analysisMode = parseAnalysisMode(parsedInput.analysisMode);
  if (
    analysisMode === "INCREMENTAL" &&
    parsedInput.baseCommitSha === undefined
  ) {
    return fail(GENERIC_ANALYZER_INPUT_INVALID_CODE);
  }
  const baseRevision =
    parsedInput.baseCommitSha === undefined
      ? "HEAD"
      : parseRevision(parsedInput.baseCommitSha);
  const baseCommitSha = resolveCommitSha(
    runner,
    repositoryRoot,
    baseRevision,
  );
  const worktreeCommitSha =
    baseRevision === "HEAD"
      ? baseCommitSha
      : resolveOptionalCommitSha(runner, repositoryRoot, "HEAD");

  if (analysisMode === "INITIAL") {
    const gitTreeSha = resolveTreeSha(runner, repositoryRoot, baseCommitSha);
    const entries = readGenericGitTree(runner, repositoryRoot, baseCommitSha);
    const directories = asDirectoryEntries(entries);
    const files = asFileEntries(entries);
    const metadata = inspectGenericAnalyzerEntries(
      entries,
      repositoryRoot,
      runner,
      baseCommitSha === worktreeCommitSha,
    );
    const gitTree = Object.freeze({
      commitSha: baseCommitSha,
      treeSha: gitTreeSha,
      entries,
    });

    return Object.freeze({
      analyzerId: GENERIC_ANALYZER_ID,
      interfaceVersion: ANALYZER_INTERFACE_VERSION,
      analyzerVersion: GENERIC_ANALYZER_VERSION,
      analysisMode,
      analysisScope: createAnalysisScope(analysisMode, entries),
      baseCommitSha,
      targetCommitSha: baseCommitSha,
      gitTreeSha,
      gitTree,
      directories,
      files,
      unsupportedFormats: metadata.unsupportedFormats,
      unconfirmedItems: metadata.unconfirmedItems,
      changeProposals: createChangeProposals(entries),
    });
  }

  const targetRevision =
    parsedInput.targetCommitSha === undefined
      ? "HEAD"
      : parseRevision(parsedInput.targetCommitSha);
  const targetCommitSha =
    targetRevision === "HEAD" && worktreeCommitSha !== undefined
      ? worktreeCommitSha
      : resolveCommitSha(runner, repositoryRoot, targetRevision);
  const gitTreeSha = resolveTreeSha(runner, repositoryRoot, targetCommitSha);
  const baseEntries = readGenericGitTree(runner, repositoryRoot, baseCommitSha);
  const entries = readGenericGitTree(runner, repositoryRoot, targetCommitSha);
  const changes = parseGitDiff(
    runGenericAnalyzerGit(
      runner,
      [
        "diff",
        "--name-status",
        "-z",
        "--find-renames",
        "--no-ext-diff",
        "--no-textconv",
        baseCommitSha,
        targetCommitSha,
        "--",
      ],
      repositoryRoot,
    ),
  );
  const analyzedEntries = entriesForDiff(changes, baseEntries, entries);
  const directories = asDirectoryEntries(analyzedEntries);
  const files = asFileEntries(analyzedEntries);
  const metadata = inspectGenericAnalyzerEntries(
    analyzedEntries,
    repositoryRoot,
    runner,
    // An explicitly selected target is a Git object, even when it currently
    // names HEAD. Do not let uncommitted Worktree changes alter its result.
    parsedInput.targetCommitSha === undefined &&
      targetCommitSha === worktreeCommitSha,
  );
  const gitTree = Object.freeze({
    commitSha: targetCommitSha,
    treeSha: gitTreeSha,
    entries,
  });

  return Object.freeze({
    analyzerId: GENERIC_ANALYZER_ID,
    interfaceVersion: ANALYZER_INTERFACE_VERSION,
    analyzerVersion: GENERIC_ANALYZER_VERSION,
    analysisMode,
    analysisScope: createAnalysisScope(analysisMode, analyzedEntries),
    baseCommitSha,
    targetCommitSha,
    gitTreeSha,
    gitTree,
    directories,
    files,
    unsupportedFormats: metadata.unsupportedFormats,
    unconfirmedItems: metadata.unconfirmedItems,
    changeProposals: createDiffChangeProposals(changes, baseEntries, entries),
  });
}

export function analyzeGenericRepository(
  input: unknown,
  options: GenericAnalyzerOptions = {},
): GenericAnalyzerResult {
  return analyzeWithRunner(
    input,
    parseGenericAnalyzerOptions(options, defaultGenericAnalyzerGitRunner),
  );
}

export const analyzeRepository = analyzeGenericRepository;

export function createGenericAnalyzer(
  options: GenericAnalyzerOptions = {},
): GenericAnalyzer {
  const runner = parseGenericAnalyzerOptions(
    options,
    defaultGenericAnalyzerGitRunner,
  );
  return Object.freeze({
    analyzerId: GENERIC_ANALYZER_ID,
    interfaceVersion: ANALYZER_INTERFACE_VERSION,
    analyzerVersion: GENERIC_ANALYZER_VERSION,
    analyze: (input: unknown): GenericAnalyzerResult =>
      analyzeWithRunner(input, runner),
  });
}
