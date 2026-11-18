# runner-finalizer-deleted-path-safe-design-20261104 実行Summary

- Task: runner-finalizer-deleted-path-safe-design-20261104
- Worker: slot-2
- Attempt: 7d742f37-bd4f-4eb6-9d84-07cbd58e6efa
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-04T09:09:32.736Z

## 実行結果

静的調査の結果、既存の ProcessRunner と Worktree binding だけでは、hash-object の不在による失敗を無関係な Git 失敗から安全に区別できない。fallback の削除・リネームを復元するには、パス解決と Git の失敗原因を同じ信頼できる観測境界で扱う API の追加が必要。通常の lifecycle 経路は別の workflowContent 観測を使う。

## 変更Path

- なし

## 検証

- 指定範囲のソース、テスト、要件、Ticket、前回 Summary の静的確認: 実施。Git コマンド、テスト、外部接続は実行していない。

## Findings

- 報告（未検証）: 確認した事実: src/runtime/remote-cancel-production-host.ts:1395 は process ports と lifecycle resolver を組み合わせる。src/finalizer/task-worktree-binding.ts:92 は常に workflowContent を付け、observe は lifecycle boundary と固定 base commit を使って observeTaskWorkflowContent を呼ぶ。src/finalizer/process-ports.ts:534 はこの capability を優先し、HEAD・branch・status を再確認する。src/finalizer/git-finalizer.ts:34 と :458 は workflowContent がない binding も正式に受け入れる。
- 報告（未検証）: fallback を使う確認済みの呼び出しは、tests/finalizer/git-finalizer.test.ts:626 の独自 binding と、tests/integration/awop-04-13-runner-workflow.test.ts:459 で意図的に capability を外した legacy binding。後者は workflow digest と v3 digest の不一致による安全停止を確認するテストであり、削除・リネームの fallback 成功を実利用している証拠ではない。指定範囲では capability なしの実運用 resolver は確認できなかった。ただし optional binding 契約と v3 digest の既存利用者は排除できず、fallback を不要と断定できない。
- 報告（未検証）: 確認した事実: src/finalizer/process-ports.ts:129 の status parser は削除先と rename 元を missingAllowed とするが、:446 の mode 観測は hash より先に実行され、未追跡扱いの旧パスで失敗する可能性もある。:552 の hash-object は非ゼロを UNKNOWN にするため正当な欠損も停止する。FinalizerProcessResult は終了コード、stdout、粗い failureCode しか持たず、通常の exit 1 や stderr 分類では欠損と別の失敗を識別できない。任意例外の code や stdout を欠損の証拠にしてはならない。
- 報告（未検証）: 実装案: 信頼できる macOS 向けの専用観測 capability を追加し、検証済み Worktree root のディレクトリ FD を保持して各親を openat と O_DIRECTORY・O_NOFOLLOW で相対的に開く。固定した親 FD に対する最終パスの操作で得た ENOENT だけを候補とし、途中の symlink、権限、I/O、root 交換、サポート外のエントリは UNKNOWN とする。文字列 path の逐次 lstat や最終要素だけの O_NOFOLLOW は親の交換を防がない。
- 報告（未検証）: 同じ capability 内で Git の hash 処理とエラー分類を一体化する必要がある。具体的には、管理された Git 実装または専用 helper が対象 path の安全な相対 open と hash/filter 処理を担当し、認証失敗、対象 open の確定 ENOENT、その他の Git・filter・spawn・timeout・signal 失敗を排他的な構造化結果として返す。ENOENT は対象 open 以外の処理が正常に完了した場合に限る。Git の一般 stderr を C locale で文字列照合する方式は、別の失敗との同時発生を証明できない。既存の通常の git hash-object に対する単なる事後 lstat や error wrapper では、この契約を実現できない。
- 報告（未検証）: 提案する結果型は成功した object ID、確定した対象欠損、認証失敗、その他の不明を分ける専用 union とする。専用 helper の型付き結果は helper 自身の管理された IPC と終了状態に束縛し、任意の注入 process runner の自由な error property を根拠にしない。既存の FinalizerProcessResult をそのまま拡張して任意の caller から欠損を自己申告させるだけでは信頼境界を満たさない。helper の追加は将来の変更であり、本依頼の write_scope は空。
- 報告（未検証）: 観測順序の提案: binding・HEAD・branch・status・index を従来どおり検証し、各 path の構文と status 上の削除適格性を別々に確認する。mode 観測は確定欠損に対して no-index diff を要求しないよう整理する。認証失敗を優先して安全停止し、確定欠損かつ削除適格のときだけ v3 entry から除外する。それ以外の失敗、不正 hash、競合は UNKNOWN とし mutation しない。存在する rename 元は除外せず通常どおり hash する。成功時は mode・path・Git object ID による v3 digest を維持し、既存の staged tree と commit tree の照合を保つ。
- 報告（未検証）: 制約: descriptor 相対走査は Worktree 外への symlink 追跡を防げるが、並行変更に対するスナップショットの原子性までは与えない。root と必要な directory/file identity の前後検証、および HEAD・index・status の再観測で変化を検出し、不確実なら停止する。検証と mutation の間の完全な排他は別途必要であり、既存の staging・commit tree 照合も維持する。既存 hash-object の --path による filter、symlink、gitlink、mode の意味を helper が再現できない場合は、そのケースを UNKNOWN にし、互換性検証まで対応済みと主張しない。
- 報告（未検証）: 再利用可能性: src/repository/task-worktree-lifecycle.ts:348 の execution boundary は root identity と lifecycle を検証するが、内部 directory FD を固定しない。src/runtime/task-workflow-host.ts:108 の観測は base blob を使って削除を表現し、二回走査するが、親 path の逐次 lstat・realpath と後続 open の間に交換窓があるため、競合に強い欠損証明としてそのまま流用できない。workflow manifest digest と fallback の v3 digest も別物。
- 報告（未検証）: 別件の到達可能な finding: src/repository/task-worktree-git.ts:145 は missingAllowed 時に hash-object の任意の例外を MISSING にする。observeTaskWorktreeGit は :204 から呼ばれ、src/runtime/task-checkpoint-host.ts:131 の worker を通じて production host の checkpoint に到達する。削除と無関係な Git 失敗を欠損扱いし、実際には測定できなかった checkpoint digest を確定し得る。Finalizer の fallback とは別経路・別 digest なので独立して修正と検証が必要。
- 報告（未検証）: fake の検証案: 削除・rename 元の確定欠損と再出現、コピー元、通常ファイル、mode、staged／unstaged を確認し、削除後の digest と同一内容の clean baseline、rename 後の destination 内容を照合する。欠損と同時の filter/Git 失敗、認証、timeout、signal、spawn 失敗、不正成功値、偽の error property、権限エラー、親交換、root 失効は UNKNOWN または認証安全停止とし、add・commit・push・PR が呼ばれないことを確認する。workflowContent 優先、binding 不正時の検証順序、checkpoint の同種失敗も個別に検証する。
- 報告（未検証）: 後続の grouped real-Git 検証案: macOS の一時 repository で未 stage／stage 済み削除、rename、元パス再作成、filter 失敗、権限エラー、親 directory と symlink の競合、staging 前後と commit tree の digest 一致を検証する。helper のビルド・配布と実 Git の filter・symlink 互換性も対象とする。fake テストの成功だけを実 Git や競合安全性の証拠にしない。

## Follow-up

- 専用 capability の所有場所、管理された Git/helper の配布方法、および legacy binding 利用者の実態を、実装着手時に確認する。既存 API のまま安全な完全対応ができるとは判断していない。
