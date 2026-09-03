# AWOP-08-04-R4: PR #78 Baseline Map binding・必須Audit・担当者境界修正

- 状態：BACKLOG
- 優先度：P0
- 見積もり：4人日（PRレビュー追補）
- 種別：PRレビュー追補
- 親チケット：AWOP-08-04
- 対象PR：#78
- 依存：AWOP-08-04-C0、AWOP-08-04-C1、AWOP-08-04-R3

## 目的

PR #78レビューHigh 2〜4の仕様矛盾を、`requirements/08-maps.md` §13.6〜13.9、`requirements/09-interface-and-artifacts.md` §16.4、ADR 0006、AWOP-08-04親／C0／C1の正式Acceptance Criteriaへ一致させる。Baseline Draftの保存時にServer-ownedなRepository・基準Commit・基準Map Versionを固定し、Project Adminのconfirm transactionで最新状態を再検証したうえで実Baseline Map／Map Versionへ原子的に反映する。Map lifecycleのAuditを必須・同一Transaction・fail-closedとし、Draftの編集／提出を保存時に束縛した解析担当者だけへ限定する。

## Write Scope

- `src/control-server/persistence/project-repository.ts`（Project作成時のMap Version 0作成とMap作成Auditを同一Transactionへ接続する最小修正だけ）
- `src/control-server/analysis/baseline-draft-lifecycle.ts`（解析担当者binding、必須Audit入力、Project Admin confirm境界の最小修正だけ）
- `src/control-server/persistence/baseline-draft-repository.ts`（DraftのServer-owned binding、stale再読込、実Baseline Map／Map Version反映、必須Auditの同一Transactionだけ）
- `prisma/schema.prisma`（Repository／基準Commit／基準Map Version／解析担当者bindingと実Baseline反映に必要な最小Schemaだけ）
- `prisma/migrations/00000000000013_awop_08_04_review_corrections/`（上記Schemaに対応する新規Migrationだけ）
- `tests/unit/awop-08-04-baseline-draft-lifecycle.test.ts`（担当者・Audit・confirm境界の回帰Testだけ）
- `tests/integration/awop-08-04-baseline-draft-persistence.test.ts`（stale binding、confirm時の実Baseline反映、Audit rollbackのDB回帰だけ）
- `tests/integration/awop-08-04-version0-initial-analysis.test.ts`（Version 0作成とMap作成Auditの実DB回帰だけ）
- `implementation-tasks/summaries/AWOP-08-04-R4/`（新規Summaryのみ）

`src/control-server/analysis/initial-analysis.ts`、Runner binding、既存Audit Schema／Append Storeの汎用仕様、Task-bound MapChangeSet、Map Node／Edgeの一般再設計、Analyzer本体、Runner Transport、画面／Route、`package.json`、共有tsconfig、既存R1／R2 Ticket／Summary、Ticket statusは変更しない。既存Map VersionのRepository・基準Commit・Source Digest必須性を緩めず、Version 0へダミーRepository／空Commitを入れない。Audit Portは呼出し元Transactionを使い、Audit append失敗時にDraft／Map変更がCommitされないことを保証する。contentのallowlistやRunner Transport接続は今回のScopeへ追加しない。

## 対象

- Draft作成時にProjectの現行Repository、基準Commit、MapRootの現行VersionをServer側で読み取り、Draftへ保存する。クライアント入力だけでbindingを決めない
- submit後にRepository Commitまたは基準Map Versionが進んだ場合、confirm transaction内の最新再読込でstaleを拒否する
- confirm成功時にDraftの内容と保存bindingから実Baseline Map／Map Versionを作成または更新し、MapRootのVersionと履歴を原子的に進める。Draftだけを`CONFIRMED`へ進めない
- Version 0作成、Draft作成／編集／提出／確定、実Baseline Version更新にMap lifecycle Auditを必ず残し、Audit Port未設定・入力不備・append失敗を成功扱いにしない
- Draft作成時にServer-derivedな解析担当者identityを保存し、同一Projectの別Memberが既知のDraft IDをedit／submitできない。Project Adminのconfirm権限は維持する
- C0のProject作成→Version 0一件作成と、Audit／重複不能を実PostgreSQLで確認する

## 受け入れ条件

- [ ] DraftがRepository、基準Commit、基準Map Versionまたは同等のServer-owned snapshotへbindingされ、クライアント任意値で差し替えられない
- [ ] submit後にRepository Commit／Map Versionが進んだ古いDraftのconfirmを拒否する
- [ ] confirm成功時に実Baseline Map／Map VersionとMapRoot Versionが更新され、Draft状態・履歴・Map変更が一つのTransactionで整合する
- [ ] Version 0、Draft作成／編集／提出／確定、実Baseline Version更新に必須Auditが残り、Audit失敗時はMap／Draft変更もrollbackする
- [ ] Draft作成時の解析担当者bindingを別Memberがedit／submitで迂回できず、既存のProject Admin限定confirmを維持する
- [ ] C0のVersion 0が実PostgreSQLで一度だけ作成され、同時／重複作成を拒否するEvidenceがSummaryに残る
- [ ] 既存のProject境界、Map VersionのRepository／Commit／Source Digest必須性、Draft自動反映禁止、stale拒否、変更履歴を回帰させない
- [ ] 変更がWrite Scope内で、`git diff --check`が成功する

## 検証

- [ ] Draft lifecycle担当者・Audit・confirm境界Unit Test
- [ ] Version 0／Draft binding／stale confirm／実Baseline反映／Audit rollbackのDB Integration Test
- [ ] `npx prisma validate --schema=prisma`
- [ ] `npx prisma generate --schema=prisma`
- [ ] `npm run typecheck:web`
- [ ] 対象ESLint
- [ ] `git diff --check`
