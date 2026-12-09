# g2-explore-followup-release-parity-review 実行Summary

- Task: g2-explore-followup-release-parity-review
- Worker: slot-1
- Attempt: e9386eef-be22-4c2e-9c4e-4662214e17e9
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-06T15:29:56.030Z

## 実行結果

配布コミット 7712161 の製品経路と旧 TypeScript 試験を照合した。Rust には探索後の4分岐の処理があるが、指定された PR #177 attempt 2 の実行記録は提示・参照されていないため、その CI の実行結果との対応は確認できなかった。Rust の既存 DB 試験で成功が明示される探索後分岐は NO_ACTION であり、他の3分岐には永続結果を確認する追加試験が必要。

## 変更Path

- なし

## 検証

- git diff --stat 31f11a0 7712161: 成功。差分統計の出力なし。
- git show 7712161:<指定された control-plane の各ファイル>: 読み取り専用で旧試験、Rust 製品経路、Rust HTTP DB 試験、CI 定義を確認。DB の再実行はしていない。

## Findings

- 報告（未検証）: 旧試験の共通結果: tests/integration/awop-04-13-result-continuation.test.ts:473 の4分岐試験では、探索結果送信後は親 Task が IN_PROGRESS、Supervisor 受理後は DONE。全分岐で完全一致の再送を受け入れ、別 Result ID と同一 ID での変更を拒否し、Verification Snapshot は作られない。Ticket の implementation-tasks/04-workflow/tickets/AWOP-04-13-C1-result-continuation.md は attempt-18 の Explore 全4分岐の実 DB 成功を記録しているが、これは指定 CI attempt の記録ではない。
- 報告（未検証）: NO_ACTION: 旧試験は子 Task 0、Gate 0 を確認。Rust の crates/awop-control-plane/tests/browser_auth_http.rs:6133 は HTTP 経由で受理後 DONE、Result 1件、完全一致再送、変更再送拒否、Task・Gate・Snapshot 件数不変を確認する。既存 Gate が開いている間の拒否も確認する。
- 報告（未検証）: EXPLORE: 旧試験は子 Task 1件、担当者が探索元の本人、Gate 0 を確認。Rust の crates/awop-control-plane/src/runner_workflow_explore_done.rs:77 と :116 は探索子 Task を作り、:287 は READY と本人担当者を保存する。指定 Rust HTTP DB 試験には、この分岐の成功後の子 Task・担当者・証拠・再送を確認するケースが見当たらない。
- 報告（未検証）: HUMAN_GATE: 旧試験は子 Task 0、親 Task の Gate 1件、親 Task DONE を確認。Rust の runner_workflow_explore_done.rs:80 は本人向け Gate の作成を呼び、その後に証拠保存と親 Task 完了を行う。browser_auth_http.rs の探索後 HUMAN_GATE は NO_ACTION の変更再送としての拒否であり、分岐成功と Gate 永続化の証拠ではない。
- 報告（未検証）: IMPLEMENTATION: 旧試験は子 Task 1件、担当者が本人、Gate 0 を確認。さらに同ファイル:508 の別試験は子作成失敗時の Task・証拠・Result・履歴の rollback、成功時の RUNNER 証拠件数、再送後の永続状態不変を確認する。Rust の runner_workflow_explore_done.rs:77、:179、:287 に子 Task 作成経路があり、browser_auth_http.rs:6096 は入力に担当者を指定する試みの拒否を確認するが、正常な子作成と rollback は確認していない。
- 報告（未検証）: 証拠の共通経路: Rust の runner_workflow_explore_result.rs:273 は発行済み探索 Command に照らして結果・証拠を検証し、runner_workflow_explore_done.rs:349 は保存済み元 Result と証拠を照合する。同ファイル:461 は受理済み RUNNER 証拠と nextAction を保存する。旧4分岐ループ自体は各分岐の証拠行の内容を直接 assert しておらず、証拠件数の明示確認は別の IMPLEMENTATION 試験にある。
- 報告（未検証）: CI 定義上、.github/workflows/ci.yml:180 は ignored を含む Rust browser_auth_http DB 試験を実行対象にし、:285 付近は旧 TypeScript continuation DB 試験を別 Gate に指定する。これは実行設定の証拠であり、PR #177 attempt 2 の実行成功、対象 commit、個々の試験結果の証拠ではない。

## Follow-up

- PR #177 の同一 Run attempt 2 について、対象 commit と Rust database contract tests および TypeScript continuation gate の結果を示す限定記録を提供してほしい。外部サービスには接続していない。
- 追加試験案: browser_auth_http.rs の既存 Explore→Supervisor DB fixture と report・effects 照会を再利用し、EXPLORE、HUMAN_GATE、IMPLEMENTATION を独立した fixture 状態で実行する。各分岐で親 DONE、子 Task の種別・READY・本人担当、Gate、RUNNER 証拠と nextAction、完全一致再送と変更再送後の件数・内容不変を確認する。IMPLEMENTATION は子作成失敗時の Result・証拠・親状態の rollback も確認する。
