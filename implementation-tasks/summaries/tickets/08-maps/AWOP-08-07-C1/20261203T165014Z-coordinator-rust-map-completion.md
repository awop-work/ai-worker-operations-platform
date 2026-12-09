# AWOP-08-07-C1 実行Summary

- Worker: Coordinator
- Attempt: 手動記録／Worker attempt-01の差分修正と隔離DB検証
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-03T16:50:14Z

## 実行結果

Mapの増分適用と同じ取引で、完了条件がそろったREVIEWタスクをDONEへ進める処理を追加した。Taskの版と履歴を保存する。[Worker attempt-01](./20261203T164811Z-slot-1-attempt-01.md)の検証と比較を引き継ぎ、旧版にないTask監査イベントを外した。Map側の既存監査とTaskの状態・工程履歴は使用する。

## 変更Path

- `crates/awop-control-plane/src/map_incremental_application_write.rs`

## 検証

- `cargo test --locked --offline -j 2 -p awop-control-plane --lib map_incremental -- --include-ignored --test-threads=1` は8件成功、失敗0件。隔離PostgreSQLでは完了と履歴、同じ処理の再適用、未完了条件、担当者なし、Artifact不足、Task監査の件数を確認した。
- `awop-db apply-local prisma/migrations` と `awop-db check-local prisma/migrations` は80件すべて成功。検証に作成した一時DBを削除した。
- `git diff --check` は成功。

## Findings

- 旧Control Plane `26d9455` の `src/control-server/persistence/map-change-set-apply-repository.ts` と `src/control-server/task-assignment/task-state-repository.ts` は、Map適用、状態・工程履歴、Map監査を同じ取引に含める。
- 現行Rustの `map_incremental_application::publish` は、Map更新中に同じTaskの完了条件と履歴を処理する。通常HTTPから増分適用を呼ぶ箇所は、旧TSと現行Rustの双方で確認できなかった。
- 隔離DBの追加試験はTask状態を保存する関数を呼ぶ。公開関数を最初から通す、MapとTaskの一括ロールバックの再試験は未実施。

## Follow-up

- 既存の増分Map適用試験と併せて、公開関数を通した成功とロールバックを確認する。Worker attempt-01の回収状態は修正待ち。
