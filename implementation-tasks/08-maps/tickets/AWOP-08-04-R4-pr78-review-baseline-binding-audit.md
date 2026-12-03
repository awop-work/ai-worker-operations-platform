# AWOP-08-04-R4: PR #78 Baseline Map binding・必須Audit・担当者境界修正

- 状態：DONE
- 優先度：P0
- 見積もり：4人日（PRレビュー追補）
- 種別：PRレビュー追補
- 親チケット：AWOP-08-04
- 対象PR：#78
- 依存：AWOP-08-04-C0、AWOP-08-04-C1、AWOP-08-04-R3

## 目的

PR #78レビューHigh 2〜4のうち、R4で確認可能なServer-owned snapshot binding、stale拒否、Map lifecycle Audit、保存済み操作者境界を、`requirements/08-maps.md` §13.6〜13.9、`requirements/09-interface-and-artifacts.md` §16.4、ADR 0006へ一致させる。初期解析の特定Execution／解析担当者との接続、DraftのNode／Edge構造反映、複数RepositoryをまたぐVersion進行は、再レビューで未達と判明したため、後続のR9〜R11へ分離する。

## Write Scope

- `src/control-server/persistence/project-repository.ts`（Project作成時のMap Version 0作成とMap作成Auditを同一Transactionへ接続する最小修正だけ）
- `src/control-server/analysis/baseline-draft-lifecycle.ts`（必須Audit入力、保存済み操作者境界、Project Admin confirm境界の最小修正だけ）
- `src/control-server/persistence/baseline-draft-repository.ts`（現行Repository／基準Commit／MapRoot snapshotのbinding、stale再読込、MapVersion metadata反映、必須Auditの同一Transactionだけ）
- `prisma/schema.prisma`（Repository／基準Commit／基準Map Version／MapVersion metadata反映とAuditに必要な最小Schemaだけ）
- `prisma/migrations/00000000000013_awop_08_04_review_corrections/`（上記Schemaに対応するMigrationだけ）
- `tests/unit/awop-08-04-baseline-draft-lifecycle.test.ts`（担当者・Audit・confirm境界の回帰Testだけ）
- `tests/integration/awop-08-04-baseline-draft-persistence.test.ts`（current snapshot、stale confirm、MapVersion metadata反映、Audit rollbackのDB回帰だけ）
- `tests/integration/awop-08-04-version0-initial-analysis.test.ts`（Version 0作成とMap作成Auditの実DB回帰だけ）
- `implementation-tasks/summaries/tickets/08-maps/AWOP-08-04-R4/`（新規Summaryのみ）

`src/control-server/analysis/initial-analysis.ts`、Runner binding、既存Audit Schema／Append Storeの汎用仕様、Task-bound MapChangeSet、Map Node／Edgeの一般再設計、Analyzer本体、Runner Transport、画面／Route、`package.json`、共有tsconfig、既存R1／R2 Ticket／Summary、Ticket statusは変更しない。既存Map VersionのRepository・基準Commit・Source Digest必須性を緩めず、Version 0へダミーRepository／空Commitを入れない。Audit Portは呼出し元Transactionを使い、Audit append失敗時にDraft／Map変更がCommitされないことを保証する。contentのallowlistやRunner Transport接続は今回のScopeへ追加しない。

## 対象

- Draft作成時にProjectの現行Repository、基準Commit、MapRootの現行VersionをServer側で読み取り、Draftへ保存する。クライアント入力だけでbindingを決めない。初期解析の特定Repository／担当者へのbindingはR9で接続する
- submit後にRepository Commitまたは基準Map Versionが進んだ場合、confirm transaction内の最新再読込でstaleを拒否する
- confirm成功時に保存bindingからMapVersion metadataとMapRootのVersion、Draft、履歴を同一Transactionで原子的に進める。MapNode／MapVersionNode／MapEdgeの構造反映はR10で接続する
- Version 0作成、Draft作成／編集／提出／確定、実Baseline Version更新にMap lifecycle Auditを必ず残し、Audit Port未設定・入力不備・append失敗を成功扱いにしない
- Draft作成時に保存した操作者identityと同一Projectの別Memberのedit／submit境界を検証し、Project Adminのconfirm権限を維持する。実際の初期解析委任identityとの接続はR9で扱う
- C0のProject作成→Version 0一件作成と、Audit／重複不能を実PostgreSQLで確認する

