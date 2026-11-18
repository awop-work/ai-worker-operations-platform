# Remote branch syntax cleanup

- Consolidated the shared remote-branch syntax checks used by six Cancel and Revert boundaries. Each boundary retains its existing additional trailing-slash, secret and path restrictions and its own error classification.
- Validation: focused TypeScript compilation and ESLint passed; 65 related unit tests passed. Boundary tests cover distinct restrictions and error priority. A synthetic comparison of 12,016 inputs matched the previous basic, close/delete and target-binding decisions. Architecture boundary check and `git diff --check` passed after application.
- Read-only review found no concrete behavior regression and requested boundary-level tests; those were added and passed. The review was partial because it did not examine all references; the Coordinator verified the removed constants had no other source/test references and the new helper has no imports. Real DB, real Git and other grouped final checks remain pending.
- No commit, push or deployment was performed.
