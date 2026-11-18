# Backup integrity and Runner availability decisions

- Grouped the restore checks around the captured database snapshot and its artifact manifest, retaining checksum, size, version, identity, and consistency-point checks before restore side effects.
- Grouped Runner availability receipt validation into field validity and consistent status, intent, and reason; Session and credential gates remain unchanged.
- Control Plane focused TypeScript, lint, and backup unit suites passed, including rejection of corrupted snapshots before restore. Runner TypeScript and ten availability tests passed against both source versions; 484 input and property-read comparisons matched. Both repository diffs passed whitespace validation.
- Real database and native verification remain part of the final grouped validation.
