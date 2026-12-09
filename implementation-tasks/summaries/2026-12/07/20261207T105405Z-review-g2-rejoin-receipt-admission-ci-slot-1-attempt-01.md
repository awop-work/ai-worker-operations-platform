# review-g2-rejoin-receipt-admission-ci 実行Summary

- Task: review-g2-rejoin-receipt-admission-ci
- Worker: slot-1
- Attempt: 7ab37cff-44cd-4bca-886f-827168183c90
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-07T10:54:05.622Z

## 実行結果

38a5020 の同時受領試験は、現行の runner_task_receipt.rs のテストモジュールへ再接続できる。将来の差分は同モジュール内の試験と fixture・helper に限定し、別タスクが担当する CI ファイルとは分離できる。製品処理と既存の依存関係試験は保持する。

## 変更Path

- なし

## 検証

- git show 38a5020 および git diff 38a5020 -- crates/awop-control-plane/src/runner_task_receipt.rs: ローカル Git object と現行作業ツリーを読み取り比較した。製品処理部分に差分はなく、差分はテストモジュールにある。
- 指定された Ticket、要件、実行 Summary および Rust テストの読み取り: 受入条件、試験の確認箇所、再利用する fixture と関連試験を照合した。試験・DB・Docker は実行していない。

## Findings

- 報告（未検証）: 観察: 38a5020 の runner_task_receipt.rs:586-692 の concurrent_receipts_respect_service_capacity_without_partial_writes は現行には存在しない。現行同モジュールには receipt_dependency_versions_match_legacy_eligibility（487行）、verify_dependency_versions_over_http（583行）、seed_dependency_conflict_clearance（829行）、digest 試験（862行）がある。
- 報告（未検証）: 受入条件の対応（以下はすべて 38a5020 の runner_task_receipt.rs の行番号）: 605-618行で異なる Project・Runner 用 fixture と認証情報を構築し、812-837行の submit_test_receipt が Bearer 認証付き HTTP 要求を送る。620-626行はサービスの Claim 上限を1に設定し、631-646行は2要求を join して受理が1件と確認する。join は並行投入を示すが、両要求が特定の DB 判定点に同時到達したことをバリアで保証するものではない。
- 報告（未検証）: 同試験の651-689行は勝者の Claim、Lease、Change Reservation、Execution、Outbox、対象 Evidence を各1件、START と Task／Queue の状態・version を確認する。敗者は QUEUE_FULL、上記6種類の件数0、Task／Queue の状態・version 不変を確認する。Outbox は command kind を限定せず全件を数える。一方、全テーブルの副作用がないことや再試行可能時刻はこの assertion だけでは確認していない。
- 報告（未検証）: 周辺依存: 38a5020 は共通 RECEIPT_FIXTURE（485-528行）、AUTHORIZED_RECEIPT_FIXTURE（694-715行）、receipt_http_keys、authorize_receipt_fixture、submit_test_receipt、および prefix 対応の seed_receipt_conflict_clearance（972-1015行）を使用する。Project・Runner・Repository・ユーザー等の識別子と Repository の normalized identifier を左右で分離し、専用 DB 名と既存 migration を前提とする。
- 報告（未検証）: 重複と差異: 現行の依存関係試験は同じ受領入口の依存 version 不一致、受理、重複再送、割当解除後の stale 再送を確認しており、容量競合試験と目的は異なる。38a5020 はその fixture と HTTP helper を共通化しているため、テストモジュールを丸ごと重ねると同名試験や既存 fixture の重複を生む。現行の browser_auth_http.rs:8769 の authenticated_initial_plan_last_slot_wait は admission の近接試験だが、別フローであり、この2 Project の受領競合の代替ではない。確認範囲で既存試験との明白な仕様矛盾は見当たらない。
- 報告（未検証）: 提案: 現行の製品処理、既存試験の assertion と digest 試験を維持し、38a5020 の fixture・認証・競合 clearance・HTTP helper を現行テストモジュールに適合させて同時受領試験を追加する。既存依存試験を共通 helper に移す場合は、その挙動と確認項目を保ち、固定値の重複や helper 名の衝突を避ける。CI ファイルをこの差分に含めず、別タスクに試験名、ignore 属性、専用 DB 名・credential ファイル名、migration 前提、非 skip・0件失敗の必要性を引き渡す。
- 報告（未検証）: 根拠: requirements/06-task-assignment.md §9.1 は受領時の Project／サービス上限、原子的拒否、部分状態を残さないことと理由・再試行可能時刻を要求する。対象 Ticket も同時受領と専用 DB の必須 CI を要求する。指定 Summary は過去の実 DB・CI 成功を報告しているが、今回の作業ツリーでの再検証結果ではない。

## Follow-up

- 再接続後、別担当の CI 差分と統合した最終 snapshot で、専用 DB の両受領試験が非 skip で収集・成功することを確認する。
- 再試行可能時刻の保証は今回の競合試験の assertion に含まれないため、別の既存検証で担保されるかを統合時に確認する。
