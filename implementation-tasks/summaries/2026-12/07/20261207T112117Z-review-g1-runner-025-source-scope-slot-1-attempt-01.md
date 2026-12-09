# review-g1-runner-025-source-scope 実行Summary

- Task: review-g1-runner-025-source-scope
- Worker: slot-1
- Attempt: 163e6a87-b4a2-4422-962b-84e37314432e
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-07T11:21:17.757Z

## 実行結果

指定範囲の実ファイルをローカルの d692e92 と照合した。基準の179ファイルはすべて実在し、166件が内容同一、13件が変更され、新規の子テストが1件ある。0.2.5の候補範囲は整理できたが、復旧処理とCI・既存テストの差分を公開候補に含める妥当性は追加判断が必要であり、境界の確定は未完了。

## 変更Path

- なし

## 検証

- git rev-parse origin/main d692e92 HEAD: ローカルの origin/main と d692e92 は同じコミット。登録作業ツリーの HEAD は別コミット。GitHubの現在状態は確認していない。
- git ls-tree / git show と指定範囲の実ファイルのバイト比較: 基準179件のうち同一166件、変更13件、欠落0件。基準で追跡され現在未追跡の10件はすべて内容同一。基準にない未追跡ファイルは1件。
- git diff d692e92 と指定された互換性マトリクスの静的照合: 実行試験、外部接続、署名、ファイル変更は行っていない。互換性マトリクスの過去の検証記録は今回の実行結果ではない。

## Findings

- 報告（未検証）: 【観測・同一】現在未追跡だが d692e92 に存在し、実ファイルも同一の10件は削除ではない: crates/awop-runner/src/analysis/initial_impact.rs、crates/awop-runner/src/process/launch_observation.rs、crates/awop-runner/src/runtime/installed_finalizer/ownership.rs、crates/awop-runner/src/runtime/lease_checkpoint/normal.rs、crates/awop-runner/src/runtime/task_waiting_delivery.rs、crates/awop-runner/tests/cli_entrypoint.rs、scripts/build-runner.sh、scripts/runner-release.sh、scripts/start-runner.sh、xtask/src/source.rs。git diff の削除表示だけを候補に反映すると必要な既存ファイルを失う。
- 報告（未検証）: 【観測・0.2.5候補】Cargo.lock、crates/awop-runner/Cargo.toml、package.json、package-lock.json は版番号を0.2.4から0.2.5に変更している。crates/awop-runner/src/cli_adapters/process_io.rs は初期解析Supervisorの起動を Observed から Identity に変更する。crates/awop-runner/src/process/supervisor.rs はmacOSのIdentity起動で既存の子プロセス制限を使う。互換性マトリクス docs/migrations/rust/compatibility-matrix.md:199 はこの変更をR7の停止修正と関連付け、署名済みRunnerとStagingでの通知・再起動確認を未完了としている。
- 報告（未検証）: 【観測・C1】crates/awop-runner/src/runtime/initial_analysis.rs は新規の crates/awop-runner/src/runtime/initial_analysis_demo_test.rs をテスト時に読み込む。後者は未追跡で、隔離入力とAnalyzer bundleを要する ignored 子テストであり、通常テスト実行だけではその成功を意味しない。互換性マトリクス:223、227、231 はC1の固定Runnerコミット、Analyzer入力、CIジョブ接続が残ると記載する。子テストを含む固定ソースがC1のCI接続に必要であり、製品バイナリの実行コード追加とは区別する。
- 報告（未検証）: 【追加確認】crates/awop-runner/src/runtime.rs はTaskHostなしでも復旧Checkpointを照合する変更と、接続済みセッションのreceipt構築・ポーリング整理を含む。互換性マトリクス:181 は通常起動のFinalizer復旧修正と局所HTTPS検証を記録するが、署名済みRunnerとStagingでの再接続・確定通知は未確認。R7だけを目的とする0.2.5へ含めるか、候補全体の要件と受入証拠で判断が必要。
- 報告（未検証）: 【追加確認】crates/awop-runner/src/config.rs はProtocolの埋込revisionをCargo.tomlと照合し、配布検証定数との一致をmacOSに限定するテスト変更。公開物の必須条件という証拠は今回確認した範囲にはない。
- 報告（未検証）: 【追加確認・既存CLI/VMテスト】tests/integration/awop-04-13-runner-workflow.test.ts は検証子プロセスをnode:test形式に変更しCPU観測時間の指定を除去する。tests/integration/awop-09-22-c3-d0-worker-boundary.test.ts はresource gateをCLIごとに生成しCPU観測時間の指定を除去する。tests/integration/awop-05-11-c6-vm-task-boundary.test.ts はSwiftキャッシュをテスト専用にし、ビルド制限を180秒から90秒へ戻す。これらはR7製品修正と別に、CI負荷・分離・タイムアウトへの妥当性確認が必要。
- 報告（未検証）: 【追加確認・ワークフロー】.github/workflows/ci.yml はジョブのCARGO_TARGET_DIR設定、unit testの並列化、Swiftキャッシュのunit段階での破棄、タイムアウト90分から60分への短縮を含む。.github/workflows/runner-release.yml はCARGO_TARGET_DIRを後続ステップにも有効なジョブ環境へ移す。Release workflowの対象ディレクトリ継承と成果物組立への影響、およびCIの所要時間と既存テスト分離は静的差分だけでは確定できない。
- 報告（未検証）: 【受入の区別】互換性マトリクス:159は署名・公証済み0.2.4の会話結果保存を記録する一方、:161、163は一般Taskの実機受入と安全境界のRelease Gateが未完了とする。0.2.5のソース候補や未署名組立の確認は、公開、署名済み配布物の検証、一般Taskの受入を意味しない。

## Follow-up

- 0.2.5にFinalizer復旧、Protocol検査、CIおよび既存CLI/VMテストの各差分を含めるか、対象要件と検証証拠を基に決定する。
- C1の子テストを含むRunnerの固定コミットとAnalyzer bundleの取得元、互換macOSおよび必須CIへの接続を確定する。
- 別途許可された検証工程で、候補スナップショットのCI・Release組立、署名済みRunnerでのR7通知・再起動、必要なStaging受入をそれぞれ確認する。
