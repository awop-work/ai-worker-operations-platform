# Runner reconciliation and transport guards

Clarified the conditions for Draft PR reconciliation, Cancel message formats, Session recovery and coordinator composition. Existing failure classifications, short-circuit order, Journal replay behavior and side-effect order remain unchanged. Added focused tests for duplicate or non-draft PRs after creation and for valid, ambiguous and extra-field Cancel messages.

Runner type checking and test compilation passed. The relevant Finalizer, transport, entrypoint and Remote Cancel production-host tests passed (109 tests before the two focused additions; the 96-test Finalizer and transport group passed again with the additions). Independent read-only review found no behavior change. The applied files match the validated candidates, and the diff check passed. The review covered these changes only; it did not establish overall requirement acceptance.
