# AWOP-09-22-C5-D5: 判断回答後の明示再開を既存競合再確認へ接続する

- 状態：DONE
- 優先度：P0
- 見積もり：1人日
- 親：AWOP-09-22-C5
- 所有Repository：awop-control-plane
- 依存：AWOP-09-22-C5-D1、D4（DONE）
- 対応要件：requirements/06-task-assignment.md 7、requirements/05-local-runner.md 8.7

## 目的

実受領・判断回答・安全停止後の明示再開が、古い競合確認記録によって停止する原因を修正する。既存要件の再開接続だけを扱い、新機能を追加しない。

## Write Scope

- `src/control-server/task-assignment/cli-task-receipt-production.ts`（既存明示再開の接続のみ）
- `src/control-server/task-assignment/queue/waiting-task-authoritative-state.ts`（判断回答後の再開条件のみ）
- `src/control-server/workflow/execution-management-read.ts`（既存再開条件の照合のみ）
- `src/control-server/conflict/conflict-decision-application.ts`（既存再確認の接続のみ。古い記録の拒否は維持）
- `src/control-server/persistence/command-outbox/command-result-authorization.ts`（再開後のHELD Leaseの照合のみ）
- `src/control-server/persistence/project-dashboard-read-model-reader.ts`（再開済みTaskの旧WAITING Executionを現在実行として重複表示しない）
- `src/control-server/task-assignment/claim-reservation/claim-reservation-waiting-resume.ts`（確認済みの `CLAIM_RESERVATION_RESUME_NOT_ALLOWED` の発生箇所の修正のみ）
- `tests/integration/awop-09-22-c5-d1/`（実受領から再開する専用DB回帰のみ）

## 受け入れ条件

- [x] 実C1受領→正式START claim→判断要求→同START安全停止→回答→明示再開で、古くなる参照と既存適用判定を特定する
- [x] 正規受領・判断待ちの由来を既存適用判定で照合し、新Execution／Leaseと再開指示が生成されることを確認する。回答だけではWAITINGを解除しない
- [x] 他Taskの変更・実競合・旧Session／世代・未回答・未停止を拒否し、古い競合記録の検査や認可を弱めない
- [x] 型検査と対象専用DB回帰の結果・実差分を報告する。TestのDB状態補正・架空Command・固定成功を使わない

## Coordinator直接修正・検証（2026-10-02）

ユーザーの直接対応指示によりWorker attempt09を停止・回収し、Coordinatorが差分を引き継いだ。正規再開では新Execution／Leaseを作成してからTask状態を更新する。その更新中の競合再確認が新しい1組を余分な実行として拒否していた。元のWAITING実行の由来照合を維持し、同じClaim・Contract・Runner・Session・世代、次attempt、開始／取得日時が一致するSTARTING ExecutionとHELD Leaseの1組だけを照合するよう修正した。仕様やSnapshotの書換え、比較の一括無効化は行っていない。

専用loopback awop_test DBで対象回帰5件すべて成功・失敗0・skip0。正規受領、安全停止、回答、明示再開、新Execution／Lease／START、再送、未回答・未停止、別User・旧Session、Task Impact・Reservation範囲・他Task変更の拒否を確認した。Control Plane型検査とcompiled buildも成功。親C5の横断確認は別途続行中。

再開STARTの取得時に、取得日時が同じ旧RELEASED Leaseを選ぶ不整合を修正した。現在のHELDかつ未解放のLeaseを照合し、上記DB正常ケースに実START取得の確認を追加。追加後も5件成功、失敗0、skip0。Web読取は旧WAITING実行と新STARTING実行の重複による503を修正し、C5の認証済みHTTP境界で読取・受領・回答・再開・Worker結果とWeb状態確認が両接続種別で成功した。これはClaude実CLI接続の結果ではない。

## Coordinator Handoff

