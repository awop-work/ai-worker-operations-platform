# AWOP-09-24-C2 実行Summary

- Worker `coordinator`
- Attempt 手動記録
- Outcome `completed`
- Execution Repository `control-plane`
- Updated At 2026-12-05T00:33:44Z

## 実行結果

台帳の未設定や準備書き込みの失敗では、HTTP 503を返し、Projectを保持する。DB確定後に台帳の確定が失敗した場合は503を返し、削除記録を1件残す。運用コマンドで主DBの削除記録とProjectの不在を照合して台帳を確定でき、コマンドの再実行でも記録は重複しない。模擬台帳と隔離DBで確認した。[復旧手順](../../../../../operations/backup/control-plane-recovery.md#rust-版の-project-削除台帳)

## 変更Path

- `crates/awop-control-plane/tests/project_deletion_http.rs`
- `crates/awop-control-plane/tests/support/deletion_ledger.rs`

## 検証

- `cargo test --locked --offline -j 2 -p awop-control-plane --test project_deletion_http -- --ignored --test-threads=1` は2件成功、失敗・skip 0件。初回は試験用の鍵ディレクトリの権限が0700でなく、復旧コマンドが失敗した。試験のディレクトリ作成を修正して再実行した。
- `git diff --check` 成功。80件のマイグレーションを照合し、今回作成した試験DBを後片付けした。

## Findings

- 台帳が処理中の間は、確定済みの削除一覧を復元処理に提供しない。確定失敗後にHTTPの削除を再送すると、現在のProject権限の検査で拒否される。復旧コマンドが台帳を確定する。[正式Ticket](../../../../09-interface-and-artifacts/tickets/AWOP-09-24-C2-control-project-deletion.md)

## Follow-up

- 配布環境での確認は未実施。実S3は今回の検証範囲外。
