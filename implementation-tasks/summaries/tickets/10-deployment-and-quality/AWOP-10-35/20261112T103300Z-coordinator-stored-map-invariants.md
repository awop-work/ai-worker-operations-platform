# Stored Map validation and generation

- Stored identifier, text, integer and generation parsers now return an explicit invalid result. Map snapshot and generation callers preserve the former invariant classification, field read order, nullable fields, Project/Version checks and self-edge rules.
- The relevant TypeScript check and ESLint passed. Forty local tests passed; four PostgreSQL cases remain deferred. Regression tests failed against the preceding source and pass with the change. Tests cover invalid fields, short-circuit order, Code Graph generation, stale Impact snapshots and generation checks before Impact writes. The applied files match the checked candidate and `git diff --check` passed.
- Independent review found no concrete behavior regression in its scope. Its requested local generation and field-order cases were added afterward; real transaction rollback remains for grouped final verification. Baseline Draft's wider error-family migration remains unfinished.
- No commit, push, external service or deployment was performed.