## 受け入れ条件

- [x] DraftがRepository、基準Commit、基準Map Versionまたは同等のServer-owned snapshotへbindingされ、クライアント任意値で差し替えられない
- [x] submit後にRepository Commit／Map Versionが進んだ古いDraftのconfirmを拒否する
- [x] confirm成功時にMapVersion metadataとMapRoot Versionが更新され、Draft状態・履歴・MapVersion変更が一つのTransactionで整合する。Node／Edge反映はR10の受入条件とする
- [x] Version 0、Draft作成／編集／提出／確定、実Baseline Version更新に必須Auditが残り、Audit失敗時はMap／Draft変更もrollbackする
- [x] 保存済みのDraft操作者bindingを別Memberがedit／submitで迂回できず、既存のProject Admin限定confirmを維持する。初期解析委任identityからのServer-derived bindingはR9の受入条件とする
- [x] C0のVersion 0が実PostgreSQLで一度だけ作成され、同時／重複作成を拒否するEvidenceがSummaryに残る
- [x] 既存のProject境界、Map VersionのRepository／Commit／Source Digest必須性、Draft自動反映禁止、stale拒否、変更履歴を回帰させない。複数RepositoryのGlobal Version進行はR11で受け入れる
- [x] 変更がWrite Scope内で、`git diff --check`が成功する

## 検証

- [x] Draft lifecycle担当者・Audit・confirm境界Unit Test
- [x] Version 0／current snapshot binding／stale confirm／MapVersion metadata反映／Audit rollbackのDB Integration Test
- [x] `npx prisma validate --schema=prisma`
- [x] `npx prisma generate --schema=prisma`
- [x] `npm run typecheck:web`
- [x] 対象ESLint
- [x] `git diff --check`

## Coordinator Review

- attempt-10のReport／Summaryと実差分を確認した。Workerは追加変更なしで担当範囲完了を報告し、TicketのWrite Scope外を変更していない。
- Coordinatorの最終Snapshotで、専用`awop_test`へMigration 13を適用したPersistence Harness 7/7、Version 0 Harness 5/5を実行し、両方とも0 failed、0 skipped、teardown終了コード0を確認した。DROP前のSchema／append-only trigger確認、`DROP SCHEMA ... CASCADE`、post-drop count 0、cleanup evidence照合も成立している。
- Server-owned binding、stale confirm拒否、confirm時のBaseline Map／Map Version原子反映、必須Map Auditとrollback、解析担当者binding、Version 0の重複／同時作成拒否をUnit／実DBIntegration Evidenceと突合した。
- `npx prisma validate`、`npx prisma generate`、`npm run typecheck:web`、対象ESLint、`git diff --check`の成功Evidenceを確認した。R4の変更は正式Write Scope内である。
- 受け入れ判定：完了。`_accept AWOP-08-04-R4`でTicketを`DONE`へ変更する。

## PR #78再レビューによるScope訂正（2026-09-04）

再レビューコメント `5108543115` を、`requirements/08-maps.md` §13.7〜13.9、§13.11〜13.12、`requirements/09-interface-and-artifacts.md` §16.4、ADR 0006へ再照合した。R4の実装で確認できるのは、Project内の現行Repository／Commit／MapRoot snapshot、stale confirm、Map lifecycle Audit、MapVersion metadata、保存済み操作者との一致である。初期解析開始時に固定した特定Repository／Runner／解析担当者のDraftへの接続、DraftのNode／Edge snapshot、Project単一MapRootとRepository別MapVersionの複数Repository進行は、このR4のEvidenceでは確認できない。以下のScope訂正が、直前の広いCoordinator Reviewに優先する。

したがって、R4の`DONE`は上記の確認済みScopeに限定する。未達の3項目は、既存R4へ黙って追加せず、正式Ticket `AWOP-08-04-R9`、`AWOP-08-04-R10`、`AWOP-08-04-R11`へ分離して追跡する。R9〜R11が完了するまで、親`AWOP-08-04`のAcceptanceは行わない。
