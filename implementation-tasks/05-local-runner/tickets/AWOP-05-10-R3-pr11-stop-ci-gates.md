# AWOP-05-10-R3: PR #11 停止猶予・F1／F8 CI修正

- 状態：DONE
- 優先度：P0
- 見積もり：2人日（PR #11レビュー追補）
- 種別：受け入れレビュー追補
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.2、8.4、8.6、[13 決定事項](../../../requirements/13-decisions.md) B-08
- 対応AC：AC-08、AC-17、20.1共通安全確認
- 親チケット：AWOP-05-10
- 対象Ticket：AWOP-05-10-F1、AWOP-05-10-F8
- 依存：AWOP-05-10-F1、AWOP-05-10-F8
- 対象PR：awop-control-plane #11
- 対象Review：pullrequestreview-5185827464
- Group：AWOP-05-10-fixture
- Integration target：Control Plane Repositoryの`main`
- Group Branch／PR Head Branch：`coordination/awop-05-10-fixture`
- Review Base：`49158f5f0e3d8d03dec172f3f75f8b3f32016186`
- Review Head：`214338bd6a436e3a98bf8c65865957dfc288d868`

## 目的

PR #11レビューで確認された、Checkpoint保存後に停止完了期限が解除されるFixture不備を解消する。また、F1の4 Testを通常のcompiled targetへ含め、F8のPlatform非依存な状態判定・否定系をmacOS実時間測定から分離して必須CIで実行する。

## レビュー判定

- 停止猶予指摘は必須修正。要件8.4は停止開始後30秒以内にCheckpoint保存と正常停止の両方を試み、未停止process groupを強制終了する。Review HeadはCheckpoint保存後の期限超過を強制停止せず、`completeStop()`にも期限再検査がない。
- CI指摘は必須修正。F1は30秒／60秒／停止開始後30秒の注入Clock検証を要求し、F8は専用Testが既存compiled targetとGroup test runnerの対象になることを要求する。Review HeadではF1 Testがcompile対象外で、F8の状態判定・否定系がmacOS限定Test内にあるためUbuntu CIで全skipとなる。
- macOS System Clockによる30秒実測をUbuntu CIで代替する要求ではない。実時間測定は承認済みmacOS Gateに残し、Platform非依存の判定・否定系だけを通常CIへ接続する。

## Write Scope

- `tests/fixtures/awop-05-10-control-server/index.ts`
- `tests/fixtures/awop-05-10-c1-realtime-control/index.ts`（判定と実時計測の分離に必要な最小変更だけ）
- `tests/integration/awop-05-10-control-server-fixture.test.ts`（既存の収集対象外Path。移動時は削除）
- `tests/integration/awop-05-10-control-server-fixture/`（通常compiled targetへ含める移動先）
- `tests/integration/awop-05-10-c1-realtime-control/`
- `tsconfig.control-plane-tests.json`

`src/`のProduction Control Server、HTTP／WebSocket、Database、Prisma、Package、Lockfile、既存共通Test runner、CI workflow、Runner、Web、Protocol、正式Ticket、要件、仕様Repositoryは変更しない。新しい依存PackageやTicket ID固有のnpm scriptを追加しない。追加Pathが必要なら変更せず、必要Pathと理由を`partial` Reportで返す。

## 対象

- [x] Checkpoint保存と正常停止の期限を別々の成功条件として扱い、Checkpoint保存済みでも停止開始後30秒を超えた未停止Executionを強制停止する
- [x] `completeStop()`は現在時刻で停止猶予を再検査し、期限超過を`STOP_COMPLETED`として受理しない
- [x] F1 Testを通常の`tsconfig.control-plane-tests.json`とcompiled test runnerへ含める
- [x] F8のPlatform非依存なEvaluator正常系・早期OFFLINE・境界未成立・cleanup失敗を、macOS限定System Clock Testから分離する
- [x] macOS System Clock実測は既存の承認済みGateとEvidenceを維持し、Ubuntu上の疑似実測へ置き換えない

## 対象外

- 30秒／60秒／30秒のB-08初期値変更
- Production Workflow状態機械、Runner process group停止、通信実装の変更
- macOS実時間測定の再実行、実Credential、外部Network、Database
- Package／共通Test runner／CI workflowの一般的な再設計
- PRへのコメント返信、Merge、Force Push

## 受け入れ条件

- [x] Checkpoint保存済みでも停止開始後30,001msでは`FORCED_STOPPED`／`STOP_GRACE_EXCEEDED`となり、その後の`completeStop()`を拒否する
- [x] 停止開始後29,999msと30,000msではCheckpoint保存と正常停止を完了でき、30,001msとの差を固定Clock Testで確認できる
- [x] F1の既存4 Testと追加の停止期限回帰が通常のControl Plane Testから実行される
- [x] F8のPlatform非依存な状態判定と否定系がUbuntu CIで実行され、macOS System Clock Testだけが環境に応じてskip可能である
- [x] 対象0件またはPlatform非依存Testの全skipで通常Test／CIを成功扱いにしない
- [x] 対象Typecheck、局所Test、収集確認、`git diff --check`が成功する

## 検証

- [x] Manual Clockによる停止猶予29,999ms／30,000ms／30,001ms回帰
- [x] F1のcompiled Test存在と通常test runnerでの実行確認
- [x] F8 Evaluator正常系・否定系のPlatform非依存実行と、macOS実時間Testの分離確認
- [x] Control Plane対象Typecheckと`git diff --check`
- [x] Repository全体のLint／Typecheck／Test／Buildは変更後PR #11 CIの同一Headで確認する

## Coordinator受入記録（2026-09-12）

- Review Head `214338bd6a436e3a98bf8c65865957dfc288d868`からの差分を確認し、変更PathがWrite Scope内だけであることを確認した。
- `npm run typecheck:control-plane-tests`、`npm run build:control-plane-tests:compiled`、対象compiled Test 10件、変更PathのESLint、`git diff --check`が成功した。対象Testは10件成功・skip 0件だった。
- F1のTest移動後PathとF8のPlatform非依存Evaluator Testがcompiled出力へ含まれることを確認した。macOS System Clock Testは既存Pathに残している。
- PR #11の更新後Headに対するRepository全体CIは親Ticket `AWOP-05-10`の最終Gateとして別途確認する。
- Head `af8def59c5881b55cfaa90ff0fd5d08edc03752d`のPR #11 CI run `34684016565`が成功した。CI logでPlatform非依存Evaluatorの正常系・早期OFFLINE・境界未成立・cleanup失敗と、停止猶予29,999ms／30,000ms／30,001ms回帰が通常Test内で実行されたことを確認した。

## Summary

CoordinatorはReport収集時に`implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-10-R3/`へ恒久Summaryを生成する。Workerは仕様Repositoryを変更しない。
