# Runtime configuration errors

Replaced the configuration-error factory and registry with frozen built-in errors. Health responses retain safe, specific messages for missing and invalid configuration and use a generic message for unrelated errors. Authentication callers continue to convert configuration failures at their existing boundaries.

The previous and updated implementations both passed the same focused checks for URL validation, secret handling, spoofed errors, and health responses. Compilation and changed-file lint passed. An independent review found no actionable regression across production callers. Applied files matched the tested candidate, old factory references were absent, and `git diff --check` passed. Error stacks now identify initialization rather than the call site.

No commit or PR was created.
