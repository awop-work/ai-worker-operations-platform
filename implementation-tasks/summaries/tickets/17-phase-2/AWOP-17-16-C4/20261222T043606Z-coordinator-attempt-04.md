# AWOP-17-16-C4 実行Summary

- Worker: Coordinator
- Attempt: 04
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-22T04:36:06Z

## 実行結果

2リポジトリとも変更した場合の順次統合を確認した。先に統合された側の増分反映が抜ける問題を修正し、全件統合後の提案を両方とも1件に保った。

## 変更Path

- awop-runner #91 の `crates/awop-runner/src/runtime/installed_finalizer/integration.rs` と `ownership.rs`。修正前 a161c7376791、修正後 8b544acf8d19。
- awop-control-plane #211 の 9d8f5d62ab08 で、受領と順次統合の試験データを一時コピー上で拡張した。最終試験で異なるソースは `task_submission/pair_test.rs` と `receipt_test.rs` のみ。

## 検証

- `cargo test --locked --offline -p awop-runner --lib incremental_revisits_first_repository_after_second_integration` で、同一タスクの変更をA、Bの順で統合。ローカルGitと合成応答を使った。修正前はAの提案が0件、Bが1件。修正後はAとBで統合通知、提案とも各1件。もう一度巡回しても変わらなかった。関連する増分更新12件、基準外1件、整形、型検査が成功。
- 別の試験で `cargo test --locked --offline -p awop-control-plane --lib finalizer_submission_pair_http -- --ignored --test-threads=1` を実行。専用PostgreSQL 16と実際のHTTPルーターを使った。両方の基準ブランチを提出先とし、検証記録と一致する合成の統合証跡を使用した。Aだけ統合した時点ではマップ照会を403で拒否。B統合後、古い版を拒否しても完了、予約解放と後続の受領可否は変わらなかった。
- Bは第1版を取得して第2版へ、Aは第2版を取得して第3版へ反映した。各版のコードグラフ6件を直接照合し、Aの基準コミットは第3版のみ、Bは第2版以降で更新された。両方の現行の影響マップとコードグラフが第3版で一致。適用2件、監査2件、完了遷移1件、予約解放2件を確認。

## Findings

全件統合前に照会を拒否された側は、既に通知済みのため更新機会を失っていた。修正後は、新しい統合成功時だけ同じ実行の通知済みの対象を再確認する。試験データの作成過程で、契約範囲とファイルの不一致による受領拒否、親ディレクトリのないマップへの反映拒否も確認した。

## Follow-up

2リポジトリの場合のRunner送信とサーバー保存は別に検証した。両者を接続した版競合の試験は前の記録に記載。実際の外部Gitへの統合と実機での常駐は未検証。
