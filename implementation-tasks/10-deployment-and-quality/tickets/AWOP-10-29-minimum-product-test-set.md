# AWOP-10-29: Product機能保証の最小Test集合への整理

- 状態：DONE
- 優先度：P1
- 見積もり：8人日
- 対応要件：既存要件・ACの保証を維持するTest整理（新規要件なし）
- 対応AC：なし（既存Product Testの最小集合化）
- 依存：AWOP-10-19、AWOP-10-20、AWOP-10-21、AWOP-10-22、AWOP-10-23、AWOP-10-24、AWOP-10-25、AWOP-10-26、AWOP-10-27、AWOP-10-28-C1

## 目的

現行の4 Runtime RepositoryにあるTestを、製品機能を保証する最小集合へ整理する。要件・受入シナリオ・公開Contract・Security境界・否定系・競合／冪等性・復旧／Cleanup・Persistence／Migrationを検証するTestは残し、同じ入口・前提・観測結果を重複して検証するCase、Fixture／Test harness自体だけを検証するCase、製品の外部挙動に影響しない実装詳細のCaseを根拠付きで削除する。Testを追加しない。

## 最小集合の判定規則

- Product要件、正式TicketのAC、受入シナリオ、公開Contractに直接対応する保証は最低1つ残す
- Security、認証・認可、Project／Repository越境、古いVersion／Generation、否定系、Concurrency／Idempotency、Recovery／Cleanup、Migration／Table定義、外部接続制御の専用保証は、他のTestで完全に代替できない限り残す
- 同一の入口・前提・入力境界・観測結果を検証する重複だけを削除し、異なる信頼境界やPersistence／Integration観測を「似ている」だけでまとめない
- Test名・ファイル数・行数・実装の都合だけでは削除しない。分類できないCaseは残す
- Assertionを弱める、Skipを増やす、Mockへ置換する、Test対象を変更する、Product Sourceを変更することは禁止する

## 対象

- Control Plane、Runner、Protocol、Webの各子TicketでTestを全件分類する
- 削除Caseごとに、代替する保持Testまたは製品要件外／実装詳細である根拠をRepository相対Pathで記録する
- 削除後に必要なTest script／tsconfig参照だけを最小限更新する
- 各子TicketのSummaryへ保持・削除・未確認の一覧、要件／AC対応、Validation、未確認事項を記録する

## 対象外

- `requirements/`、ADR／Decision、正式Ticket規約、`.agents/coordination/`、`.agents/skills/`の変更
- Product Source、公開API、Schema、Migration、Runtimeの挙動変更
- 中央仕様RepositoryのAgent／Skill評価Test（AWOP-10-28-C0で扱う）
- すでにAWOP-10-28-C1で削除・確認したControl Planeのimport alias専用Test
- Test追加、Assertion弱体化、Skip条件の緩和、Fixtureの偽装、生成物の手動削除、Commit／Push

## 受け入れ条件

- [x] 4 Runtime RepositoryのTestを、保持・削除・未確認に分類したEvidenceがある
- [x] 削除は最小集合の判定規則を満たし、削除した保証を保持Testまたは要件外根拠で説明できる
- [x] 要件・AC・公開Contract・Security・否定系・競合／冪等性・復旧／Cleanup・Persistence／Migrationの固有保証を欠落させていない
- [x] 削除後のTest discovery、TypeScript設定、script、Fixture cleanupが壊れていない
- [x] 4子TicketのWrite Scope外に変更がなく、新規Testが追加されていない
- [x] 各子Ticketの局所ValidationとSummaryをCoordinatorが確認している
- [x] 統合Snapshotで残置Testの必要なRepository-wide回帰を確認している（既存Failureは差分外として切り分け済み）

## 検証

- [x] 子TicketごとのTest登録／ファイル差分と要件／AC対応表
- [x] 削除Test・Path・scriptの稼働中参照検索
- [x] 各Runtime Repositoryの対象typecheck／build／Test入口
- [x] 必須の否定系、Security、Concurrency、Recovery、Migration／DB条件の残置確認
- [x] 各変更PathのLintと`git diff --check`（Lint入口がないRunner／Protocolは対象外として記録）
- [x] 統合SnapshotのRepository-wide回帰（既存の成功済み検証を同じSnapshotで不必要に反復せず、差分外Failureを切り分け）

## 子チケット

| 子 | Repository | 内容 | 人日 | 状態 |
| --- | --- | --- | ---: | --- |
| [AWOP-10-29-C0](./AWOP-10-29-C0-control-plane-minimum-tests.md) | control-plane | Control Plane Testの最小保証集合整理 | 3 | DONE |
| [AWOP-10-29-C1](./AWOP-10-29-C1-runner-minimum-tests.md) | runner | Runner Testの最小保証集合整理 | 2 | DONE |
| [AWOP-10-29-C2](./AWOP-10-29-C2-protocol-minimum-tests.md) | protocol | Protocol Testの最小保証集合整理 | 1 | DONE |
| [AWOP-10-29-C3](./AWOP-10-29-C3-web-minimum-tests.md) | web | Web Testの最小保証集合整理 | 1 | DONE |

## Coordinator実行記録

- Group：AWOP-10-29
- Integration target：`main`
- Group Branch：`coordination/awop-implementation-maintainability-20260914`
- 所有者：Coordinator
- Base commit：`81615b6275ea33c0648c6dc0cabd5ddc6de171b2`
- 子Task：C0〜C3をRepository境界で非重複Dispatchする

## Coordinator受入Evidence

- C1／C2はDONEとして受入済みであり、C3はattempt-03のReport、cleanな実ワークツリー、2件の固有Web境界Test、`npm test`／build／lint／typecheck／参照確認／`git diff --check`を確認してDONEとした。
- C0のattempt-01〜10では、6 Pathの差分、Test inventory、対象Test、typecheck／build／lint／参照確認／`git diff --check`を確認した一方、専用DBゲートとaggregate validationは未完了だった。これは後続attemptの最終検証で補完した。
- C0のattempt-13／14を回収し、追加変更がないこと、6 PathがWrite Scope内であること、Test inventory（197 files／1138 registrations）、削除参照、`npm run db:validate`、typecheck、build、lint、`git diff --check`を確認した。aggregateは721 passed、8件の差分外既存AWOP-04-05日付依存Worker fixture Failure、131 skippedだった。
- Coordinator最終Gateとして、同一Snapshotの専用`awop_test`をResetし、Map Migration 4/4、Invite Adapter 3/3を成功させた。Persistenceは5件中3件成功、2件Failureだったが、Reset後の単体実行でも今回削除した末尾Case以外の既存Caseとして再現した。C0の削除対象に由来するFailureはなく、既存Failureは各所有範囲の追跡事項として切り分けた。
- C1／C2／C3は各TicketをDONEとして受入済みで、Runner 283 Unit＋31 Integration、Protocol 28、Web 2の対象Testと、各build／typecheck／参照／Scope／`git diff --check`を確認した。4 Runtime worktreeのtracked差分は各子TicketのWrite Scope内に限定され、Webにはtracked差分がない。
