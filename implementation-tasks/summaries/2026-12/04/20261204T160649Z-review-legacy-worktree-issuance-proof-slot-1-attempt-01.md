# review-legacy-worktree-issuance-proof 実行Summary

- Task: review-legacy-worktree-issuance-proof
- Worker: slot-1
- Attempt: dbd5c2fe-b74c-47d5-8b0c-348fe76cca78
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-04T16:06:49.796Z

## 実行結果

旧Runnerの発行済みWorktreeとCheckpointを結び付ける処理、および現行Rustの再開照合を確認した。正常に発行されたCheckpoint Receiptは旧Runnerが保存後の照合まで完了した根拠になるが、現存するWorktreeがその時の物理実体であることを証明する情報は確認できなかった。対象の永続データ自体は提示されておらず、今回の個別Worktreeの発行完了は確定できない。

## 変更Path

- なし

## 検証

- git show 84ab9b8 の対象 src、現行 crates/awop-runner/src、指定要件・Summaryの読み取り: 完了。DBやWorktreeの変更、外部通信、テスト実行は行っていない。
- git status --short: 既存の多数の変更と未追跡ファイルを確認。現行Rustの判断はこの作業ツリーのスナップショットに基づく。

## Findings

- 報告（未検証）: 観測事実: 旧84ab9b8の src/repository/task-worktree-lifecycle.ts:412 は通常の git worktree add -b を実行し、成功後に一覧、branch、path、filesystem identityを照合してhandleを発行する。同ファイル:310では、既存Worktreeも一覧とidentityを照合してhandleを発行するため、Checkpointの存在だけから今回のaddが成功したとは断定できない。
- 報告（未検証）: 観測事実: 旧84ab9b8の src/runtime/task-checkpoint-host.ts:264,293 は、ACTIVE lifecycle recordとTask・Project・Repository・Runner・owner・Binding・worktree ID/pathを照合し、GitのHEAD、branch、path、status、content digestを観測する。保存前に二度観測し、保存後に読み戻して再観測する（同:452,549）。Checkpoint単体は保存後の検証失敗前にも書かれ得るため、単体の存在と発行済みReceiptは区別する必要がある。
- 報告（未検証）: 観測事実: 旧 src/runtime/task-checkpoint-host.ts:316,477 は、保存済みCheckpointのchecksum、Git digest、base、branch、時刻とExecution identityをReceiptに結び付け、安全停止結果へ関連付ける。復元時はJournalの結果・identity・ReceiptとCheckpointを再照合する（同:495）。したがって真正な該当Receiptと整合するJournal結果は、旧Runnerが発行済みhandleを使い、Checkpoint保存後の照合まで通過したことの有力な永続根拠となる。ただし実データの存在や真正性は未確認。
- 報告（未検証）: 観測事実: 旧 src/recovery/checkpoint.ts:48,65 の永続フィールドはGitのbaseCommit、branch、worktree、status、contentDigest、Execution identity、contract、commands、checksum等であり、発行時のworktree directoryやGit管理ディレクトリのdevice/inodeは含まない。checksumは整合性検査であり、単独では発行元の認証や物理実体の連続性を証明しない。
- 報告（未検証）: 観測事実: 現行 crates/awop-runner/src/recovery/local.rs:65 はCheckpoint checksum、旧Execution/session/generation、Journalのworkflowと承認済みcontract、現在の一意なBindingを照合する。同:196と repository/worktree.rs:379 は独立に導出したpath・branch、Git一覧、実体identity、現在のGit状態を確認し、保存済みbase・branch・status・digestと比較する。identityの再確認は観測中の差し替えを検出するが、Checkpoint保存後から観測開始前の同内容・同名差し替えは識別できない。
- 報告（未検証）: 観測事実: crates/awop-runner/src/repository/system_worktree.rs:130 はlinked worktreeの.gitファイル、共通Git directory、worktrees配下の管理directoryを照合する。同:283,350では完了markerのない旧Worktreeについて実indexとHEAD、独立indexを使った作業ツリーとHEADの一致を要求するため、正当なステージ済み・未ステージ変更も拒否する。現行作成は同:375で --no-checkout の後、独立indexによるcheckout、実indexの公開、検証、marker公開を順に行う。Git管理directory・HEAD・indexの存在やbranch一覧はリンクと状態の根拠だが、途中停止や同名再作成を一意に排除する発行記録ではない。
- 報告（未検証）: 提案: 変更範囲は通常再開経路の既存Worktree検証に限定し、信頼できる旧Receipt／Journal／Checkpointの結合と現在のBinding・Git状態照合を前提にする。ただし、それらは発行時から現在までの物理連続性を証明しないため、同名差し替えの排除を要件とするなら、別途その連続性を示す信頼可能な証拠または明示的な復旧判断が必要である。単にdirty拒否を外す、またはGit管理情報の存在だけでmarkerを付ける方法は根拠不足。作業ファイル、実index、branchは書き換えず、観測には独立indexを使う。
- 報告（未検証）: 未解決: 対象のCheckpoint、Receipt、Journal、Binding、Git管理情報の実物と取得経緯は指定範囲に提示されていない。旧Receiptが存在しても同内容の差し替えは排除できず、今回の対象について発行完了と現物の連続性を確定できない。

## Follow-up

- 対象の旧Checkpoint、対応するReceiptとJournal結果、BindingおよびGit管理情報について、秘密値・Raw Log・ローカル絶対Pathを露出しない形で照合可能な証拠を提示する。
- Checkpoint保存後の物理実体の連続性を示す追加証拠が存在するか確認する。存在しない場合は、同名差し替えを排除できないケースの復旧判断を仕様として決める。
