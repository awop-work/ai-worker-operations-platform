# AWOP-04-08-D1: Validation・Evaluator・Verified Impact結合

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：`requirements/04-workflow.md` 7.6〜7.7、7.9
- 対応AC：AC-13、AC-14
- 親チケット：AWOP-04-08
- 依存：AWOP-04-08-D0、AWOP-04-06、AWOP-04-07、領域08のVerified Impact契約
- 所有Repository：`awop-control-plane`

## Write Scope

- `src/control-server/workflow/verification-snapshot/`（Validation、Evaluator、Verified Impact参照を一つのSnapshotへ結ぶD1処理と一致判定。D0のSnapshot Identity Contractは変更しない）
- `src/control-server/persistence/verification-snapshot-repository.ts`（新規。D1に必要な参照IDの永続化だけ）
- `prisma/models/verification-snapshot.prisma`
- `prisma/migrations/00000000000037_awop_04_08_d1_verification_snapshot/migration.sql`（AWOP-04-08-D1専用の加算Migration。Snapshot参照を保存する最小Schemaだけ）
- `tsconfig.control-plane-tests.json`（D1 Integration TestをTest Typecheck／Compiled targetへ含める）
- `tests/unit/awop-04-08-d1-validation-evaluation-impact-snapshot.test.ts`
- `tests/integration/awop-04-08-d1-validation-evaluation-impact-snapshot.test.ts`（専用DBを使うWorkflow Integration）

既存のValidation Result、Evaluator、Task Impact実装、D0のIdentity Contract、API／UI、他Ticket、共通Schema／設定は変更しない。ValidationとEvaluatorの合格対象、Execution、Contract Version、Verified Impact Versionが一致することだけを扱い、汎用Snapshot Storeや別機能を追加しない。

## 目的

VerifierとEvaluatorの結果、Verified Impactを同一Snapshotへ固定し、全対象が一致した場合だけ有効化する。

## 対象

- [x] Validation結果をSnapshotへ関連付ける
- [x] Evaluator結果を同一Snapshotへ関連付ける
- [x] Verified Impact Versionを固定する
- [x] 双方の合格対象一致を検証する

## 受け入れ条件

- [x] VerifierとEvaluatorが同じ対象へ合格した場合だけ有効になる
- [x] SnapshotからValidationとVerified Impactを追跡できる
- [x] 異なるExecution／Contract結果を混ぜない

## 検証

- [x] D1 Integration Testを含むControl Plane Test Typecheck／Compile
- [x] DB／Workflow Integration Test

## Coordinator開始確認（2026-09-16）

D0は受入済み。AWOP-04-06とAWOP-04-07は親TicketがDONEで、Runtime PR #37／#38はcontrol-plane mainへ統合済み。Verified Impact契約は既存のAWOP-08-06 DONE成果としてcontrol-plane mainに存在する。必須のDB／Workflow Integration Test用に`awop-local-postgres`がhealthyで、WorkerはIDLE。D1の依存とGateが成立しているためREADYへ進める。

attempt-01はCodex起動前に`local-test-db`の安全な接続元がCoordinator環境にないためblockedとなり、変更Pathはない。回収後もTicketは`IN_PROGRESS`を維持する。専用Containerのhealth、loopback bind、`awop_dev`／`awop_test`の分離を確認済みであり、接続値を出力せず一時Environmentへ設定して同じTicketをretryする。

attempt-02を2026-09-16にworker-1へ`local-test-db`／`control-plane`でDispatchした。CoordinatorのDispatch Processへ接続値を一時注入したが、Worker Host Environmentからは利用できなかった。接続値は表示・保存していない。

attempt-02はWorker Environment Profileが`local-test-db`の接続元を利用可能または安全と判定できず、Codex起動前にblockedとなった。変更Pathはない。回収済みであり、Ticketは`IN_PROGRESS`を維持する。

attempt-03を2026-09-16にworker-1へ`none`／`control-plane`でDispatchし、Worker実装とDB非依存の検証は完了、Reportを回収した。受入確認で、直下に置かれたD1 Integration Testが`tsconfig.control-plane-tests.json`のinclude対象外で、Build outputにも含まれないことを確認。TestをTypecheck／Compiled targetへ含めて再検証する。Coordinatorは専用`awop_test`にMigration 37を適用済み。DB／Workflow Integration Testは修正後に実行する。

attempt-04を2026-09-16にworker-1へ`none`／`control-plane`でDispatchし、回収した。Test Typecheck／Compiled target、D1 Unit Test 6/6、Coordinator実行の専用`awop_test` DB／Workflow Integration 1/1は成功した。

受入レビューで、正規の`validateValidationResult`／`validateEvaluatorResult`が拒否するidentity-onlyのPASS入力をD1 Bindingがfallbackで受け入れ、Snapshotを`ACTIVE`にすることを再現した。正式なValidation／Evaluator合否を欠く入力で有効化できるため、受入を保留。修正条件を返し、attempt-05を2026-09-16にworker-1へ`none`／`control-plane`でDispatchした。Ticketは`IN_PROGRESS`。

attempt-05を2026-09-16に回収。Test Typecheck／Compiled target、D1 Unit Test 8/8、Coordinator実行の専用`awop_test` DB／Workflow Integration 1/1は成功した。受入レビューで、reference-onlyの`referenceVersion`／`referenceKind`は呼出側が偽装可能であり、手作りのValidation／Evaluator PASS参照だけからBindingが`ACTIVE`を返すことを再現。Repositoryのcreate入力も同じBinding Validatorを使うため、正規Validatorを通さずSnapshotを保存できる。DB Rowの信頼済み復元と呼出側のcreate／activate入力検証を分離するよう修正依頼し、Ticketは`IN_PROGRESS`を維持する。

attempt-06を2026-09-16にworker-1へ`none`／`control-plane`でDispatchした。reference-only契約による偽装入力をcreate／activateで拒否し、DB Rowの信頼済み復元を保つ。

## Coordinator受入記録（2026-09-16）

Worker attempt-06の実差分はD1のBinding、Repository、Unit／Integration Testに限定され、Ticket Write Scope内。Validation／Evaluatorは正規Contract Validatorを通り、非PASS、欠落情報、Execution／Contract／対象不一致を拒否する。Bindingの信頼済み再利用はWeakSetで発行済みの不変Objectに限定され、参照Fieldを複製した呼出側入力は拒否される。RepositoryはProject Scopeを検査してResult IDとVerified Impact Versionだけを保存し、DB Row読込後の再利用をIntegrationで確認した。

Validation Evidence：`npm run typecheck:control-plane-tests`、`npm run build:control-plane-tests:compiled`成功。Compiled D1 Unit Test 9/9成功。Coordinatorがhealthy・loopback-onlyの専用`awop_test`でD1 DB／Workflow Integration Test 1/1（非Skip）を実行し、作成・読込・信頼済みReplay・複製参照のcreate／activate拒否と参照IDのみの保存を確認。`npm run db:validate`、`npm run db:generate`、対象ESLint、`git diff --check`はattempt-06 Reportで成功を確認。Coordinatorの追加負例で別Task Contract Versionを拒否することも確認。AC-13／AC-14とTicket Gateを満たしたためD1を受入する。
