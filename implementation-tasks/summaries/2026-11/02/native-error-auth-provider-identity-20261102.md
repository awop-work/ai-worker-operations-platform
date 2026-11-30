# Auth provider configuration errors

Replaced the Auth provider configuration-error factory with a frozen built-in Error. The existing identity checks remain, preserving the distinction between a configuration failure and an unrelated error in the nonproduction Finalizer fallback.

The same 50 focused authentication tests passed before and after the change, with compilation and lint. A new regression case confirms that an actual previously issued configuration error still stops composition while an unrelated error follows the existing fallback. That case fails against the earlier unsafe candidate. An independent review checked all nine catches and production callers and found no actionable regression. Applied files matched the tested candidate, obsolete names were absent, and `git diff --check` passed. The shared Error no longer exposes the former custom name or code and its stack identifies initialization.

Database-backed production startup was not exercised. No commit or PR was created.
