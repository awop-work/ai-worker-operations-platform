# AWOP-17-09-C3 受領時の再判定と保存の確認

- Task: AWOP-17-09-C3
- Worker: `coordinator`
- Attempt: 手動確認 01（[実装記録](./20261216T111800Z-slot-2-attempt-01.md)の補足）
- Outcome: `completed`
- Execution Repository: `workflow`
- Updated At: 2026-12-16T11:47:22Z

## 実行結果

対象はWorkflowの `c77a9d2` に対する差分（SHA-256の先頭 `52d4446c`）。この版のソースをControl Planeの `f2556fbfed` の隔離コピーに組み込み、専用PostgreSQLで状態と保存結果を照合した。

## 変更Path

検証では製品ソースと固定依存を変更していない。Workflowの `tests/receipt_database.rs` と、Control Planeの `crates/awop-control-plane/tests/browser_auth_http.rs`、一時試験で検証した。

## 検証

- `cargo test --locked --offline --test receipt_database` の専用DB試験を個別に実行し、4件成功。競合、読取不可、端末置換、マップ変更、未反映の調査、未登録依存、管理者の判断後の順序・依存・予約、保存失敗を含む。拒否時の保存状態も確認した。
- サーバーの移行を適用後、`cargo test --locked --offline -p awop-control-plane` で既存のHTTP試験 `session_http_matches_cookie_csrf_and_persisted_transition` が成功。担当変更と再送、DBの状態を確認した。
- 同じ構成で `selected_runner_cp` が成功。未登録の実行先を指定しても代替せず、指定した実行先での受領と再送は同じ実行IDを返した。別の実行先への再送は拒否。元の投入時刻を保ち、割当・受領・予約・実行・指示・証跡が重複せず、同じグループのもう一つのチケットは未割当のまま残った。
- `git diff --check` に問題なし。一時DBは終了済み。

## Findings

既存のHTTP処理は `browser_task_receipt.rs` で `receive_web_task` を呼ぶ。今回、実行先の指定は公開関数 `receive_web_task_on_runner` を直接呼んで検証した。調査の反映と未登録依存の判断には試験用データを使った。

## Follow-up

[受領のサーバー処理](../../../../17-phase-2/tickets/AWOP-17-09-C4.md)で固定依存と指定先の受け渡しを確認する。調査結果の反映記録と未登録依存の管理者判断を保存する側の形式を照合し、実際のHTTPから同時受領と失敗時の復旧を確かめる。
