# review-runner-worktree-finalizer-paths-dec02 実行Summary

- Task: review-runner-worktree-finalizer-paths-dec02
- Worker: slot-1
- Attempt: 30694fbf-6dc5-4fb4-ab19-fb53e74a5003
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-12-02T11:20:13.945Z

## 実行結果

固定版の旧Runner 84ab9b8と配布対象Rust Runner f25d5bcについて、指定7ファイルを製品操作ごとに分類した。通常起動でTask Hostが作られない既報の共通停止点と、独立して起動するRemote Cancel・復旧・保存済み結果配送を区別した。既存の比較結果は局所試験であり、実際の配布版からStagingまでの全経路の実証ではない。

## 変更Path

- なし

## 検証

- 固定コミットのソースと指定された既存比較資料の読み取り: 新規テストや外部接続は行っていない。通常の配布サービスはinstallation/mod.rs:192-206のservice引数で起動する。main.rs:606-623のVM境界はconfig.rs:14-29のtest-only引数に依存し、通常起動では存在しない。runtime.rs:666-703、installed_vm_task.rs:60-69によりTask HostはNoneとなる。runtime.rs:1147-1162、installed_finalizer.rs:309-310ではHostがないため新規Finalizer命令を取得するOwnedLaneがない。手動finalizeもruntime.rs:960-994のHost取得で停止する。以下のTask実行・Finalizer関連の停止はこの共通原因に属し、各ファイル固有の新規欠落として数えない。
- 旧Task Worktree作成・再利用と復旧の経路照合: task-worktree-lifecycle-support.ts：Worktreeの識別・状態・入力検証を担い、旧task-worktree-lifecycle.ts:43、317、413が作成・再利用に使用する。task-worktree-path.ts：パス境界・シンボリックリンク等を検査し、旧task-worktree-lifecycle.ts:64とtask-worktree-git.ts:18が使用する。Rustの通常Task入口は共通停止点に達する一方、別入口の復旧観測はrepository/worktree.rs:364、recovery/local.rs:200にある。worktree-upgrade.md:3-20とworktree-upgrade-cases.tsv:2-17の既存実測では、旧版作成の追跡ファイルに未ステージまたはステージ済み変更があるとRustはWorktreeConflict、旧形式のID省略ではBindingMismatchまたはWorktreeConflictとなる。ファイルとindexは保持された。Stagingでの受領から再開まで、および旧ID省略データの実機件数は未検証。
- 旧Finalizerの操作・Worktree所有権・通信の経路照合: git-finalizer.ts：COMMIT、push、ドラフトPR作成と操作結果の確定を実行し、旧runtime/remote-cancel-production-host.ts:1382とfinalizer-production-loop.ts:14から使われる。task-worktree-binding.ts：対象TaskのWorktree・binding取得、再検証、内容観測を行い、同host.ts:1384から使われる。finalizer-transport.ts：命令の検証・実行と結果送信を担い、同host.ts:1580が生成する。配布版で新しい自動命令と手動操作は共通停止点に属する。ただし保存済み結果の再送は独立し、runtime/installed_finalizer.rs:267-310がHostなしでも試みる。旧Worktree解決とRustの所有権再取得・Git操作前後の検査はworktree-upgrade.md:36に対応し、観測中に作業ファイルのみが変わる条件は未検証。
- 既存Finalizer比較の確認: runner-finalizer-results.md:3-13では、模擬Git・GitHub応答によるCOMMIT 494条件のうち20条件、ドラフトPR 250条件のうち8条件で返答に差があり、push 156条件は一致した。PR作成成功直後の確認失敗ではRustが失敗を確定し、再試行で既存PRを確認しない条件がある。COMMIT後の確認失敗では別の証拠で成功または未確定を返す差がある。同資料:22-26は、旧手動要求・未読結果をRustが消費しない既報の保存データ引継ぎ欠落を示す。これらは通常起動の停止と区別した既存の局所比較であり、実際の外部Git操作の全経路は未検証。
- Remote Cancelと再接続cleanupの別入口の照合: remote-cancel-finalizer.ts：取消しに伴うRevert PR作成やremote branch削除、操作記録・結果配送を担い、旧runtime/remote-cancel-loop.ts:23、303が生成する。Rustはruntime.rs:1164-1179からTask Hostとは独立したinstalled_remote_cancelを起動し、installed_remote_cancel.rs:316-340、355-391で認証・binding条件を満たせば保留処理と新規claimを試みる。実際のRevert・削除の配布版全経路は未検証。reconnect-reconcile-cleanup.ts：旧reconnect-reconcile.ts:736-812の停止・Worktree破棄・失敗状態集計と再開判定を補助し、旧production-host.ts:1333-1337、1646-1648が接続する。Rustはruntime.rs:314-320から独立したinstalled_cleanupを呼ぶが、recovery/installed_cleanup.rs:1はリモートまたはWorktreeを変更しないと明示する。両版の中断・再接続後の実cleanup結果の対応は、この静的照合だけでは未確定。

## Findings

- なし

## Follow-up

- Task Hostの通常起動接続が回復した後、実際のTask受領からWorktree作成・再利用、Finalizer命令の取得と結果配送までを通して検証する。
- 別入口のRemote Cancelと再接続cleanupについて、途中停止・再接続・再試行時の外部状態と結果配送を比較する。
- 旧Worktreeの引継ぎでは、追跡ファイル変更とbinding ID省略の対象データを含め、復旧から再開完了まで検証する。Finalizer観測中の作業ファイル変更も個別に確認する。
