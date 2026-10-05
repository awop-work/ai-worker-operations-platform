# AWOP-05-10-R74-DB: Critical DBのDemo初期分析回帰を修正

- 状態：DONE
- 所有Repository：awop-control-plane
- Environment Profile：none
- Group Branch：coordination/runner-setup-copy-20261002
- Publication Branch：delivery/local-changes-20261005
- Base commit：8e1f8dd2b6dfe43074d857456a4546e6f4c2abee
- Integration target：origin/develop
- 優先度：P1
- 見積もり：0.3人日
- 対応要件：PR #132 CI、既存Demo初期分析とProject分析設定Gate
- 依存：R74-CI DONE。通常check SUCCESS、Scope競合なし

## 目的

Critical DB Gateで失敗するsynthetic Demoの初期分析を、現在の安全な開始条件に沿って検証できるfixtureへ修正する。

## Write Scope

- `tests/integration/awop-11-02-c1/demo-initial-analysis-flow.ts`
- `tests/integration/awop-11-02-c1-demo-fixture-regression.test.ts`
- `docs/validation/pr-integration-handoff.md`
- `dist/pr-integration-delivery/`

## 受け入れ条件

- [x] 初期分析開始の202期待に対する409のreasonCodeと開始前提の不一致を特定する。既存Setup/CLI/Session・本人認可契約を読み、推測で期待値を409へ変えない。
- [x] 現行の正当な初期分析開始に必要なfixtureを最小追加し、Project作成・解析Command/Result・Draft承認・Map反映・他Projectへの非干渉・秘密情報非公開の元のassertを維持する。認可・安全性の本体を緩めない。
- [x] 正規compile・関連型検査・lint・diff check成功とchecksum更新。WorkerはDB、実GitHub/AI、通常Checkout、Stage/Commit/Pushを実行しない。
- [x] Coordinatorが専用awop_test owned schemaで当該Demo testを0fail/0skipで検証し、既存PR #132へ反映する。最終HeadのCritical DB CIを確認する。

## 診断

CI Run37299452416、Critical DB Job111730760509は88件中87成功・1失敗・skip0。失敗はsynthetic Demo source checks creation and initial-analysis regression。runDemoInitialAnalysisFlowのstartResponse.statusが202期待に対し409。他の87成功は保持し、Workerで同じ全体DBを再実行しない。

現在のDemoはRepositoryとRunnerを作成し、Repository AUTHORIZE、COMPLETE_SETUP、Session接続、availability RECONCILEまで実施する。追加された初期分析preflight条件との不一致を調べる。fixtureのみで解決できない製品不具合があれば原因と必要Scopeを報告し、勝手にScopeを広げない。DBはCoordinatorが実行する。

別のRequest intake CIはprivate Runner checkoutの権限不足。AWOP_RUNNER_DEPLOY_KEY未設定は外部前提であり、このDemo修正のためにCredentialやCI設定を変更しない。

## Coordinator検証

Worker attempt 1を回収し実差分を確認。正規compiled Demo DBテスト1件がpass、fail0・skip0、owned schema cleanup成功。CLI欠落時のAI_CLI_UNAVAILABLEと副作用なし、report追加後の全フロー成功を確認。checksum158件一致。CP commit `a3d8da5`を既存PR #132へ反映し、最終Critical DB CI確認待ち。

最終Head `a3d8da5e61ae525972aec79e6860170edff57a17`、Run37303356128で通常checkとCritical DB Gate SUCCESS。専用intakeはRunner取得前提の失敗として分離。ユーザーは専用intakeを今後手動実行だけにすることを選択済み。
