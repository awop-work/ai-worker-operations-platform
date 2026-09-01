# Validation Ownership

このReferenceは、複数の子Ticketを持つAWOP Ticket Groupで、同じRepository全体Validationを各Workerが繰り返さないための責務分離を定義する。

目的はValidationを省略することではない。**変更に近い局所Validationは各Worker、Repository全体の回帰Validationは統合Snapshot／PR CI**という二段階に分け、同じ重いCommandをD0〜D3などの子Ticket数だけ繰り返さない。

## 原則

- Workerは自分の変更とAcceptance Criteriaに直接対応する最小Validationを実行する。
- 開発時の局所ValidationにRelease／Staging専用の前提を要求しない。Developer ID署名、notarization、配布物、承認済み実機、Staging環境、Production相当の外部環境は、それ自体が対象TicketのAcceptance CriteriaまたはRelease／Staging Gateである場合に限って要求する。通常のUnit／Integration Testは安全なLocal Fixture、Mock、またはAd-hoc実行物で実行し、Evidenceの適用範囲を開発時確認として明記する。
- Repository全体のLint、Typecheck、Test、Build一式は通常の子Ticketごとには実行しない。
- Group Branchへ子成果を統合した最終SnapshotでRepository全体回帰を確認する。
- PR CIが同じSnapshotに対して全体回帰を網羅する場合は、通常はCIをFull Checkの正本とし、同じFull CheckをCoordinatorがローカルで重複実行しない。
- Security、Migration、Concurrency、Transaction、DB Integrationなど、Ticket固有の安全性確認は局所Validationとして省略しない。
- 全体Command自体の正しさが成果物であるCI／Test hardening Ticket、Repository-wide refactor、専用受入Ticketは例外とする。

## Worker Validation

Ticket IDに依存する`npm` script（`build:awop-xx-yy`、`test:awop-xx-yy`等）は追加しない。局所Validationは既存の共通script、または`tsc`、`node --test`、ESLint等の直接Commandで実行する。複数Ticketから継続利用する共通入口が必要な場合だけ、Ticket番号ではなく安定した能力／領域名を使い、独立したWrite ScopeとIntegration Gateで追加する。

Workerは変更に応じて必要なものだけを選ぶ。

### TypeScript／通常実装

- 変更Moduleに対応するUnit TestまたはIntegration Test
- 変更Moduleを含む最小の`typecheck:*` target
- 変更Pathまたは対象targetのLint
- `git diff --check`

### Schema／Migration

上記に加えて、Ticket Scopeに応じて次を実行する。

- `npm run db:validate`
- 対象Migrationの構文・forward整合確認
- Ticketで要求された専用DB Test

Repository全体`npm test`や全Buildは、Schema変更であるという理由だけではWorkerへ要求しない。

### Integration／D3系Ticket

D3という名前だけでRepository全体Full Checkを実行する必要はない。D3 Workerは、そのTicketが所有するDB Integration、API Integration、rollback、実環境境界などを重点的に確認する。Repository全体回帰はGroup統合後に行う。

## Repository-wide Commandの扱い

通常の子Ticketでは次を繰り返さない。

```text
npm run check
npm test
npm run build
npm run build:web
全targetをまとめたTypecheck／Build／Test
```

正式Ticketの`検証`にこれらが古い一般回帰項目として残っている場合でも、全体CommandそのものがそのTicketのAcceptance Criteriaでなければ、Workerは局所的な同等確認を実行して次のようにReportする。

```text
Repository-wide regression validation deferred to Integration Gate / PR CI.
Scoped validation for this Ticket passed: <commands>.
```

このdeferだけで`partial`や`blocked`にしない。

## Coordinator Acceptance

通常の子Ticketを受け入れるときは、次を確認する。

1. 実差分がWrite Scope内
2. Acceptance Criteriaに直接対応する局所Validationが成功
3. Ticket固有の否定系、安全性、Migration／DB Evidenceがある
4. Full Checkのdeferが、その子Ticketの本来の成果を隠していない

Repository全体Full Checkが未実行であることだけを通常の子TicketのDONE Blockerにしない。

## Integration Gate

全子成果をGroup Branchへ統合し、PRへ出すSnapshotが固定されたら、Repository全体回帰を一度だけ確認する。

優先順位は次のとおり。

1. PR CIがLint、Typecheck、Test、Buildを十分に網羅するなら、そのCI結果をFull Checkの正本にする。
2. PR前にローカルFull Checkが必須な特別な理由がある場合だけ、最終Group Snapshotで一度実行する。
3. CIが不足するGateだけCoordinatorが追加で実行する。

同じSnapshotで成功済みのFull Checkを、子Ticket受入、Group受入、PR準備の各段階で繰り返さない。Rebase、Conflict解消、追加CommitなどでSnapshotが変わった場合だけ再評価する。

## Full Check失敗時

Repository-wide回帰が失敗した場合、全Workerへ同じFull Checkを再実行させない。

- 失敗Path／Testを所有する子Ticketが特定できる場合、そのTicketへ修正を戻す。
- 複数子Ticketの統合でだけ発生する場合、明示的なIntegration Follow-upとして扱う。
- 修正Workerは失敗した対象の局所Validationを実行する。
- 最終Snapshotが変わった後、Integration Gate／PR CIで全体回帰を再確認する。

## Retry

同一Ticketのretryでは、前attempt以降に関連Pathが変わっていない成功済みValidationを無条件に再実行しない。Coordinator feedbackで修正した境界と、その影響範囲に必要なValidationだけを再実行する。
