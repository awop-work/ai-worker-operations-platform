# AWOP-07-12-R6 Rust Runner の保存済み Revert 確認再送

- Worker: Coordinator
- Attempt: 常駐サービスへの組み込み
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-25T05:23:24Z

## 実行結果

インストール済みサービスが既存の outbox を読み、同じ Runner と Restore Generation の Journal に通知済みの Revert 成功がある場合に確認を再送する。Task、Project、Repository、確認対象 Snapshot の対応を照合する。通信中にセッションを失った場合や配送結果が不明な場合は、確認を保存したままにする。

## 変更Path

- `crates/awop-runner/src/cancel/outbox.rs`
- `crates/awop-runner/src/runtime.rs`、`runtime/revert_delivery.rs`

## 検証

- `cargo test -p awop-runner --locked --offline --lib cancel::outbox` は6件通過。旧形式の読み書き、再起動、破損、別操作のファイル、明示的な拒否、セッション交代を確認した。
- `runtime::revert_delivery` のテストは、保存済みの Journal と outbox を開き直して未通知の結果、世代変更、送信中にセッションを失った結果を除外した後、同一操作の確認を再送して完了記録を残すことを検証した。
- 固定依存の Runner ライブラリテスト225件、統合テスト2件が通過。親テストから呼び出す子プロセス用エントリ2件は単独収集から除外される。Rust の整形および差分確認が通過。

## Findings

- Worker の報告は固定依存をキャッシュで解決できず部分完了だった。Coordinator は既存のオフラインキャッシュで検証を行い、旧版と同じファイル名の選別を復元した。送信済み履歴の件数で保留中の配送を拒否する上限を外した。
- 再送は保存済みの検証結果を対象とする。Revert の作成、新しい確認の生成、Remote Cancel の claim と実際の Git 操作は別途確認が必要。

## Follow-up

- Remote Cancel の新規処理、Finalizer、再接続で保留された処理の復旧を、実際のセッションの保守処理へ接続する。
