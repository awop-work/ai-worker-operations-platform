# AWOP-09-19-C32-D0 手動 Finalizer の一括開始と復旧

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-11-27T04:27:43Z

## 実行結果

Browser の手動開始時に、担当者、Snapshot、Execution、復元世代を指示と一緒に保存する。Commit と Push の成功後は、同じ担当者の権限と現行 Snapshot を照合して次の指示を一度だけ発行する。各段階の成功は Runner の配送結果から判断する。初回配送直後に継続できない場合は、既存の復旧処理が保存行から再開する。

Finalizer 取得で直列化競合が503になった経路も修正した。新しいトランザクションで認証・取得条件を照合し、内容の変更や二重取得を避ける。

## 変更Path

- `crates/awop-control-plane/src/{browser_finalizer_read,browser_finalizer_start,browser_finalizer_manual,runner_workflow_finalizer_recovery,runner_finalizer_queue,runner_finalizer_queue_test}.rs`
- `crates/awop-control-plane/src/{http,runner_session}.rs` と `crates/awop-control-plane/tests/http_contract.rs`

## 検証

- 合成の PostgreSQL で自動 Commit、Push、Draft PR をすべて無効にした。Push を先に要求すると409。Browser から1回だけ Commit を開始し、配送のたびに次の指示を取得した。Commit の初回配送時は Controller を保持して継続を止め、結果を保存した後に復旧 Worker を起動して Push を1件だけ取得した。各段階を再送しても、最終状態は配送済み・継続済みの3件だった。旧 Session と別の復元世代は401。
- 取得の認証処理をロックで待たせ、その間に別の取引でキュー行を更新した。修正前503、修正後200。取得期限切れ、無効な Snapshot、結果不明、同一配送も既存 DB 試験で確認した。
- 試験用の依存ビルドで通常試験137件、DB 試験15件、HTTP 契約試験3件、空 DB の HTTP 通し試験とライブラリの Clippy が通過した。ローカルの操作一覧は97件中93件が実装済み、4件が部分対応。

## Follow-up

合成の Git 結果を使用した。実 Runner、旧版へ切り戻した場合の継続、VPS 上の運用は移植後の統合工程で確認する。
