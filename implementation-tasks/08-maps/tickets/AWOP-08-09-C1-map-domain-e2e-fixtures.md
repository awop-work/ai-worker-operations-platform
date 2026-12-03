# AWOP-08-09-C1: Map領域内E2EとDemo fixture

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：[08 MapとRepository解析](../../../requirements/08-maps.md) 節13.5、13.9
- 対応AC：AC-09、AC-12
- 親チケット：AWOP-08-09
- 依存：AWOP-08-09-C0
- 所有Repository：`awop-control-plane`

## 目的

TypeScript、Next.js、Prisma fixtureで初期解析からTask Impact、Conflict入力、Remote統合後増分更新までを領域内E2Eで検証する。

## 対象

- [x] Demo Repository fixtureを用意する
- [x] 初期解析→Task Impact→増分更新を通す
- [x] Map更新結果をDONE判定用契約へ返す
- [x] stale Version／再提出を試験する

## 受け入れ条件

- [x] 一連のMap lifecycleがDemo fixtureで通る
- [x] Baseline更新前にDONE成功を返さない
- [x] Human Gate lifecycleを再実装しない

## 検証

- [x] Map領域内E2E

## Write Scope

- `tests/integration/awop-08-09-c1-map-domain-e2e.test.ts`（Demo Repositoryの初期解析、Task Impact、Conflict入力、Remote統合後増分更新、stale／再提出、Baseline更新前DONE拒否を通す領域内E2E）
- `tests/integration/awop-08-09-c1-map-domain/`（上記E2E専用の合成Repository／DB fixtureと局所assertionだけ）
- `implementation-tasks/summaries/tickets/08-maps/AWOP-08-09-C1/`（担当Workerが本Ticket用に新規作成するSummaryだけ）

既存のMap／Analyzer／Task Impact／Human Gate実装、Schema／Migration、API／UI、共有設定、無関係なTestは変更しない。既存ContractだけでE2Eを構成できない場合は実装を広げず、`partial` Reportで不足する境界を返す。

## Coordinator開始ゲート（2026-09-15）

- 依存する`AWOP-08-09-C0`は、対象Unit 7件、対象Validation、専用`awop_test` Integration 1/1を確認して`DONE`へ受入済みである。
- 親の先行依存であるAWOP-08-07、AWOP-08-08、AWOP-07-07も正式Ticket上`DONE`であり、C1のMap lifecycle／Human Gate再実装禁止境界を確認した。
- C1はControl Plane所有の合成fixture／領域内E2Eに限定し、親のDemo三回連続・公開判定E2Eと既存Domain実装の変更は行わない。

## Coordinatorレビュー（2026-09-15）

- Worker-2のattempt-01 Reportを確認し、`_collect AWOP-08-09-C1`を実行した。変更はWrite Scope内のE2E本体と専用fixtureの2ファイルに限定され、ESLint、`db:validate`、file-size check、対象TypeScriptの読込確認、`git diff --check`は通過している。
- 初期解析、Draft ingress、Conflict入力、stale version拒否、Human Gate再提出、増分整合性、Baseline／DONE境界のassertionは実装されている。既存のMap Change Approvalは副作用を持たないため、許可された既存apply境界外で新しいMapVersionを永続化する変更は行われていない。
- Worker実行時は`RUN_DATABASE_INTEGRATION`が無効で、専用`awop_test`を使うMap領域内E2Eがskipされた。これは外部／前提 blockerではなく、受入れに必要な未確認事項であるため、Ticketは`IN_PROGRESS`を維持する。Coordinatorが専用`awop_test`を有効化した同一SnapshotでMap領域内E2Eを実行し、結果を確認する。
- `typecheck:control-plane-tests`の失敗は既存かつScope外の`conflict-review-trigger.ts`のTS2554のみで、今回の変更起因とは認めない。
- Coordinator専用`awop_test`ゲートでは、初期Draft ingressが`MAP_VERSION_CONFLICT`で1件失敗した。Fixtureの初期解析対象となるCheckout済み`main`がRemote変更コミットまで進んでいる一方、DBのCurrent Map VersionとTask RepositoryはBaselineコミットを指しているため、`baseCommitSha`契約が一致しない。これは専用Fixture内の修正対象であり、既存Domain実装を変更する根拠にはならない。
- Worker-2へ、Remoteコミットを別refに保持してDemo Repositoryの`main`をBaselineに戻すFixture修正、専用`awop_test`を有効化した同一E2Eの再実行、既存のScope／Validationの再確認を依頼する。受入れは再実行成功まで保留する。

## Coordinator再レビュー（2026-09-15）