main取り込み後のC5 attempt39 Hostは両接続種別Fixtureで読取・受領・判断回答までPASS、明示再開は `TASK_RESUME_REJECTED_EXECUTION_NOT_RESUMABLE_CONFLICT_SNAPSHOT_STALE`。診断はreadWaitingResumeConditionsInTransactionとrecheckWaitingResumeConflictInTransactionを実際に呼ぶ読取だけ。これは実Claude接続のEvidenceではない。

まず最新SnapshotとDecisionのchangedReferenceKindsを有限値で特定し、既存再評価の所有者・起動条件を追う。推測でSnapshotを書き換えたり、全変更を許可したりしない。Harnessが既存本番producerを呼んでいないだけなら製品変更を行わず、必要な呼出元・入力をC5へ具体的に返す。Scope外の既存producer変更が必要ならPathと理由を返す。

現在のControl Plane Headは866eec4、origin/mainを含む。既存未Commit差分を保持し、Branch切替・stash・Commit・GitHub操作・依存更新は行わない。Runner／Web／Protocolは読取のみ。C5 Host入口と承認済みloopback awop_test guardを再利用する。専用DBの実行はCoordinatorが直列で担当するため、実行できないDB確認を反復しない。Raw Log・秘密値を出力しない。既存D4の成功4件を同Snapshotで繰り返すだけでは本不一致のEvidenceにならない。

## READY確認

D1／D4受入済み。3 WorkerはIDLE、Control PlaneのActive attemptなし。RunnerのC5 Harnessと非重複。要件06の最新競合再確認と明示再開の不足に限定し、公開Contract・Schema・機能を増やさない。

## Worker Host復旧

初回はmain取り込み前のHostが旧routing検査を保持し、実装前にreasoning-effort metadata検査で停止。正式Ticketとattemptを保持してWorker Hostだけを最新版へ再起動し、同attemptの実行を再開した。Agent SessionとCoordinatorは再起動していない。外部前提BlockerではなくIN_PROGRESSを維持する。

## attempt01回収と追加指示（撤回済み）

blocked Reportを確認してcollect。Source変更なし。最新Snapshotを再確認して古いDecisionを拒否するconsumerはあるが、待機後に再評価結果を保存する本番producerが見つからないとの報告。これは外部承認待ちではなく既存要件の未実装であり、TicketはIN_PROGRESSを維持する。

requirements/07-conflict-and-gates.md 10.2は待機後の再開時にも最新状態で競合判定すること、requirements/06-task-assignment.mdはWeb／CLI両入口で同じ再開条件を再確認することを要求している。既存producerがなければ、その要件に必要な待機後の再評価producerを上記目的限定Scopeで実装する。既存Conflict Snapshot、物理的重複・意味上の影響の評価関数、Decisionの検証・transaction-bound repositoryを使い、実際の最新入力から結果と根拠を得て保存する。過去NO_CONFLICTのコピー、Test helperの固定NO_CONFLICT、Snapshot差替えだけでの許可は不可。依存・Reservation・Baseline・Session／generationと最新変更を確認し、不明・競合・未解決は許可しない。新しいAIサービス接続・Protocol・API・設定・一般的な再評価Subsystemは追加しない。

最新入力の取得から再評価、Decision保存、適用確認、明示再開のmutationまで同じ既存認可・排他・transaction境界を守る。単なるGET／状態読取で再開やDecisionを勝手に進めず、Web／CLIの明示再開に共通処理を接続する。既存の評価関数だけで確定可能なケースと意味上の判断が未確定なケースを区別し、未確定を成功と扱わない。必要な追加Pathがあれば具体的に示すが、本番producerがないこと自体を再び外部Blockerにしない。

