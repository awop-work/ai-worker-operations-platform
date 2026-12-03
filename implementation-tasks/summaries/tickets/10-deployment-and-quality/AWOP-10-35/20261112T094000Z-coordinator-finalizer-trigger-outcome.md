# Finalizer automatic trigger outcome cleanup

- Removed the custom Finalizer automatic-trigger Error factory. Invalid input, rejected Snapshot and unavailable persistence now flow as explicit outcomes. The Runner route preserves the existing 400, 409 and 503 responses; unknown codes remain a redacted 503.
- The workflow leaves rejected delivery pending without saving delivered Evidence. The process owner leaves rejected continuations pending for a later retry. Project, Snapshot and stage identity checks remain before automatic Git dispatch.
- Validation: the Control Plane test TypeScript project and web TypeScript project passed in an isolated copy. ESLint passed on changed files; 101 related unit tests passed, including real runtime-owner retry wiring, identity rejection and route mappings. Fifteen before/after cases matched their prior classification and call order. `git diff --check` passed after application. An outdated conversation test double was aligned with its existing outcome contract.
- Read-only review found no concrete regression and requested trigger and continuation retry tests; those tests were added and passed. The review itself was partial. The new real-DB pending/delivery assertion and other grouped real-DB, browser and native checks remain pending.
- No commit, push or deployment was performed.
