# AWOP-03-08 再承認の再送時に不足した監査を補う

- Worker `coordinator`
- Attempt 手動検証
- Outcome `completed`
- Execution Repository `control-plane`
- Updated At 2026-12-04T16:19:36Z

## 実行結果

同じ内容・版・主体の再承認を再送した場合、契約監査がまだなければ、不足する待機監査と契約監査を旧版と同じ条件で追記する。対象の待機監査が全てそろっている場合は追記を省く。既存の契約監査と待機監査が矛盾する場合、待機監査のdigestが違う場合、再送内容が異なる場合は拒否する。

## 変更Path

- `crates/awop-control-plane/src/request_contract_reapproval.rs`
- `crates/awop-control-plane/src/request_contract_reapproval_audit.rs`
- `crates/awop-control-plane/tests/browser_auth_http.rs`

## 検証

- 既存ローカルPostgreSQLの隔離DBで `awop-db apply-local` と `awop-db check-local` を実行し、80件のMigrationを適用・照合した。検証後に隔離DBを削除した。
- `cargo test --locked --offline -p awop-control-plane --test browser_auth_http session_http_matches_cookie_csrf_and_persisted_transition -- --ignored --test-threads=1` は1件成功した。再承認の公開関数を同じ実DB試験内から呼び、全監査欠落、部分欠落、契約監査のみ欠落、契約監査がある状態での待機監査欠落、誤digest、旧方式の変更項目数、全監査一致の7条件を確認した。同じ版・Request・承認を保持し、異なる内容の再送や誤digestで監査に部分追加がないことを確認した。
- `git diff --check` は成功した。

## Findings

- 旧 `control-plane@26d9455:src/control-server/request/reapproval.ts` は既存待機監査を照合し、新規の待機監査がある場合に契約監査を追記する。契約監査ストアの追記は直接挿入であり、既存IDとの重複を成功扱いしない。[調査記録](../../../2026-12/04/20261204T160534Z-review-c3-reapproval-audit-repair-slot-1-attempt-01.md)
- Workerは対象をコンパイルした。Coordinatorは追記専用制約のある監査を変更する試験手順を、初回の挿入時に各条件を作る形へ変更して実DBで確認した。[Workerの記録](./20261204T161525Z-slot-1-attempt-01.md)

## Follow-up

- 仕様変更を伝えるRunnerからの配布版HTTP再送は未確認。別内容の改訂案への切替は今回の同一再送と別条件。
