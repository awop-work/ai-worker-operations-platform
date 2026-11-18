# Web Map response errors

Replaced the Project Maps parser's custom error factory and private registry with a frozen built-in error. Identity distinguishes an invalid parsed response from unrelated transport failures, retaining the existing authorization, conflict, and unavailable mappings.

Web typecheck, test compilation, changed-file lint, and 105 focused Map tests passed, including read and mutation error discrimination. An independent review found no actionable classification regression; it noted that direct parser errors now share a frozen instance and stack. Applied files matched the tested candidate, obsolete factory references were absent, and `git diff --check` passed.

The browser check remains pending. No commit or PR was created.
