# Runner workflow and egress decisions

- Grouped Impact Review checks by replan identity, current impact context, evaluation, and evidence; preserved server-issued identities, digest checks, and rejection order.
- Grouped egress destination validation by issued destination shape and resolved address validity while retaining the private issuance registry and IP-family checks.
- Runner TypeScript and 89 workflow and egress unit tests passed against both source versions. Thirty-seven workflow identity and evidence cases matched the previous results and property-read order. The diff passed whitespace validation.
- Real Git and native boundary checks remain grouped with final validation.
