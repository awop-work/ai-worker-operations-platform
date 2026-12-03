# Protocol wire value validation

- Consolidated shared bounded text, identifier, branch, and sensitive-value checks used by Runner wire contracts. Grouped checkpoint branch, proposal bounds, and post-Revert record checks, and removed an unnecessary identifier forwarding function.
- Preserved public entrypoint exports and wire validation behavior. Both source versions passed all 262 Protocol tests with no skips. Nine validators matched on boundary cases, four matched across Unicode code points, and package dry runs retained all existing files.
- Consumer validation and broader integration checks remain part of the final grouped validation.
