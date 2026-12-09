# review-r4-checkpoint-receipt-import 実行Summary

- Task: review-r4-checkpoint-receipt-import
- Worker: slot-1
- Attempt: d62048e4-07b7-44d5-8a9e-a5d5e04a2827
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-04T16:21:46.851Z

## 実行結果

旧Receiptを通常再開へ接続する候補経路と既存fixtureを特定した。変更済み旧Worktreeを安全に所有し続けるには、ReceiptとJournalに結び付いた限定的な検証証拠を再開後のWorktree取得まで引き継ぐ必要がある。証拠の永続化方法と旧・現行digestの完全互換性は未確定。

## 変更Path

- なし

## 検証

- git show 84ab9b8 の対象ソース、rg、sed による指定範囲の読み取り: 旧実装、現行の再開・Worktree経路、関連fixtureを確認。契約に従いテストと変更操作は実行していない。

## Findings

- 報告（未検証）: 観測: 旧runner@84ab9b8のsrc/execution/runner-task-ingress.ts:322-373は、intent.action=CHECKPOINT、intent.commandId、intent.checkpointCommandを持つJournal操作を受け付け、Checkpoint保存後にsourceの停止とJournal完了を待ち、associateNormalResultの結果を保存する。src/runtime/task-checkpoint-host.ts:316-339,465-479は保存済みCheckpointとGit状態を再確認し、checksum、Git digest、identity、stopおよびcompletedOperationを持つReceiptを結果へ付ける。同ファイル:495-547はSUCCEEDED行、結果そのもの、CheckpointとReceiptのidentity・checksum・保存時刻・Git状態、completedOperationとcheckpointIdを照合する。
- 報告（未検証）: 観測: 現行crates/awop-runner/src/recovery/local.rs:64-189のRecovery::readは旧ExecutionのEXECUTE行とworkflow、承認済みtaskContract、現在の登録・一意なRepository Bindingを必要とし、新Sessionへの切替と復元世代を確認する。同ファイル:192-285のstopped、observe_git、check_journalが停止、Git、操作履歴を検証するが、stoppedはRustのstop.jsonを要求し、normal::recorded_as_pendingはintent.action=NORMAL_CHECKPOINTとintent.payloadを要求する（runtime/lease_checkpoint.rs:300-334、runtime/lease_checkpoint/normal.rs:384-405）。旧行はそのままでは両条件を満たさない。
- 報告（未検証）: 観測: runtime/task_cli.rs:328-373は対象Task・前Execution・clientと認証済み状態を確認し、recovery_session::validate_resumeで停止・Git・Journalを検証してからresume_operationに同一の操作IDを保存する。送信後は新Executionの応答を照合し、再検証してclaim文書を更新し、Recovery::retireでJournalを整理してCheckpointを保存・退役する（同ファイル:399-432、runtime/recovery_session.rs:37-49,89-127）。未確認の外部操作はrecovery/local.rs:277-284で拒否される。
- 報告（未検証）: 観測: recovery/local.rs:196-229はBindingからScopeを作りobserve_recovery_worktreeを呼ぶ。repository/worktree.rs:376-428は導出済みパス・branch、Git listing、HEAD、物理パスとBindingを確認し、verify_checkout後にGit状態を観測する。system_worktree.rs:283-323,349-364ではready markerのない旧checkoutはindexと作業ファイルがHEADに対してcleanであることを要求するため、正当な変更済み旧Worktreeも拒否される。通常の実行取得はruntime/worktree_host.rs:206のWorktreeLifecycle::prepareであり、finalizerはinstalled_finalizer/ownership.rs:195-237でopen_existingを別途呼ぶ。
- 報告（未検証）: 提案: Recovery::readの既存Binding・workflow・世代検証を残したうえで、旧CHECKPOINT行専用の検証を追加する。Journalから取得したSUCCEEDED行のresult.checkpointReceiptを正規parseし、旧行のcommandId・operationId・checkpointCommand、SAFE_STOP、Receiptの全identity・stop・resultId・checkpointId、Checkpoint checksum・savedAt・base・branch・digest、taskContract、存在するcompletedOperationと対応行を照合する。該当行と保存時pendingが一致する場合に限り、check_journal内の一時的な行投影に旧checkpointCommandを使い、その後も既存のcommand_snapshot比較とunconfirmedExternal拒否を通す。旧Receiptを停止の証拠として使用し、未検証のstop.jsonを生成して一般的な停止確認に化けさせない。
- 報告（未検証）: 提案: dirty旧checkout向けには通常verify_checkoutの条件を緩めず、上記で検証したReceipt、元Checkpoint、現在のBindingから導く限定証拠をobserve_recovery_worktreeへ渡す別経路を設ける。linked metadata、index、導出パス、listing、HEAD、物理identityとBindingを検査し、現在のstatus・index・変更ファイルを観測してReceiptおよびCheckpointのdigestと完全一致させ、検証前後の状態変更を拒否する。証拠は同じWorktreeの取得時にも使い、通常prepareおよびfinalizerのopen_existingで同一性を再検査する必要がある。ReceiptやJournalだけから任意パスを選ばせない。
- 報告（未検証）: 提案: 更新順は、既存recovery guard下で旧Receiptと現在のWorktree・Journalを照合し、既存resume_operationで操作IDを固定、通常の認証済みRESUMEを送信、応答後に同じ照合を再実行し、claim文書の保存後にCheckpointを退役する。退役後の実行取得・プロセス再起動・finalizerにも同じ検証済み所有権を渡す仕組みが必要であり、その保存と再検証が確立する前に恒久的な汎用ready markerを発行する案は採れない。
- 報告（未検証）: 利用可能なfixture: runtime/lease_checkpoint.rs:380以降のsaved_checkpoint_requires_owned_stop_and_matches_before_retrying_cleanupは通常CheckpointのReceipt再利用、停止、Session切替、Journal・Git差分、resume操作IDを扱う。repository/system_worktree.rs:423以降のregistered_but_unmaterialized_worktree_is_rejectedと同:593以降のactual_git_lifecycle_recovers_an_issued_worktree_after_restartは途中作成拒否と再起動後のdirty Worktree保持を扱う。repository/worktree.rs:918以降のopen_existing_requires_consent_identity_and_preserves_baseline_and_fenceはBinding・所有権の検証に使える。これらを旧形式の実Receipt、stagedとunstagedの同時変更、途中作成、別Binding、digest相違、外部操作未確認、再起動と再試行のケースへ拡張する。

## Follow-up

- 旧TypeScriptとRustのdigestは双方ともawop-git-content-v1、status、index、変更ファイルのhashを使うが、すべてのGit出力・文字列・例外ケースで完全互換とは未検証。旧版で生成した実形式のfixtureを用意し、境界ケースを照合する。
- Checkpoint退役後も同じReceiptに基づく所有権をprepareとfinalizerの両方で再検証できる永続証拠の形式、原子的な更新順序、再起動時の復旧を設計・検証する。現時点では最小の実装経路を確定できない。
