# Session authentication and unavailable-key errors

Removed the custom session-authentication and unavailable-key Error factories. Inactive sessions now throw a native Error directly. Each unavailable-key failure creates a native Error at its failure site; the existing private identity check remains so Session and OAuth lookups can safely try older keys without treating unrelated errors as unavailable keys.

The same 75 focused Session, OAuth, authentication and confirmation-code tests passed before and after the change, with compilation and changed-file lint. Tests cover missing and empty keys, resolver and cryptographic failures, distinct stack locations, forged errors and older-key lookup. Independent review found no functional regression. Applied files matched the tested candidate, obsolete factory references were absent, and `git diff --check` passed.

Real database verification remains outstanding. No commit or PR was created.