- Worker-1のattempt-02 Reportを確認し、`_collect AWOP-08-09-C1`を実行した。FixtureはRemote統合コミットを別refに保持し、checkout済み`main`をBaselineへ戻す修正になっており、対象2ファイル、fixture Git-state assertion、ESLint、`db:validate`、file-size check、`git diff --check`を確認した。
- Worker Hostでは専用PostgreSQLへ接続できず、`RUN_DATABASE_INTEGRATION=1`のE2Eは接続前に終了している。Coordinator環境では専用`awop_test`が利用可能なため、Ticketを`IN_PROGRESS`のまま維持し、Coordinator側でDB reset後に同じE2Eを再実行する。
- Coordinator側の再実行では初期Draft ingressを通過したが、stale拒否assertionで`MAP_CONSTRAINT_VIOLATION`（`repository`）となった。E2Eの`mapVersion()` helperが既存の`MapVersionInput`に必須のRepository参照を含めず、stale競合判定へ到達していないためである。Fixture／E2Eの入力を既存Contractへ合わせ、専用`awop_test`ゲートを再実行するよう追加修正を依頼する。Ticketは`IN_PROGRESS`を維持する。

## Coordinator追加レビュー（2026-09-15）

- Worker-1のattempt-03 Reportを確認し、`_collect AWOP-08-09-C1`を実行した。`mapVersion()` helperへ既存Contract必須のRepository参照が追加され、前回のstale入力不備は解消されている。変更はE2E本体と専用fixtureの2ファイルに限定され、対象ESLint、`db:validate`、`db:generate`、対象TypeScript compile、skip状態の対象E2E、`git diff --check`を確認した。
- Worker Hostでは専用`awop_test`への接続ができず、統合E2Eは未完了である。Coordinator側の専用DBゲートでstale競合以降のConflict、Human Gate再提出、増分整合性、Baseline／DONE境界を実行し、成功した場合のみ受入れ判断へ進む。既存Scope外の`conflict-review-trigger.ts` TS2554は引き続き既知のValidation例外として扱う。
- Coordinatorが専用`awop_test`をリセットしてattempt-03のE2Eを再実行したところ、初期Draft ingressとstale Version拒否は通過したが、Conflict入力のassertionで期待`CONFLICT`に対し実際は`NEEDS_REVIEW`となった。既存Contractでは同一内容の`WRITE`／`MODIFY` semantic stateは互換書込みとして`NEEDS_REVIEW`になるため、現Fixtureの2つのTask Impactは競合入力になっていない。これは外部／前提 blockerではなく対象E2Eの入力不備であるため、Ticketは`IN_PROGRESS`を維持する。
- Worker-1へ、対象E2E内で2つのImpactが既存Contract上の実際の競合（不整合なsemantic state、または同一physical nodeの`READ`／`WRITE`など）になるようfixture／assertionを修正し、初期解析、stale拒否、Conflict、Human Gate再提出、増分整合性、Baseline／DONE境界を専用`awop_test`で再確認できる形にするよう依頼する。既存Map実装やWrite Scope外は変更しない。
- Worker-1のattempt-04 Reportを確認し、`_collect AWOP-08-09-C1`を実行した。変更はWrite Scope内のE2E本体と専用fixtureの2ファイルに限定され、対象TypeScript compile、統合無効時の対象E2E、同一MapNodeの`READ`／`WRITE` Conflict probe、ESLint、DB validate／generate、file-size check、`git diff --check`は通過している。Worker Hostでは専用`awop_test`接続が失敗し、統合E2Eは未完了のためpartial収集とした。Coordinator側で専用DBをリセットし、初期解析、stale、Conflict、Human Gate再提出、増分整合性、Baseline／DONE境界を再実行する。既知のScope外`conflict-review-trigger.ts` TS2554はValidation例外として保持する。
- CoordinatorがWorker生成の対象専用コンパイルE2Eを専用`awop_test`で再実行したところ、初期解析、Draft ingress、stale拒否、同一MapNodeの`READ`／`WRITE` Conflictは通過したが、Task Impactの初期読込assertionで`undefined`となった。既存`PrismaTaskImpactWorkflowRepository.read`は検証Evidenceが未付与の`PLANNED` Impactを返さないContractであり、E2Eがその`read`結果へ`PLANNED`を期待している入力／assertion不一致である。製品実装の変更根拠ではないため、Ticketは`IN_PROGRESS`を維持する。
- Worker-1へ、対象E2E内の初期`PLANNED`確認を既存Contractに合わせ、fixtureの直接DB確認または`verifyTaskImpact`の前提検証など対象Write Scope内の局所assertionへ置き換え、Baseline後の検証済み`read`確認は保持して、専用`awop_test`ゲートを再実行するよう依頼する。既存Map／Task Impact実装とWrite Scope外は変更しない。
- Worker-1のattempt-05 Reportを確認し、`_collect AWOP-08-09-C1`を実行した。初期`PLANNED`確認は既存Repository Contractに合わせた直接Prisma確認へ修正され、Baseline後の検証済み`read` assertionは保持されている。変更はE2E本体の1ファイルだけで、対象TypeScript compile、ESLint、統合無効時の対象E2E、DB validate／generate、file-size check、`git diff --check`は通過している。Worker Hostでは専用`awop_test` E2Eを実行できないためpartial収集とし、Coordinator側で専用DBゲートを再実行する。既知のScope外`conflict-review-trigger.ts` TS2554はValidation例外として保持する。
- Coordinatorがattempt-05の対象E2Eを専用`awop_test`で再実行したところ、初期解析、Draft ingress、stale拒否、同一MapNodeの`READ`／`WRITE` Conflict、初期`PLANNED`の直接DB確認は通過したが、`verifyTaskImpact`で`TASK_IMPACT_WORKFLOW_INPUT_INVALID`となった。既存Task Impact Contractの`MapVersionReference`は許可された参照項目だけを受け付ける一方、E2Eの`impact()`がChange Set／Approval用の`baseCommitSha`、`repository`、`version`を含むMapVersion objectをそのまま渡しているため、strict parserで拒否されている。これは対象E2EのContract入力不一致であり、製品実装の変更根拠ではないため、Ticketは`IN_PROGRESS`を維持する。
- Worker-1へ、Task Impact用MapVersion参照を既存Contractの許可項目へ分離または不要項目を除去し、Change Set／Approval用のMapVersion入力は壊さない対象E2E内の局所修正を依頼する。対象静的検証を再実行し、専用`awop_test`ゲートはCoordinator側で再実行する。既存Map／Task Impact実装とWrite Scope外は変更しない。
- Worker-1のattempt-06 Reportを確認し、`_collect AWOP-08-09-C1`を実行した。Task Impact用MapVersion参照が既存Contractの許可項目だけに分離され、Change Set／Approval用入力は維持されている。変更はE2E本体の1ファイルに限定され、対象TypeScript compile、統合無効時の対象E2E、Task Impact関連Unit 9件、ESLint、DB validate／generate、file-size check、`git diff --check`は通過している。Worker Hostでは専用`awop_test` E2Eを実行できないためpartial収集とし、Coordinator側で専用DBゲートを再実行する。既知のScope外`conflict-review-trigger.ts` TS2554はValidation例外として保持する。

