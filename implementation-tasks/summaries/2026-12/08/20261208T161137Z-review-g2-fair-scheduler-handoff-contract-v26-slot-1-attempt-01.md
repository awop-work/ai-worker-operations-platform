# review-g2-fair-scheduler-handoff-contract-v26 実行Summary

- Task: review-g2-fair-scheduler-handoff-contract-v26
- Worker: slot-1
- Attempt: 44fd6449-9afe-4227-a9aa-94d9963d3aaf
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-08T16:11:37.839Z

## 実行結果

旧Schedulerの候補選択・引渡し・復旧を静的に照合し、Rustで再利用できる関数と最小統合試験を整理した。候補ディレクトリにはGitメタデータがなく、指定のv26コミット610178b3を確認できなかったため、候補ソースの同一性を含む最終判定は保留する。

## 変更Path

- なし

## 検証

- git diff --stat 26d945574c2 -- <指定された旧Queue・測定・統合試験のパス>: 差分なし。旧版の指定範囲はコミット26d945574c2と一致。
- git cat-file -t 610178b3: 利用可能な旧版・control-planeのGitオブジェクトに存在しない。候補ディレクトリにもGitメタデータがなく、v26との同一性は未確認。
- diff -qr <旧版Queueディレクトリ> <候補Queueディレクトリ>: 差分なし。DB実行・コード変更は行っていない。

## Findings

- 報告（未検証）: 【観測】旧版の queue-repository-operations.ts:221,374 は現行restore generation、QUEUED、eligibleAt以下を読み、projectId・enqueuedAt・queueSequence・taskId順で候補を組み立てる。Safety永続候補を先に投入してから通常候補を選ぶ。候補選択自体はClaim作成や受領意思を意味しない。
- 報告（未検証）: 【観測】同ファイル:259,374 は権威あるWAITING状態を調べ、対象Assigneeの通常候補を遮断する。再開可能なWAITINGはProjectごとに一件を通常候補の先頭へ置き、Project間の公平選択に参加する。不完全なWAITING投影は無関係なProject全体を停止しない。receipt_waiting_admission.rs:120のallowsは受領時の判定であり、Schedulerの候補生成そのものではない。
- 報告（未検証）: 【観測】queue-scheduler.ts:310,400 はProjectをlocaleCompareで並べ、前回cursorの次から選ぶ。消えたcursorはJavaScript文字列順の比較で次の位置を探す。peekはcursorを進めず、queue-repository.ts:1120,1200 はTransaction成功後だけcommitする。候補側 assignment.rs:128 のfair_project_selectionは並び済みProject bucketを要求する純粋関数であり、呼出し箇所は同ファイルのUnit Testのみ。旧版と同じProject順を呼出し側が供給する必要がある。
- 報告（未検証）: 【観測】queue-repository.ts:1140-1200 は同一Transaction内でhandlerを呼ぶ。通常TASKはhandler成功後にfinalizeTaskHandoffを行い、QUEUED・同version・同generationならDEQUEUEDへversionを1増やし、handlerが既に同じ更新を行った場合もversion+1を受け入れる。WAITING_RESUMEはこのQueueEntry更新を行わない。handler失敗時はTransactionをロールバックしcursorを進めない。
- 報告（未検証）: 【観測】queue-repository-operations.ts:527 の起動時復旧は、現行generationのDEQUEUED行のうちTaskがREADYで未解放のACTIVE／WAITING ClaimがないものだけをQUEUEDへ戻し、dequeuedAtを消してversionを増やす。queue-repository.ts:1093,1128 は通常のdequeue／dispatch前に復旧し、失敗時は再試行対象に戻す。Safety引渡しはmarkDispatched、handler、永続ackをTransaction内で行い、失敗時はメモリQueueへ戻す。
- 報告（未検証）: 【観測】候補の browser_task_receipt.rs:124 と runner_task_receipt.rs:292 はProject・Task等を指定された明示的な受領経路である。後者のeligibility:181はProject内先頭Queue行、認可、依存等を確認するが、サービス全体の公平候補選択ではない。対象範囲内でfair_project_selectionの製品呼出しは確認できない。範囲外の呼出しの有無は未確認。
- 報告（未検証）: 【観測】scripts/load/database-queue-dispatch-measurement.ts:28 は渡されたhandlerで既存dispatchNextを最大8回逐次呼ぶ計測ヘルパーで、製品からの受領要求を表す証拠ではない。旧統合試験 admission-transaction.test.ts:1136 は明示的にclaimTaskInTransactionをhandlerへ渡し、同:1321はhandler失敗を検証する。waiting-lease-release.test.ts:948はWAITING再開と別AssigneeのProject公平選択を検証する。
- 報告（未検証）: 【提案】最小内部境界は、Transactionに束縛された候補読取・Safety優先選択・Project bucket生成、assignment::fair_project_selectionによるpeek、呼出し元が与えるTransaction内handler、TASKのみの条件付きhandoff、commit成功後のcursor更新、起動時の限定復旧とする。handlerに受領処理を渡す場合だけ既存の認可・Eligibility・Claim／Lease等を同一Transactionで実行し、Scheduler自身は暗黙の受領や新たな副作用を作らない。
- 報告（未検証）: 【提案】専用DBでの最小統合ケースは、(1) 複数ProjectとSafetyを混在させ、Safety優先・Project交代・Project内順序・失敗後cursor不変を確認、(2) 正常なWAITING再開を同Project先頭に置き、同Assigneeを遮断しつつ別Assigneeを進め、不完全投影も確認、(3) handlerが受領処理を行う成功と途中失敗でQueue／Task／Claim／Lease／Reservation／Execution／Outboxの原子性を確認、(4) handlerが何もしないTASKのhandoff後、再起動時にREADY・Claimなしだけを復旧し、Claimあり・別generationを保持する。WAITING_RESUMEでQueueEntryを変更しないことも確認する。

## Follow-up

- 候補v26のコミット610178b3をローカルで検証できるGitオブジェクト、または同一性を確認できる証拠を提供してください。指定コミットとの一致を確認後、候補の最終判定を行う。