対象DB TestのcreateCurrentConflictDecision補正を本番producerへ置き換え、正規C1受領・実START claim・判断要求・同START安全停止・回答・明示再開から新Execution／Lease／Commandまで確認する。実競合・未回答・未停止・旧Session／世代の否定系を保持する。changedReferenceKindsは対象Testでサーバー所有Snapshotから取得し、有限値のみをEvidenceへ出す。Host実行が利用不能なら実行可能な対象Testを提示しCoordinatorが直列で確認する。SchemaとMigrationはD6所有で変更しない。

## ユーザー指摘による追加指示撤回

前節の「producerを新設する」指示を撤回する。Worker調査でCallerが見つからないことと、今回の回答待ち解除に新しい判定保存処理が必要なことは同義ではない。どの参照が変わって拒否されるか未確定のまま実装Scopeを増やしたため、attempt02のCodex実行を停止した。新設ModuleとWeb Workflowの追加Scopeを取り消し、追加実装は行わない。

再開時の最新状態確認という既存要件と、今回のFixture時系列・回答待ち・競合記録の適用条件を分けて照合する。次の実装指示より先にchangedReferenceKinds、変更したproducer、既存consumerの適用条件を読取だけで確定する。通常の待機遷移による管理Version更新、実際の変更範囲／Baseline変更、Harnessだけの不足を区別する。新しい機能・判定保存・再評価Subsystemの必要性を検証失敗から推測しない。前節の追加実装指示は履歴として残すが有効なHandoffではない。TicketはIN_PROGRESS、親も未完了を維持する。

## 読取確認後の限定修正指示

### attempt08以降の実行分担

専用DBの局所回帰はWorkerへ引き渡す。Coordinatorで使用済みの `awop-0922-c5-d1-db-gate.ts（CoordinatorのローカルDB guard）` とNode 24を使い、loopback・awop_test・開発DBとの非同一を確認する既存guardを保持する。Host環境注入のない `none` で割当し、既存guardが読み込むローカル設定を外部へ送信しない。Worker実行中はCoordinatorとC5がDBを使わない。診断、原因修正、対象5件の回帰を同じattempt内で進め、診断のみの往復を避ける。C5の横断HostはD5受入後にCoordinatorが行う。

Coordinatorは既存の専用Hostを使い、実際のWAITING時点で保存済みConflict Snapshotと現在Snapshotを読取比較した。JSONのキー順序を正規化した結果、変わったInputはqueue／claims／reservationsのみ。変わった参照は本人TASK revision 0→2、QUEUE_ENTRY 0→1、新規CLAIM revision 0、新規RESERVATION revision 0。欠落参照なし。Repository、Task Contract、Task Impact、Map Version、Analysis ScopeのInputは同じ。両接続種別Fixtureで同じ再開拒否を確認。新しい判定・Snapshot・状態補正を作っていない。

今回修正するのは、既存の受領／待機で進む運用記録を無関係な変更として拒否する適用条件の不一致だけとする。新しいConflict Engine・再評価producer・Decision保存・API・Schema・設定は追加しない。現在のWrite Scope内の既存適用／再開判定と対象Testで対応する。

現在Claim／Reservation／Queueが本人の同じ正式受領によって作られたことと、Task revisionがその受領→正規判断待ちの遷移であることを、サーバー所有の既存履歴・Execution／Command／Lease identityから確認する。単にqueue／claims／reservations全体やTASK Versionを比較対象から除外しない。その他Taskや判定対象の仕様・Map・Impact・Repository／Baseline・依存・予約範囲に変化があれば拒否する。過去NO_CONFLICTをコピー・改変せず、正規受領と判断待ちの厳密な由来を照合した既存適用条件をつなぐ。

対象専用DB Testは実C1受領→正式START claim→判断要求→同START安全停止→回答→明示再開を使い、途中でcreateCurrentConflictDecisionにより新しいDecisionを作る補正を行わない。新Execution／Lease／正式再開Commandを確認し、実際の他Task／影響／予約範囲変更と未回答・未停止・旧Session／世代を拒否する。既存経路の最小修正であり、入力が変わったら無条件で判定を作り直す処理は実装しない。
