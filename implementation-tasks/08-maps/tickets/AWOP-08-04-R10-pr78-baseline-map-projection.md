# AWOP-08-04-R10: PR #78 構造化Baseline DraftのMap反映

- 状態：DONE
- 優先度：P0
- 見積もり：4人日（PR再レビュー追補）
- 種別：PRレビュー追補
- 対応要件：`requirements/08-maps.md` §13.4、§13.8〜13.12、`requirements/09-interface-and-artifacts.md` §16.4、ADR 0006
- 対応AC：AWOP-08-04親TicketのAC-09
- 親チケット：AWOP-08-04
- 対象PR：#78
- 依存：AWOP-08-04-R9

## 目的

Baseline Draftの構造化されたFile／Node／Edge提案を、Project内で安定したMapNodeとMapVersionNode／MapEdge snapshotへ変換し、Draft、MapVersion、MapRoot、履歴、Auditと同じconfirm Transactionで確定する。Draftを`CONFIRMED`にするだけでMapVersion metadataだけを進める状態をなくす。

## Group実装境界

Group ID、Integration target、Group BranchはR9と同じ`AWOP-08-04-PR78-FOLLOWUP`／`main`／PR #78専用Branchとする。R9受入後にのみDispatchし、R11と同時に同じ永続化ファイルを変更しない。

## Write Scope

- `src/control-server/analysis/baseline-draft-lifecycle.ts`
- `src/control-server/persistence/baseline-draft-repository.ts`
- `src/control-server/analysis/baseline-map-draft.ts`（既存契約を再利用できない場合の狭い構造化contractのみ）
- `prisma/schema.prisma`（既存Map schemaで表現できない最小変更が必要な場合のみ）
- `prisma/migrations/00000000000015_awop_08_04_baseline_projection/migration.sql`（Schema変更が必要な場合のみ）
- `tests/unit/awop-08-04-baseline-draft-lifecycle.test.ts`
- `tests/integration/awop-08-04-baseline-draft-persistence.test.ts`
- `implementation-tasks/summaries/tickets/08-maps/AWOP-08-04-R10/`（新規Summaryのみ）

R9のbinding契約、R11の複数Repository Version semantics、`src/local-runner/**`、Task-bound MapChangeSetの既存契約、画面／Route、既存Migration、`package.json`、既存Summary、Ticket状態、`EXECUTION_ORDER.md`は変更しない。R9受入前に着手しない。

## 対象

- [x] Baseline Draft contentを任意JSONのままMap適用しない。既存`MapChangeSetDraft`／Map constraintを再利用するか、同等のallowlist済みBaseline Draft contractを固定し、Node／Edge／表示名／責務／親／状態を検証する
- [x] confirmの同一Serializable Transactionで、Canonical MapNodeをidentity keyで再利用または作成し、新MapVersionへMapVersionNode snapshotとMapEdgeを作成する。Project越境、membership欠落、自己Edge、親／統合先不整合を拒否する
- [x] Draft、Draft history、MapVersion、MapRoot、MapNode／MapVersionNode／MapEdge、必要なAuditを一つの成功／rollback境界で整合させる
- [x] 旧MapVersion／旧snapshotを上書きせず、同じ意味のNodeの内部IDをVersion間で維持する。Evidence参照は既存Relational FK／Task必須制約を緩めない

## 対象外

- 初期解析開始とDraftへのRepository／担当者binding（R9）
- 複数RepositoryのProject-global Version carry-forward（R11）
- Runner Transport／API接続、Analyzer本体、画面／Route、source/raw fieldのIngress追加
- Taskless Evidenceを新設するための既存Evidence schema緩和

## 受け入れ条件

- [x] File／Node 2件以上とNode間Edgeを含む構造化Draftをconfirmすると、新MapVersionから同じidentity、displayName／responsibility、親、relation、statusをDB queryで取得できる
- [x] Canonical MapNodeは同じProject／Map kind／identity keyで重複作成されず、Versionごとの表示・所属はMapVersionNode snapshotで保持される
- [x] 構造不正、Project／Version越境、未知フィールド、任意displayNameだけの旧JSON、Node／Edge参照欠落を副作用なしで拒否する
- [x] MapNode／MapVersionNode／MapEdgeまたはAudit appendの失敗時にDraft、History、MapVersion、MapRootをcommitしないDB rollback Evidenceがある
- [x] 既存のstale確認、Project Admin限定confirm、Draft自動反映禁止、R9 binding、`git diff --check`を回帰させない

## 検証

- [x] 構造化Draft contract／Map applyのFocused Unit Test
- [x] 専用loopback PostgreSQL `awop_test`でFile／Node／Edgeのconfirm後query、Node identity再利用、Project境界、invalid／rollbackを確認する
- [x] `npx prisma validate --schema=prisma`
- [x] `npx prisma generate --schema=prisma`
- [x] 対象Typecheck、対象Lint、`git diff --check`

## 実装メモ

既存のMapNode、MapVersionNode、MapEdge、Map constraint、Audit Portを再利用する。Map全体をJSON一列へ保存する方式、Node／Edge IDをclientから信頼する方式、Evidence IDをJSON配列へ詰める方式は採用しない。初期解析EvidenceにTaskが必要な場合はADR 0006の契約を守り、未定義のTask自動生成を追加せずCoordinatorへ返す。

## Coordinator受入記録

- 2026-09-04: attempt-03の`completed` Reportを確認し、`_collect AWOP-08-04-R10`を実行した。
- 実差分はR10のWrite Scope内。構造化Draft parser、canonical MapNode再利用、MapVersionNode／MapEdge投影、同一Transaction rollback、Focused Unit／fake Integration、対象Typecheck／Prisma／Lint／Build、`git diff --check`の成功を確認した。
- Coordinatorが専用`awop_test`の一時SchemaでR10 Integrationを実行し、実DBのDraft／MapVersion／MapRoot、File／Node／Edge query、identity再利用、stale／invalid／rollbackを13件すべて成功確認した。
- Repository全体Full Check、PR CI、main統合後の親AC-09確認はIntegration Gate／PR CIへ委譲する。
