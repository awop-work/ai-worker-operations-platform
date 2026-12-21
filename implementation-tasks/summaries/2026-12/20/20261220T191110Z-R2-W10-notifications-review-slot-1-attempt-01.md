# R2-W10-notifications-review 実行Summary

- Task: R2-W10-notifications-review
- Worker: slot-1
- Attempt: cd6a4417-cd7d-4bb2-b320-de675e6bd533
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-20T19:11:10.850Z

## 実行結果

指定の8ファイルを静的レビューし、配信・既読処理の認証期限と既存の復元試験に2件の問題を確認しました。通知の確定、重複防止、既読位置の単調更新、削除順序は要件と整合しています。

## 変更Path

- なし

## 検証

- git branch --show-current、git diff --no-ext-diff d32eb673d141、git ls-files --others --exclude-standard: phase-2/r2-w10 の追跡済み5ファイルと新規3ファイルを確認し、全差分を精査しました。
- 要件・契約・Workflow確定処理と移行SQLの静的照合: AWOP-17-12-C2、C1、C5、AWOP-17-11-C4、AC-26・28・29を参照しました。migration.sql:76-191 の遅延トリガー、発行順の排他、通知元の一意制約、取消時の条件を確認しました。
- 通知HTTP処理、Web利用側、DB試験コードの静的照合: src/task_notifications.rs:99-200,266-353 と tests/task_notifications.rs:310-740 を照合しました。端末別の確認位置、本人・チケット単位の既読、遅延更新、再接続、担当交代、退会、権限失効の処理を確認しました。
- 移行前後、部分失敗、削除・復元経路の静的照合: tests/task_notifications.rs:143-192,606-634、src/migrations.rs:245-276、src/backup_projects.rs:7-82,161-186 を確認しました。既存行の再通知を行わず、移行失敗時は未完了履歴で再実行を止めます。実装・試験の実行、DB操作、外部接続は行っていません。

## Findings

- 報告（未検証）: [P1] ロック待機後にセッション期限を再確認する — crates/awop-control-plane/src/task_notifications.rs:76-96,132-195,270-309。認証期限を確認した後、受領者の照合で FOR SHARE、既読保存で競合行の更新を待つ可能性があります。待機中にアイドル期限または絶対期限を過ぎても、再確認せずに通知本文を配信したり既読を確定したりできます。行ロックでは時間経過による失効を防げません。要件09 §14.4とAC-29に従い、競合し得る処理の後、コミット直前に同じセッションの有効期限をDB時刻で再確認し、失効時はロールバックしてください。既存試験の失効ケースは配信処理開始前に状態を変更しており、この順序を検証していません。
- 報告（未検証）: [P2] 通知移行を含む復元試験で旧スキーマを正しく再現する — crates/awop-control-plane/src/project_deletion.rs:473-480。新しい移行の追加により、最新DBを使う既存の src/backup_local_test.rs:395-407 は、直前の移行だけを取り消しても後続の通知移行が残ります。src/backup_projects.rs:14-33,55 はこの履歴の欠落を正しく拒否するため、401行目の unwrap が失敗します。さらに同試験の419-429行目では通知移行の履歴を取り消しても通知3表が残り、同様に拒否されます。復元側の検査を維持し、旧版を模擬する際に通知3表と対応する移行履歴を合わせて除外してください。

## Follow-up

- 専用DBで受領行のロック待機中にセッション期限を越えるケースを追加し、配信・確認位置・既読位置が確定しないことを確認してください。
- 最新移行を適用した専用DBで postgres_restore_stops_on_archive_or_project_deletion_failure を確認してください。既存の復元試験は変更対象8ファイルの外にあるため、修正時は対象範囲の調整が必要です。
