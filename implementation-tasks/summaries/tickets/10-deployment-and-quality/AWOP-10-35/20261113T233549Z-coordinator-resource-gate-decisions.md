# Runner resource-limit gate decision cleanup

- Grouped issued-policy and immutable gate checks by policy shape, gate shape, and consistency of the probe decision. The private issuance registries and the order of policy validation are retained.
- Verified the Runner source with TypeScript, and ran the resource-limit unit suite against both the previous and revised code (five tests each). The suite includes rejection of copied frozen policies and gates.
- Native process and resource-enforcement verification remains part of the final grouped validation.
