# AWOP-09-19-C26 実行Summary

- Worker: Coordinator
- Attempt: 初期解析の停止未確認後の再起動とCodexの起動確認
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-06T16:47:47Z

## 実行結果

Rust Runner `6c62899` の既存の初期解析テストに、停止未確認後の再起動を再現する手順を加えた。最初の停止未確認では、初期解析laneが止まり、Journalに `STARTED` が1件残った。そのJournalを開き直して初期解析laneを起動すると、合成ポートに受領要求が6回出た。再起動後も受領を止める想定の試験は失敗した。

修正候補では、初回のGit認可を始める前にローカルの状態ファイルを1件作り、停止未確認の場合は保持する。再起動時にそのファイルか既存の初期解析 `STARTED` が残っていれば、次の受領前に処理を止める。初回の認可処理の終了を確認できれば状態ファイルを取り除き、確定結果は既存のJournalから再送する。

Codex 0.174.0の通常の `exec` は、隔離試験で初期化に失敗し、合成サーバーへのモデル要求は0件だった。同じ隔離設定でApp Serverに標準入出力から初期化だけを送った場合も、権限エラーで応答せず終了した。[App Serverの初期化手順](https://learn.chatgpt.com/docs/app-server#initialization)

## 変更Path

- `docs/migrations/rust/compatibility-matrix.md`
- Runnerの `crates/awop-runner/src/analysis/handler.rs`、`crates/awop-runner/src/runtime/initial_analysis.rs`、`crates/awop-runner/src/state/journal.rs`

## 検証

- 既存の `installed_lane_stays_stopped_when_descendants_cannot_be_observed` を、既存の一時検証環境で再起動まで延長した。修正前の比較で1件実行、失敗1件、スキップ0件。外部Control Planeへの受領は発生していない。
- 修正後は、従来形式の `STARTED` と新しい状態ファイルだけが残る場合を、別々の再起動で検証した。いずれも追加の受領要求は0件。Git認可中の停止、通常完了、確認済み停止からの結果再送を含む関連14件が成功した。失敗・スキップは0件。
- 配布候補の3ファイルは `handler.rs` `dc88534`、`initial_analysis.rs` `2c18e83`、`journal.rs` `5cb60cc`。検証環境のファイルと一致し、`cargo fmt --all -- --check` と `git diff --check` に成功した。ローカル検証は準備通知に対応するProtocol候補を使用した。
- Codexの隔離試験では、指定した合成ポートにだけ到達し、別ポートとユーザーデータへのアクセスが拒否されることを確認した。ユーザーのルール参照は維持した。製品の設定と実行ファイルは未変更。

## Findings

- 既存の停止未確認による遮断はプロセス内にあり、再起動前の `STARTED` は次の受領の前に確認されない。
- 初回のGit認可中に停止を確認できない経路では、分析用Journalの `STARTED` が作成されない。既存レコードの確認だけではその経路を守れない。[固定コミットのレビュー](../../../2026-12/06/20261206T163353Z-r7-initial-analysis-unverified-stop-restart-review-slot-1-attempt-01.md)
- 旧TypeScript版 `84ab9b8` では、Supervisorがタイムアウトすると、子プロセスの終了応答を待たずに例外を返す。その例外が初期解析の `SAFE_STOPPED` に変換される経路を確認した。現行Rustの照合では、停止を確認できない場合の `ReleaseBlocker` を維持する。
- Codexの権限エラーで拒否された具体的な操作は今回特定できなかった。実Codexの解析開始と停止、署名済みRunnerの動作は未確認。

## Follow-up

- 実Codexの起動・停止、署名済みRunnerでの再起動と結果再送、Stagingへの反映は引き続き検証する。
