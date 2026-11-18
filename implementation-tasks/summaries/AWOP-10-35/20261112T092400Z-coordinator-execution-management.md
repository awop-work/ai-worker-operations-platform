# Execution management error cleanup

- Removed the execution-management custom Error family. The read boundary now carries input and persistence failures as explicit outcomes; throwing boundaries use the built-in Error with fixed safe messages.
- The transaction callback aborts on read failure and only maps its own abort. Waiting-resume and restore generation decisions are unchanged. Removed the unused execution-management classifications from the test-only resume diagnostic.
- Validation: focused TypeScript compilation and ESLint passed. Sixty-one relevant unit tests passed, including invalid identity/time, stale execution and lease, retry after a failed read, transaction abort and error redaction. `git diff --check` passed after applying the reviewed patch.
- A read-only review found no concrete regression in the inspected scope and recommended retry coverage, which was added. Its report was partial because real DB and full caller verification were outside that review. Real DB, browser, Native and other grouped end-to-end checks remain pending.
- No commit, push or deployment was performed.