## Coordinator受入前確認（2026-09-15）

- attempt-06のReportと実差分を確認した。変更はWrite Scope内の`tests/integration/awop-08-09-c1-map-domain-e2e.test.ts`と専用fixtureの2ファイルだけで、製品実装、Schema／Migration、API／UI、共有設定、無関係なTestの変更はない。
- Workerの対象TypeScript compile、対象ESLint、Task Impact関連Unit 9件、統合無効時の対象E2E（intentional skip 1件）、`db:validate`、`db:generate`、file-size check、`git diff --check`を確認した。全体`typecheck:control-plane-tests`の失敗は既知かつScope外の`conflict-review-trigger.ts:101` TS2554だけである。
- Coordinatorが専用`awop_test`をリセットし、対象コンパイルE2Eを統合有効で`1 passed / 0 failed / 0 skipped`として確認した。初期解析、Draft ingress、stale Version拒否、同一MapNodeの`READ`／`WRITE` Conflict、初期`PLANNED`永続化、`VERIFIED` Task Impact、Remote統合後の増分解析、整合性判定、Approval Required、既存Human GateのRETURN／RESUBMIT／APPROVE、Baseline適用、Baseline後の`read`、AUTO_APPLY境界を確認した。Human Gate lifecycleは既存Domain関数を利用し、再実装していない。
- Coordinator側の専用DB E2Eは成功し、対象、AC、ValidationのEvidenceを確認できた。ただしRuntime上のattempt-06 Reportは`partial`であり、`_accept`は`outcome=completed`を要求するため受入判定を保留する。Workerの最終確認attemptでcompleted Reportを回収した後に受入する。親`AWOP-08-09`は引き続き`IN_PROGRESS`とする。
- Coordinator所有の専用`awop_test`ゲートは`1 passed / 0 failed / 0 skipped`で完了しており、WorkerへはDBを再実行させず、実差分・Write Scope・対象静的検証の最終確認だけを依頼する。担当範囲に追加変更がないことを確認したcompleted Reportを回収した後、C1を受入する。

- attempt-07のcompleted Reportを確認し、`_collect AWOP-08-09-C1`を実行した。最終差分はE2E本体と専用fixtureの2ファイルに限定され、追加変更はなく、製品実装およびWrite Scope外の変更はない。
- attempt-07の対象TypeScript compile、対象ESLint、Task Impact／Map関連Unit 21件、統合無効時の対象E2E（intentional skip 1件）、`git diff --check`、対象whitespace checkを確認した。専用DB E2EはCoordinator所有のためWorkerでは再実行していない。
- Coordinator側で同じ最終Snapshotの専用`awop_test` E2Eを`1 passed / 0 failed / 0 skipped`として確認済みであり、初期解析、Draft ingress、stale拒否、同一MapNodeの`READ`／`WRITE` Conflict、Task Impact、Remote統合後の増分解析、Approval／Human Gate、Baseline適用、Baseline前DONE拒否、Baseline後`read`、AUTO_APPLY境界を検証した。Human Gate lifecycleは既存Domain関数を利用している。
- C1の全対象、受け入れ条件、Validation Evidence、Write Scopeを最終確認し、`AWOP-08-09-C1`を受入可能と判定した。`conflict-review-trigger.ts:101`の既存Scope外TS2554は今回変更起因ではない既知のValidation例外として記録を維持する。
