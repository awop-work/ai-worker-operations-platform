# parity-backup-native-fixture 実行Summary

- Task: parity-backup-native-fixture
- Worker: slot-1
- Attempt: d24a3433-d315-4759-a7ab-78b67fa05446
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T15:39:07.862Z

## 実行結果

指定範囲では、空の移行済みDBから対象6試験の前提Fixtureを完成させる既存の手順・SQL・利用順を確認できなかった。CIと試験内にある部分的な準備処理は列挙したが、欠けているデータを推測して補ってはいない。

## 変更Path

- なし

## 検証

- rg による指定読取範囲内の試験名、ignore、Fixture識別子、SQLおよびCI手順の検索: 対象6試験と部分的な準備処理を確認。試験やDB操作は実行していない。

## Findings

- 報告（未検証）: 観察: [.github/workflows/ci.yml]([local path omitted] は空の awop_cp_fixture を作成して apply-local で移行し、その後 browser_auth_http 等の ignored integration tests を実行する。続いてそのDBから restore、retention、stop 用DBを複製する。ただし、対象の backup 試験と Finalizer 5試験は、このCIの明示的な実行対象に含まれない。
- 報告（未検証）: 観察: [browser_auth_http.rs]([local path omitted] はユーザーと cp-http-fixture-session を作り、check_projects_and_receipt_intent → check_task_comments → check_task_assignment 等を順に呼ぶ。task と execution のSQLは同ファイルの 508行と821行付近にある。この試験は最後にそのセッションをログアウトする。対象 backup 試験が検査する cp-fixture-browser-session とは識別子が異なる。
- 報告（未検証）: 観察: [backup_local_test.rs]([local path omitted] は単一Projectの移行済み source、空の restore DB、PostgreSQL archive tools と artifact directory を前提とする。試験自身は既存の current restore generation と cp-http-assignment-task を使って artifact_metadata 2件を挿入し、body作成、capture、persist、restore の順に処理する。cp-fixture-browser-session を作成するSQLは指定範囲で見つからなかった。
- 報告（未検証）: 観察: [runner_finalizer_queue_test.rs]([local path omitted] の concurrent_identical_deliveries_commit_once_and_replay は既存の accepted C6 snapshot を前提に device credential、task状態、Finalizer commandを準備する。同ファイル168行の finalizer_reclaims_expired_claim_and_keeps_unknown_remote_outcome は既存の execution／snapshot を前提に approval、map version／node、task impact、command を準備する。
- 報告（未検証）: 観察: 同ファイル359行の manual_finalizer_runs_all_three_stages_when_automation_is_off は awop_cp_manual_preview の使い捨てcloneを使用し、既存commandの削除、task／snapshot／automation設定の更新、checkpointとbrowser sessionの挿入を行う。clone元の完成手順は指定範囲で確認できなかった。
- 報告（未検証）: 観察: [runner_finalizer_automatic_test.rs]([local path omitted] の rejected_automatic_followups_do_not_enqueue_or_change_task は既存の accepted C6 snapshot を前提とする。同ファイル432行の starts_and_replays_the_accepted_automatic_sequence は awop_cp_auto_preview cloneを使い、accepted_automatic_request 内で contract／automation設定、lease、既存snapshotからのsnapshot複製、command／result／evidence等を準備する。元の cp-fixture-snapshot 自体を作成するSQLは指定範囲で見つからなかった。
- 報告（未検証）: 未解決: 対象試験が参照する cp-fixture-snapshot、cp-fixture-owner、cp-fixture-runner、cp-fixture-repo、cp-fixture-contract および cp-fixture-browser-session を備えた元Fixtureと、その作成・clone順を裏付ける追跡済み手順は確認できない。部分的に共通する cp-http 系Fixtureを、そのまま対象6試験に十分なFixtureと断定する根拠はない。

## Follow-up

- 対象Fixtureの正本となる追跡済み手順またはSQLの所在と、調査対象の固定commitがあれば提示してほしい。指定読取範囲外に所在する場合は、その範囲の読取許可も必要。
