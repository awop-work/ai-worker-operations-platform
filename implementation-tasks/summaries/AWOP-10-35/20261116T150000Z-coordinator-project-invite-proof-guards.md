# Project, Invite and proof guards

Separated distinct identity, status, expiry, binding and evidence checks in Project reads, Runner settings, Map proposals, Pairing, Invite lifecycle and validation-result acceptance. Existing short-circuit order, errors, authorization and side-effect boundaries are preserved.

Control Plane source type checking, scoped lint, 159 related unit tests and 11 isolated-database tests passed. Independent read-only comparison found no behavior differences in the scoped patch. Applied files match the tested candidates and the diff check passed.

This scoped record does not establish overall refactoring completion or formal acceptance.
