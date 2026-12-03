# AWOP-09-10-C0: Audit Event Schema・Append-only Store

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 16.4、[13](../../../requirements/13-decisions.md) B-04
- 対応AC：AC-10、AC-13、AC-18、AC-20、AC-21
- 親チケット：AWOP-09-10
- 依存：AWOP-13-07、AWOP-13-15、AWOP-02-07-D0

## 目的

重要な状態変更と外部書き込みを共通Schemaで追記保存し、通常の更新APIから変更できないAudit Storeを作る。

## Start Gateと契約所有

- Project Scopeの開始依存は、親`AWOP-02-07`の完了ではなく、受入済みの`AWOP-02-07-D0` Project Scope契約とする。`AWOP-02-07-D2`／`D3`はC0の開始条件にしない。
- C0は共通Audit Event Schema、追記専用Store、型付きAppend契約を所有する。Domainは狭いAppend Portを注入し、Audit Tableへ直接Insertしない。
- Invite AuditはSubject `INVITE`と、Event `INVITE_ISSUED`、`INVITE_REISSUED`、`INVITE_ACCEPTED`、`INVITE_DECLINED`、`INVITE_REVOKED`、`INVITE_EXPIRED`を使う。既存の`OTHER`への意味付けで代用しない。
- Invite lifecycle側は、Project、Actor、Invite ID、上記の有限Event、Outcome、Secretを含まない安全なMetadataだけを渡す狭いAppend Portを利用する。Sequence割当、永続化、検索はC0／C1側の責務とする。

## Write Scope

- `src/control-server/audit/audit-event-contract.ts`
- `src/control-server/persistence/audit-event-store.ts`
- `prisma/migrations/00000000000010_awop_09_10_audit_append_only/migration.sql`
- `tests/unit/audit-event-contract.test.ts`
- `tests/unit/audit-event-store.test.ts`
- `tests/integration/awop-09-10-audit-event-store.test.ts`
- `tsconfig.awop-09-10.json`
- `tsconfig.repository-remaining.json`のAWOP-09-10 Source／Unit Test登録部分だけ
- `package.json`の本Attemptで追加済みのAWOP-09-10専用scriptを除去し、開始前Snapshotへ戻す変更だけ
- `implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-10-C0/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

既存`AuditEvent` Prisma Model、適用済みMigration、Domain業務処理、Invite Repository／Lifecycle、検索／表示API、共有Repository全体のTypeScript登録は変更しない。Ticket番号に依存するnpm scriptを追加しない。`package.json`は本Attemptで追加済みの専用script除去以外に変更しない。Migrationは現行最新の`00000000000009_remove_work_area_capability`に続く前方追加とし、既存Migrationを変更しない。

## 対象

- [x] Event ID、Project、Actor、Subject、Task、Execution、Operation、結果、時刻を共通Schemaとして定義する
- [x] PostgreSQLの追記Tableと必要なIndexを定義する
- [x] Audit Eventのappend操作を実装する
- [x] 共通の型付きAppend契約と、Invite用の狭いAppend Portを定義する
- [x] Inviteの承認済みSubject／Event分類をSchemaとStore入力境界に反映する
- [x] 通常の更新／削除APIからAudit Eventを変更できない境界を作る
- [x] Secret、Token、Raw Payloadを記録しない入力制約を定義する
- [x] Project Scopeを必須Fieldとして保存する
- [x] B-04のArtifact lifecycle（予定化、解除、成功、失敗、再試行）を表すAudit Eventを追記専用で保存する
- [x] 添付本体削除後のArtifact MetadataとAudit EventをProject存続中保持する

## 対象外

- 各Domainからの必須Event接続
- 検索・詳細表示API
- 汎用BI基盤、B-04のProject削除時Policyの変更、B-07 Revision 1で承認済みの外部Provider選択の変更・追加
- B-07承認を根拠にした契約、購入、Account／Resource作成、Credential発行、Data Upload、外部設定変更、削除

## 受け入れ条件

- [x] 共通SchemaでAudit Eventを追記保存できる
- [x] Audit Eventを通常の更新APIで上書き・削除できない
- [x] Project ScopeなしのEventを保存できない
- [x] Secret、Token、Raw PayloadをAudit本文へ記録しない
- [x] B-04 lifecycle Eventを自動削除せず、削除後Metadataの必須項目を保持する
- [x] Inviteの6 Eventを`INVITE`に追記でき、未知分類とInviteへの`OTHER`代用を拒否する
- [x] Domainは狭いAppend Port経由で同一Transactionに合成でき、Storeが独立Transactionを暗黙に開始しない

## 検証

- [x] Schema契約Test
- [x] Append-only Integration Test
- [x] 更新／削除、Project欠落、Secret／Raw Payloadの否定Test
- [x] B-04 lifecycle Eventと削除後Metadata保持のSchema／Append-only Test
- [x] Invite Subject／6 Event、未知分類、`OTHER`代用、Transaction Rollbackの契約／否定Test
- [x] `npm run db:validate`
- [x] `npx tsc -p tsconfig.awop-09-10.json --noEmit`
- [x] `npx tsc -p tsconfig.awop-09-10.json`後、対象compiled Unit Testだけを直接実行
- [x] 専用Test DatabaseへのForward Migration適用と対象Integration Test
- [x] 対象Source／TestのESLint
- [x] `git diff --check`

## 実装メモ

初期リリースはPostgreSQLの追記Tableと必要なIndexに限定する。Event Busや分析基盤を追加せず、C1が各DomainのEventと検索を接続する。C0ではInviteの分類とAppend Portを契約として提供するが、Invite lifecycle自体は`AWOP-02-05-D1`が所有する。B-04のProject存続中保持をStoreの削除境界に反映する。B-07 Revision 1で外部Backup ProviderはAmazon S3 Standard東京（Region code `ap-northeast-1`）として選択済みだが、C0は外部操作を実行せず、選択条件の参照とAudit Storeの契約に限る。契約、Bucket／Resource作成、IAM・Credential発行、Backup Data Upload、外部設定変更は、対象Resource、送信Data、費用、副作用を示した個別明示承認後にだけ行う。

## Coordinator Review

- Worker Hostの`local-test-db` attempt-02は、既存Worker Hostプロセスへ`TEST_DATABASE_URL`が引き渡されていないため`blocked`となった。これは実行環境の受け渡し不備であり、Ticketの業務依存Blockerとは判定しない。Ticketは`IN_PROGRESS`のまま保持する。
- Docker上の専用`awop_test`へCoordinator側でForward Migrationを適用し、C0のcompiled Integration Testを`RUN_DATABASE_INTEGRATION=1`で実行した結果、6件すべて成功、失敗・skipなしだった。Credential値は保存・記録していない。
- Worker attempt-03は`completed`でCLOSED。差分・AC・局所Validation、および専用`awop_test`の6件非Skip成功をCoordinatorが再確認した。
- 2026-08-31 UTC：C0の全対象・AC・検証Evidenceを確認し、専用DBのMigration、Append、Rollback、同時Sequence、更新／削除拒否、Invite分類、非開示境界を受入済みと判定した。未解決Blockerはない。
- 2026-08-31 UTC：PR #53レビューで、専用tsconfigのSource／Unit Testが通常Repository build／test入口から外れている指摘を受領した。専用Testを通常の`repository-remaining` compiled discoveryへ登録するFollow-upとして再開する。併せて、未確認のAC／Validation checkboxと親Ticket表の状態は受入Evidenceに基づき整合させる。
