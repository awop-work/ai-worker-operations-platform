# Initial analysis Git errors and confirmation validation

Runner initial analysis now uses ordinary errors for Git inspection failures and an internal result for an actual base commit mismatch. Successful analysis remains unchanged; mismatch, other failures, session fencing, and Journal behavior retain their distinct handling. Confirmation Code tests cover missing values, validation order, and hostile property descriptors.

Runner typecheck, test compilation, and 36 focused unit and integration tests passed. The generation-rotation case also passed against the previous implementation. The independent review found no actionable defect. Confirmation Code test compilation, lint, and 31 focused tests passed. Applied files matched the tested candidates, and both repositories passed `git diff --check`.

These checks do not constitute full product acceptance or database validation. No commit or PR was created.
