# review-g2-c1-existing-pr-source-delta 実行Summary

- Task: review-g2-c1-existing-pr-source-delta
- Worker: slot-1
- Attempt: eee074a6-0947-4bf1-a542-8824f2eb2228
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-07T11:36:12.517Z

## 実行結果

38a5020を基準に、合成初期解析CIに必要な候補差分を特定した。初期解析の製品経路と準備通知は比較元に既存であり、現在の作業ツリー全体を取り込む必要はない。正式Ticketの指定パスが存在せず、CI定義と新規actionは比較対象外のため、最終的な差分確定とCI接続の検証は未完了。

## 変更Path

- なし

## 検証

- git status、git diff、git ls-tree、git grep、および指定範囲の読み取り: 読み取り専用で実施。コード、テスト、DB、Docker、外部サービスは実行・使用していない。

## Findings

- 報告（未検証）: 【観察】38a5020にはBrowserのbaseline-analysis入口、Runnerのinitial-analysis/claim・messages、RECONCILE_PREPARATIONと準備状態の有効期限判定が存在する。根拠: crates/awop-control-plane/src/browser_baseline_analysis.rs、src/runner_session.rs、src/runner_availability_device.rs、src/runner_request_preparation.rs。後者は現在のHEADに対して未追跡でも38a5020には存在するため、未追跡という表示だけを根拠に新規差分へ含めない。
- 報告（未検証）: 【観察】crates/awop-control-plane/tests/initial_analysis_demo_http.rsは38a5020に存在しない未追跡ファイル。合成ケースは認証拒否、CLI可用性、PAUSED時の準備通知・期限切れ・更新、claim、Runner子テストからのdraft/result受信、対象Mapの0→1と別Projectの不変を確認する。
- 報告（未検証）: 【提案】現在の試験をそのまま成立させる最小候補は、上記HTTP試験に加え、crates/awop-control-plane/src/bin/awop-db.rsのcreate-demo-project-local追加と、crates/awop-control-plane/src/browser_project_create.rsのDemo作成・共通insert部分。試験がCLIを2回呼ぶため必要で、比較元の通常Project作成だけでは同じ入力を満たさない。CLI固有の検証として同ファイル内の単体試験と、crates/awop-control-plane/tests/project_creation_http.rsの追加DB試験も候補となるが、後者は別の新規専用DBを要求し、CIで実行するかは未確定。
- 報告（未検証）: 【観察】HTTP試験は移行適用済みで所有者が一致し、usersとprojectsが空のloopback awop_demo DB、空の絶対fixtureディレクトリ、Runner子テスト実行ファイル、Analyzer bundleを要求する。合成Sourceは試験内で生成される。試験自体はignore指定で、明示的な選択と実行件数の確認が必要。根拠: crates/awop-control-plane/tests/initial_analysis_demo_http.rs:85、:102、:111、:123、:323。
- 報告（未検証）: 【観察】.github/actions/setup-database-integration/action.ymlには38a5020との差分がなく、既存準備はawop_testを対象とする。合成試験が要求する別のawop_demoについては、DB作成・移行適用・接続情報の受け渡しが別途必要だが、その実装先は比較対象外のCI定義・新規actionを確認できないため断定できない。
- 報告（未検証）: 【観察】Cargo.lockおよびcrates/awop-control-plane/Cargo.tomlに38a5020との差分は検出されなかった。現在の受領・復元・Finalizer等の多数の作業ツリー変更をC1に一括採用する根拠はない。特に現在のHEAD基準で未追跡のsrc/browser_finalizer_resume.rsとtests/fixtures/finalizer_ci.sqlも38a5020には存在する。
- 報告（未検証）: 【未確定】Runner子テストを含む固定コミット、bundle取得元、PRジョブの読取権限と互換Macは未確認。compatibility-matrix.md:225、:229、:231はこれらをCI入力・接続上の課題として記録している。比較元から候補差分だけを適用した状態のコンパイルと実DB成功は、この読み取り専用調査では確認していない。
- 報告（未検証）: 【未確定】指定されたspecのimplementation-tasks/ticketsは存在せず、正式C1 Ticketの受入条件を直接照合できなかった。compatibility-matrix.md:219、:221、:229によれば固定Demoはローカル受入、旧必須CIの置換対象は合成Sourceである。

## Follow-up

- 正式C1 Ticketの実際のパスまたは本文を提示し、候補差分を受入条件と照合する。
- CI担当者が対象外のCI定義・新規actionについて、awop_demoの移行済み専用DB、固定Runnerとbundle、ignore試験の実行件数を確認する。
