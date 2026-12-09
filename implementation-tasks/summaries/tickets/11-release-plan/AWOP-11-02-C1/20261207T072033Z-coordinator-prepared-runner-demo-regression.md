# AWOP-11-02-C1 実行Summary

- Worker: Coordinator
- Attempt: 配布差分を統合したRust候補のDemo回帰
- Outcome: partial
- Execution Repository: control-plane、runner、spec
- Updated At: 2026-12-07T07:20:33Z

## 実行結果

固定Demoと合成Gitの回帰試験を、配布済みの準備通知を統合したControl PlaneとRunnerで実行した。合成Gitの試験で、Runnerの状態を `PAUSED` に保ち、準備通知が届く前と期限切れ後に解析開始を拒否し、通知を更新すると解析が受理されることを確認した。固定Demoは従来の `AVAILABLE` 経路を通した。

## 変更Path

- control-planeの `crates/awop-control-plane/tests/initial_analysis_demo_http.rs`。
- specの `docs/migrations/rust/compatibility-matrix.md`。

## 検証

- 隔離PostgreSQLに81件のMigrationを適用し、固定Demoと合成Gitを各1件、各ケースで実Runnerの解析を1件実行した。失敗・スキップは0件。
- 両ケースで対象Mapは0→1、独立ProjectのMapは0。固定Demoには読み取り用Git treeと既存Analyzerを使い、Git作業状態は試験前後ともクリーンだった。
- 準備通知を検証するテストを登録作業ツリーへ反映した。試験した内容とのバイト一致と差分検査を確認した。試験コンテナは削除済み。

## Findings

準備通知の有効期限と更新を経ても一般Task用の状態は `PAUSED` のままで、通常の初期解析は既存ルートで進む。

## Follow-up

候補のRunnerテスト実行ファイル、Analyzer、固定Demoの取得元をGitHub Actionsに接続し、旧回帰の撤去前にRust回帰のCI結果を取得する。
