# review-g2-lifecycle-state-coverage-f9c1ecf 実行Summary

- Task: review-g2-lifecycle-state-coverage-f9c1ecf
- Worker: slot-1
- Attempt: 965006a7-fbd8-44e9-a1d4-3e9716457f5f
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-08T09:40:23.596Z

## 実行結果

静的照合のみ。固定 checkout の HEAD は 3b8ce9681b0e376e10e9998071073d170d0bdc92、tree は ce546746cb9762a0b8bcbb5063664283bc2466f5。旧ケースの主要な対応先と実 DB 証拠の不足を特定したが、指定範囲全体の Rust テストを網羅して欠落を確定するには至っていない。テスト実行、外部接続、ファイル変更は行っていない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD HEAD^{tree}: 指定 HEAD と tree に一致。

## Findings

- 報告（未検証）: 旧ケース1: tests/integration/awop-04-01-R1-task-lifecycle-mutation.test.ts:322 は READY→IN_PROGRESS→WAITING で工程・構造化 waitingInfo・version・旧 Execution の WAITING を確認する。旧 Execution による再開を拒否し Task と状態／工程履歴件数を維持、新 current Execution と競合判断を用いた再開で IN_PROGRESS・waitingInfo 解除・version 増加を確認する。その後 stale version を拒否し Task と履歴を維持、metadata なし WAITING を拒否し新 Execution の RUNNING と Task を維持する。
- 報告（未検証）: 対応する実 DB テストは crates/awop-control-plane/src/runner_task_checkpoint_store.rs:818 の checkpoint_store_db_preserves_exact_replay_and_rejects_conflicts。HTTP 経由の明示 RESUME について、旧 session、競合判断前、誤った前 Execution の拒否、現行 session と競合判断後の受理、再送の重複扱いを確認する。保存結果として新 Execution の attempt 2・STARTING、新 lease、START command、旧 lease 解放、Task の IN_PROGRESS、Execution が計2件であることを確認する（同ファイル:579、:625、:686）。CI は .github/workflows/ci.yml:351 の ignored lib selector でこのテストを指定する。要件は requirements/06-task-assignment.md:96 と :100 の競合・Baseline 再確認、明示操作、新 Execution。
- 報告（未検証）: ケース1の未確認条件: 上記 Rust fixture は WAITING を DB に用意して再開するため、受領から WAITING 発生、旧ケースの waitingInfo 全項目と内部工程、再開時の waitingInfo 解除、stale Task version や metadata 欠落時の Task／両履歴不変を同じ実 DB 経路で立証する対応は今回確認できなかった。これは実装欠陥の確定ではなく Rust 実 DB 証拠の未確認。fixture 提案: 公開受領を開始し、公開結果経路から構造化情報付き WAITING を発生させ、Task・Execution・状態／工程履歴を記録する。再開前の不正条件と明示 RESUME 後に同じ行・履歴を再読し、新旧 Execution、waitingInfo、version、拒否時の不変性を比較する。既存 checkpoint fixture と同じ専用 DB および CI selector に置く。
- 報告（未検証）: 旧ケース2: 同 TypeScript テスト:558、:569 は EXPLORE の supervisorAccepted=false、IMPLEMENT の verifierPassed=false で DONE を拒否し、REVIEW・version 0・条件と状態履歴ゼロを維持する。完全条件へ更新後、両種別で DONE・version 1・waitingInfo null を確認し、DONE への waitingInfo 付与と metadata なし WAITING の直接 DB 更新を拒否して行を維持する。IMPLEMENT の完全条件には baselineMapUpdated=true が含まれる。
- 報告（未検証）: EXPLORE の既存実 DB 対応は crates/awop-control-plane/tests/browser_auth_http.rs:6622 の check_command_poll_continues_saved_result を呼ぶ session_http_matches_cookie_csrf_and_persisted_transition（同:116、:214）。Supervisor の不正な次処理等と未解決 Human Gate を拒否し、受理済み結果の再送を含め DONE と結果1件を確認する（同:7170、:7270）。要件は requirements/04-workflow.md:129–138。CI は .github/workflows/ci.yml:309 の browser_auth_http ignored tests。旧 fixture と同一の supervisorAccepted=false に対する Task・version・履歴不変の実 DB 対応は未確認。
- 報告（未検証）: IMPLEMENT の実 DB 対応は browser_auth_http.rs:1185 の check_integration_confirmation を呼ぶ同じ session_http テスト。実行中、必須 Artifact 欠落、未解決 Human Gate では保存状態を変えず拒否し、確認後 DONE・version 増加・状態履歴と Audit を確認する（同:1322、:1433）。別に crates/awop-control-plane/src/map_incremental_application_write.rs:470 の map_incremental_task_completion_and_rejection_are_transactional は verifierPassed=false で REVIEW 維持、充足時 DONE・履歴、再実行時 version 不変を確認し、CI selector は .github/workflows/ci.yml:321。旧ケースの直接 DB CHECK 両方向と失敗時の履歴不変がこれらで網羅されるとは確認できない。
- 報告（未検証）: Baseline の差は確認済み要件変更: requirements/04-workflow.md:251 は Phase 1 で Map 未同期のみを理由に DONE を止めず baselineMapUpdated=false と既存 Map Version を保持すると明記する。同文書:239 の従来条件および旧 implementationDone の true 前提は、この Phase 1 の判断と区別する。crates/awop-control-plane/src/workflow.rs:124 は baseline_map_updated を DONE predicate に含めない。一方、上記公開確認の DB fixture は true、Map 更新テストは false を true に更新してから DONE にするため、false のまま公開経路で DONE となり既存 Map Version を保持する実 DB 証拠は今回確認できなかった。これは機能欠落の証明ではない。
- 報告（未検証）: 追加 fixture 提案: browser_auth_http.rs の integration-confirmation 実 DB fixture で他の必要条件と有効な統合 Evidence を満たし baselineMapUpdated=false、既存 Map Version を設定する。公開確認後に DONE、false の保持、同じ Map Version、状態履歴と version を確認する。別ケースで verifierPassed=false を指定し、Task・条件・状態／工程履歴と Map Version が変わらないことを確認する。EXPLORE についても Supervisor 未受理の公開入力で同様に不変性を確認する。

## Follow-up

- 未確認とした条件について、指定された Rust 所有範囲の残るテストを精査し、既存テストがなければ提案 fixture を専用 PostgreSQL と必須 CI selector で検証する。
