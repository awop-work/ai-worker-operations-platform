# Checkpoint and Revert evidence guards

Clarified the independent Session, membership, execution, Claim, receipt, evidence and saved-state checks in checkpoint receipt handling, and separated Revert identity and terminal evidence checks. The existing short-circuit order, rejection categories and transaction reads and writes were preserved. Added an isolated-database regression covering replay after access is revoked and after persisted evidence changes.

Control Plane source and test type checks, scoped lint, 42 related unit tests, the existing six isolated-database checkpoint tests and the added replay test passed. The database tests covered duplicate receipts, concurrent submissions, rollback and authorization, Session, generation and evidence boundaries. An independent read-only review found no behavior difference in the source patch. Applied files match the validated copies and the diff check passed.

This scoped record does not establish overall refactoring completion or formal acceptance.
