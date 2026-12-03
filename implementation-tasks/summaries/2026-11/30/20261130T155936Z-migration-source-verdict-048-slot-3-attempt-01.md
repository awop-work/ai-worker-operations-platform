# migration-source-verdict-048 実行Summary

- Task: migration-source-verdict-048
- Worker: slot-3
- Attempt: d12c00e9-9df7-47e4-b063-2b45ff2a528e
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T15:59:36.159Z

## 実行結果

固定版 26d9455 と 81a55d6 のソースを比較した。15ファイルを個別に記載したが、全分岐の照合は完了していない。特に配布版では、Revert結果の受信後に追加確認を待たず終端処理へ進む経路を確認した。

## 変更Path

- なし

## 検証

- git cat-file、git show、git grep、git ls-tree: 指定された両コミットを確認し、対象ソースと呼出元を読み取り専用で調査した。テストは実行していない。

## Findings

- 報告（未検証）: 1 | 保留 | 旧:src/control-server/runner-transport/remote-cancel-transport.ts:173 | 配布:crates/awop-control-plane/src/runner_remote_cancel_claim.rs:235、runner_remote_cancel_result.rs:367、runner_remote_cancel_post_revert.rs:81、runner_session.rs:221 | Claim・結果・Revert後確認のHTTP入口は接続されている。旧の認証失効、無効入力、Claim失敗時の各応答と副作用の全分岐は未照合であり、各ハンドラと旧repositoryのエラー処理の突合が必要。
- 報告（未検証）: 2 | 保留 | 旧:src/control-server/task-assignment/cancel-audit-boundary.ts:151、:383、:426 | 配布:crates/awop-control-plane/src/runner_remote_cancel_terminal.rs:149、crates/awop-control-plane/src/cancel.rs:39 | 旧は監査理由・識別子・安全なメタデータを検証してappendする。配布の終端監査記録は確認したが、旧Cancel開始時の監査および不正理由・append失敗時の挙動に対応する通常起動経路は未確認。
- 報告（未検証）: 3 | 保留 | 旧:src/control-server/task-assignment/cancel-offline-race-recovery.ts:13、:950、:1022 | 配布:crates/awop-control-plane/src/availability_cleanup.rs:83、crates/awop-control-plane/src/browser_dashboard_execution.rs:215 | 旧は純粋な判定として60秒待機、最大4回・5秒間隔のcleanup、受信・利用可能化の制限を返す。配布ではcleanup完了の確認と表示を確認したが、待機・再試行のスケジューリングと競合時の全決定の対応は未確認。
- 報告（未検証）: 4 | 保留 | 旧:src/control-server/task-assignment/cancel-review-remote-handoff.ts:287、:348 | 配布:crates/awop-control-plane/src/runner_remote_cancel_claim.rs:112 | 旧はCANCEL決定、対象・version・依存関係・payload digestを検証してhandoffを準備する。配布のClaimは既存handoffと決定済Review、Task、Execution、Snapshot、予約の整合を検証するが、handoffの生成入口とdigest計算の対応は未確認。
- 報告（未検証）: 5 | 一部欠落 | 旧:src/control-server/task-assignment/cancel-review-state-machine.ts:316、:421 | 配布:crates/awop-control-plane/src/runner_remote_cancel_claim.rs:126、crates/awop-control-plane/src/cancel.rs:39、配布crates/awop-control-plane/srcのCancel関連探索 | 旧はSnapshotと5種の観測対象を比較し、観測欠落もReviewにし、KEEP_CHANGESとCANCELの状態・予約を分岐させる。配布では決定済ReviewをClaim時に読むが、比較と選択を作成・適用する通常起動経路を確認できていない。全探索と呼出元の追加確認が必要。
- 報告（未検証）: 6 | 一部欠落 | 旧:src/control-server/task-assignment/cancel-state-machine.ts:643、:1623 | 配布:crates/awop-control-plane/src/cancel.rs:39、crates/awop-control-plane/src/lib.rs:42、crates/awop-control-plane/src/cancel_safety_outbox.rs:66 | 状態・version・Execution・権限・Claimの純粋な判定はRustにあるが、crates内でその関数の製品呼出元を確認できなかった。旧のCancel開始transactionによるExecution失効、Claim・Lease解放、Queue除去、監査を一体で行う対応経路は未確認。
- 報告（未検証）: 7 | 保留 | 旧:src/control-server/task-assignment/cancel-terminal-transaction-contract.ts:96、:127、:155 | 配布:crates/awop-control-plane/src/runner_remote_cancel_terminal.rs:220、:231 | 旧はRemoteとIntegratedの終端入力、結果、transaction port、エラーを定義する。配布には両経路の内部関数があるが、WAITING・既適用・競合など旧の各結果契約との対応は未照合。
- 報告（未検証）: 8 | 一部欠落 | 旧:src/control-server/task-assignment/cancel-terminal-transaction-effects.ts:34、:66、:182 | 配布:crates/awop-control-plane/src/runner_remote_cancel_terminal.rs:111、:149、:172 | 配布は予約解放、監査、依存Task通知をtransaction内で行う。一方、旧の期待予約version照合は、配布の一括予約更新には見当たらない。競合の扱いは配布側の呼出transactionとロックをさらに確認する必要がある。
- 報告（未検証）: 9 | 一部欠落 | 旧:src/control-server/task-assignment/cancel-terminal-transaction-evidence.ts:49、:455、:575 | 配布:crates/awop-control-plane/src/runner_remote_cancel_terminal.rs:16、:231、crates/awop-control-plane/src/runner_remote_cancel_result.rs:344 | 旧はRemote証拠とRevert後のBinding・Evidence・Snapshotを照合する。配布はRemoteのClose/Delete証拠を照合するが、Revert結果成功直後にapply_revertを呼び、後続確認前でも終端へ進む。apply_revertの証拠にはRevert結果のIDを使い、post_revert_snapshot_idはnullである。
- 報告（未検証）: 10 | 保留 | 旧:src/control-server/task-assignment/cancel-terminal-transaction-input.ts:34、:93、:176、:199 | 配布:crates/awop-control-plane/src/runner_remote_cancel_result.rs:367、crates/awop-control-plane/src/runner_remote_cancel_terminal.rs:253 | 旧は入力の識別子、version、期待予約versionとreadinessを解析し、Serializable retry条件も定義する。配布はRunner入力をparseし終端状態を照合するが、入力拒否・retry・未準備時の全分岐は未照合。
- 報告（未検証）: 11 | 一部欠落 | 旧:src/control-server/task-assignment/cancel-terminal-transaction.ts:67、:143、:168、:278 | 配布:crates/awop-control-plane/src/runner_remote_cancel_result.rs:344、crates/awop-control-plane/src/runner_remote_cancel_terminal.rs:253 | 旧は証拠未準備ならWAITINGとし、準備後に証拠検証、予約解放、状態履歴、監査、通知を適用する。配布でも終端の状態変更と通知はあるが、Revert結果成功直後に後続確認を待たずCANCELEDへ遷移し得る。結果記録はその前にcommitされる。
- 報告（未検証）: 12 | 保留 | 旧:src/control-server/workflow/dashboard-cancel-cleanup-read.ts:250、:633、:727 | 配布:crates/awop-control-plane/src/browser_dashboard_execution.rs:138、:215、crates/awop-control-plane/src/availability_cleanup.rs:10 | 配布は最新観測からcleanup失敗、試行数、PAUSED・AVAILABLE等を表示し、旧形式の複数のフィールド名も扱う。旧データの全alias、観測の優先順位、矛盾・不正値時の表示については比較が未完了。
- 報告（未検証）: 13 | 保留 | 旧:src/control-server/workflow/finalizer/cancel-revert-evidence-contract.ts:95、:115、:167、:188 | 配布:crates/awop-control-plane/src/runner_remote_cancel_revert.rs:6、crates/awop-control-plane/src/runner_remote_cancel_post_revert.rs:174 | 旧はBinding、Revert後証拠、readinessと失敗コードを定義する。配布にはDB上のBindingと確認記録があるが、旧の公開される失敗分類と全状態の対応は未照合。
- 報告（未検証）: 14 | 保留 | 旧:src/control-server/workflow/finalizer/cancel-revert-evidence-input.ts:174、:566、:822、:935 | 配布:crates/awop-control-plane/src/runner_remote_cancel_revert.rs:21、crates/awop-control-plane/src/runner_remote_cancel_post_revert.rs:117、:202 | 旧は保存済み証拠の複数形状、対象とSnapshotの一致、直接base revertの拒否、Binding状態を検証する。配布にも現行証拠・対象・Snapshotの検証があるが、旧保存データの別名・ネスト形式と直接revert拒否の全分岐の対応は未確認。
- 報告（未検証）: 15 | 一部欠落 | 旧:src/control-server/workflow/finalizer/cancel-revert-evidence.ts:87、:273、:333 | 配布:crates/awop-control-plane/src/runner_remote_cancel_post_revert.rs:163、:259、crates/awop-control-plane/src/runner_remote_cancel_result.rs:348 | 旧はBindingを作成し、Revert後Snapshot・証拠とdone conditionsの再確認を満たしてREADYにする。配布は後続確認でBindingを更新する経路を持つが、結果受信時点でも終端処理を呼ぶため、その確認を終端の必須条件としていない。

## Follow-up

- 保留項目について、旧の全失敗分岐と配布側の生成・通常起動経路、既存データ形式、transaction境界を追加で突合する。
- Revert結果受信後の終端遷移と、後続確認失敗時に残るDB状態を固定版ソースで追跡し、判定を確定する。
