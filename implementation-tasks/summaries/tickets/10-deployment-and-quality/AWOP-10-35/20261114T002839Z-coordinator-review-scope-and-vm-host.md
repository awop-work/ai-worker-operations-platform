# Scope identifiers and VM Host checks

- Reused the existing bounded identifier validator in Conflict Review and scope inclusion, preserving the former 512-character, whitespace, and control-character rules.
- Grouped the VM Host required-operation check. Every missing operation is rejected at the same point and later operations are not read.
- Control Plane focused TypeScript, lint, and 27 unit tests passed; Unicode and length-boundary comparisons matched the previous rules. Runner TypeScript and nine VM Host tests passed against both source versions. Both diffs passed whitespace validation.
- Native Host validation remains grouped with final validation.
