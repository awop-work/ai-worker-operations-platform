# test-case-audit2-cp-queue-admission-and-resume 実行Summary

- Task: test-case-audit2-cp-queue-admission-and-resume
- Worker: slot-1
- Attempt: cdf8775a-5c6c-4740-8d48-7aec47ffee80
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T02:26:33.614Z

## 実行結果

固定コミットを確認し、公平スケジューラの3ケースを判定した。残る62宣言は、テスト本体・製品経路・近接する代替テストの照合が完了していないため未判定とした。削除可能と判断したケースはない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD; 指定テスト、要件、製品経路の読み取り: HEADはe093d39b45979b5e05303a6bb7f6600b8e4b0c6f。読み取り専用で調査し、テストやDB操作は実行していない。
- CASE|tests/unit/control-server/task-assignment/queue/queue-scheduler.test.ts|12|未判定|負の選択数を拒否できない場合の到達可能性と代替検証が不足|同テスト:12、src/control-server/task-assignment/queue/queue-scheduler.ts:318: 未判定
- CASE|tests/unit/control-server/task-assignment/queue/queue-scheduler.test.ts|19|残す|3 Projectで候補数が偏る場合にProject間を公平に選び各候補順を維持する。壊れると高負荷Projectが他Projectを先行し得る|同テスト:19、src/control-server/task-assignment/queue/queue-scheduler.ts:373、spec/requirements/07-conflict-and-gates.md:130。近接するtests/integration/awop-06-09-project-fair-admission/admission-transaction.test.ts:1066は2 Projectの実DB経路で、3 Projectの選択を同じ形では確認しない: 残す
- CASE|tests/unit/control-server/task-assignment/queue/queue-scheduler.test.ts|42|残す|前回選択Projectが残る次ラウンドで後続Projectから選ばれないと公平性が損なわれる|同テスト:42、src/control-server/task-assignment/queue/queue-scheduler.ts:358、spec/requirements/07-conflict-and-gates.md:130。実DBのtests/integration/awop-06-09-project-fair-admission/admission-transaction.test.ts:1066は連続dispatchを確認するが、この直接入力条件を独立して確認していない: 残す
- CASE|tests/unit/control-server/task-assignment/queue/queue-scheduler.test.ts|54|残す|前回のProjectが候補から消えた後に順番を先頭へ戻すと後続Projectの公平性が損なわれ得る|同テスト:54、src/control-server/task-assignment/queue/queue-scheduler.ts:361、spec/requirements/07-conflict-and-gates.md:130。近接する実DBケースtests/integration/awop-06-09-project-fair-admission/admission-transaction.test.ts:924ではこの欠落cursor条件を確認できていない: 残す
- CASE|tests/unit/control-server/task-assignment/queue/queue-scheduler.test.ts|66|未判定|handoff前のcursor更新による順序変化について、実DB失敗ケースとの同等性の確認が不足|同テスト:66、src/control-server/task-assignment/queue/queue-scheduler.ts:402、tests/integration/awop-06-09-project-fair-admission/admission-transaction.test.ts:1183: 未判定
- CASE|tests/unit/control-server/task-assignment/queue/queue-scheduler.test.ts|81|未判定|カウンタと再投入の不整合が製品の受付・再試行へ与える影響と代替の確認が不足|同テスト:81、src/control-server/task-assignment/queue/queue-repository.ts:792: 未判定
- CASE|tests/unit/control-server/task-assignment/queue/queue-scheduler.test.ts|110|未判定|設定getterの読取順を製品が必要とするか、無効設定拒否の代替があるか未確認|同テスト:110、src/control-server/task-assignment/queue/queue-repository.ts:792: 未判定
- CASE|tests/unit/control-server/task-assignment/queue/queue-scheduler.test.ts|120|未判定|メモリQueueでのProject公平性とProject内FIFOについて、実DBケースとの同等性を確認する必要がある|同テスト:120、tests/integration/awop-06-09-project-fair-admission/admission-transaction.test.ts:1066: 未判定
- CASE|tests/unit/control-server/task-assignment/queue/queue-scheduler.test.ts|141|未判定|peekで安全操作を消費した場合の製品経路と代替検証が未確認|同テスト:141、src/control-server/task-assignment/queue/queue-repository.ts:792: 未判定
- CASE|tests/unit/control-server/task-assignment/queue/queue-scheduler.test.ts|153|未判定|安全操作の優先・容量超過・重複とID衝突をすべて代替が確認するか未照合|同テスト:153、spec/requirements/07-conflict-and-gates.md:188、tests/integration/awop-06-09-project-fair-admission/admission-transaction.test.ts:924: 未判定
- CASE|tests/unit/control-server/task-assignment/queue/queue-scheduler.test.ts|193|未判定|複数unit操作の容量超過を製品入力が起こせるか、代替があるか未確認|同テスト:193、src/control-server/task-assignment/queue/queue-repository.ts:792: 未判定
- CASE|tests/unit/control-server/task-assignment/queue/queue-scheduler.test.ts|215|未判定|失敗handoff後の安全操作復元と順序について永続ケースとの比較が不足|同テスト:215、tests/integration/awop-06-09-project-fair-admission/admission-transaction.test.ts:1245: 未判定
- CASE|tests/integration/awop-06-09-r4-safety-product-paths.test.ts|524|未判定|Session version変更時のHeartbeat操作IDと永続結果を代替が確認するか未照合|同テスト:524: 未判定
- CASE|tests/integration/awop-06-09-r4-safety-product-paths.test.ts|583|未判定|期限切れLeaseの検出後に解放しない条件と代替経路の照合が不足|同テスト:583、spec/requirements/07-conflict-and-gates.md:188: 未判定
- CASE|tests/integration/awop-06-09-r4-safety-product-paths.test.ts|645|未判定|更新済みLeaseへの古い期限切れイベントの影響と代替が未照合|同テスト:645: 未判定
- CASE|tests/integration/awop-06-09-r4-safety-product-paths.test.ts|695|未判定|認証済みRunner Resultの永続受付からSafety workerまでの代替が未照合|同テスト:695、spec/requirements/07-conflict-and-gates.md:188: 未判定
- CASE|tests/integration/awop-06-09-r4-safety-product-paths.test.ts|758|未判定|パラメータ化された各停止証明シナリオの入力と永続状態を個別に照合する必要がある|同テスト:758: 未判定
- CASE|tests/integration/awop-06-09-r4-safety-product-paths.test.ts|848|未判定|WAITING Lease状態と停止証明の組合せごとの拒否・無書込みを代替が保証するか未照合|同テスト:848: 未判定
- CASE|tests/integration/awop-06-09-r4-safety-product-paths.test.ts|898|未判定|Result受付後に更新されたLeaseを古いsafe-stopで解放しない保証の代替が未照合|同テスト:898: 未判定
- CASE|tests/integration/awop-06-09-r4-safety-product-paths.test.ts|954|未判定|Runner command claimから内部Safety行を隠す製品境界と代替が未照合|同テスト:954: 未判定
- CASE|tests/integration/awop-06-09-r4-safety-product-paths.test.ts|1025|未判定|git-operation reportの受付から永続適用までを代替が確認するか未照合|同テスト:1025: 未判定
- CASE|tests/integration/awop-06-09-r4-safety-product-paths.test.ts|1111|未判定|Cancel配送からsafe-stop Result受理とLease解放までの代替が未照合|同テスト:1111、同テスト:1239: 未判定
- CASE|tests/integration/awop-06-09-r4-safety-product-paths.test.ts|1247|未判定|メモリbatch満杯時のResult永続受付と後続処理を代替が確認するか未照合|同テスト:1247、spec/requirements/07-conflict-and-gates.md:188: 未判定
- CASE|tests/unit/awop-06-05-queue-ordering.test.ts|72|未判定|同時刻の競合WRITEをsequence順に制御する製品経路と代替が未照合|同テスト:72、src/control-server/task-assignment/queue/queue-ordering.ts:637: 未判定
- CASE|tests/unit/awop-06-05-queue-ordering.test.ts|94|未判定|同一対象のREAD並行受付が失われる故障と代替テストの照合が不足|同テスト:94、src/control-server/task-assignment/queue/queue-ordering.ts:637: 未判定
- CASE|tests/unit/awop-06-05-queue-ordering.test.ts|107|未判定|対象なし・独立WRITEの並行受付を製品経路と代替で確認する必要がある|同テスト:107、src/control-server/task-assignment/queue/queue-ordering.ts:637: 未判定
- CASE|tests/unit/awop-06-05-queue-ordering.test.ts|131|未判定|意味上の独立性と明示Conflict linkの両条件について代替が未照合|同テスト:131、spec/requirements/07-conflict-and-gates.md:172: 未判定
- CASE|tests/unit/awop-06-05-queue-ordering.test.ts|171|未判定|直接競合frontierと連結成分の扱いによる過剰直列化・早期受付を代替が検証するか未照合|同テスト:171、同テスト:197: 未判定
- CASE|tests/unit/awop-06-05-queue-ordering.test.ts|224|未判定|先行WRITE待機中の元投入時刻維持について永続経路と代替が未照合|同テスト:224、spec/requirements/07-conflict-and-gates.md:274: 未判定
- CASE|tests/unit/awop-06-05-queue-ordering.test.ts|263|未判定|仕様Conflictが先行Task完了だけで解除されないことを代替が確認するか未照合|同テスト:263、spec/requirements/07-conflict-and-gates.md:166: 未判定
- CASE|tests/unit/awop-06-05-queue-ordering.test.ts|294|未判定|依存状態の最新評価とCANCELED時拒否の製品経路・代替が未照合|同テスト:294、同テスト:322: 未判定
- CASE|tests/unit/awop-06-05-queue-ordering.test.ts|336|未判定|2ノード循環の拒否と長い循環ケースの代替範囲が未照合|同テスト:336、同テスト:364: 未判定
- CASE|tests/unit/awop-06-05-queue-ordering.test.ts|364|未判定|共有依存の許容と長い循環の拒否を実際の入口と代替に照合する必要がある|同テスト:364、同テスト:336: 未判定
- CASE|tests/unit/awop-06-05-queue-ordering.test.ts|378|未判定|手動hold・投入前block・未来eligibleAtの表示と受付への影響、および代替が未照合|同テスト:378、spec/requirements/04-workflow.md:79: 未判定
- CASE|tests/unit/awop-06-08-resume-priority-execution.test.ts|139|未判定|解除済み待機理由のWAITING表示と再開可否を製品経路・代替に照合する必要がある|同テスト:139、spec/requirements/04-workflow.md:79: 未判定
- CASE|tests/unit/awop-06-08-resume-priority-execution.test.ts|153|未判定|実行中Task終了後の最古resumable優先について受付経路と代替が未照合|同テスト:153、src/control-server/task-assignment/queue/queue-repository-operations.ts:409: 未判定
- CASE|tests/unit/awop-06-08-resume-priority-execution.test.ts|195|未判定|最新再開条件が古い場合の拒否と各条件に対応する代替が未照合|同テスト:195、spec/requirements/07-conflict-and-gates.md:108: 未判定
- CASE|tests/unit/awop-06-08-resume-priority-execution.test.ts|212|未判定|担当者・旧Lease解放・新SessionとExecutionの拒否条件と代替が未照合|同テスト:212、spec/requirements/05-local-runner.md:119: 未判定
- CASE|tests/unit/awop-06-08-resume-priority-execution.test.ts|252|未判定|不正な再開フィールドが外部入力から到達する経路と安全な拒否の代替が未照合|同テスト:252、src/control-server/task-assignment/queue/waiting-resume.ts:130: 未判定
- CASE|tests/unit/awop-06-08-resume-priority-execution.test.ts|287|未判定|早期拒否順序が権限境界または観測可能な結果に与える影響と代替が未照合|同テスト:287、src/control-server/task-assignment/queue/waiting-resume.ts:130: 未判定
- CASE|tests/unit/awop-06-08-resume-priority-execution.test.ts|323|未判定|旧attemptの状態遷移・Execution検証での排除を製品経路と代替に照合する必要がある|同テスト:323、src/control-server/task-assignment/claim-reservation/claim-reservation-waiting-resume.ts:564: 未判定
- CASE|tests/unit/awop-06-08-resume-priority-execution.test.ts|373|未判定|Restore後の新generationへのClaim再束縛と永続経路の代替が未照合|同テスト:373: 未判定
- CASE|tests/unit/awop-06-08-resume-priority-execution.test.ts|403|未判定|Claim・Execution・LeaseのTask不一致が再開を許す故障と代替が未照合|同テスト:403: 未判定
- CASE|tests/unit/awop-06-08-resume-priority-execution.test.ts|418|未判定|Restore再束縛前の新旧identity・generation・状態の各拒否と代替が未照合|同テスト:418: 未判定
- CASE|tests/unit/awop-06-08-resume-priority-execution.test.ts|453|未判定|既存のRunner以外の待機理由を持つRestore再束縛の製品経路と代替が未照合|同テスト:453: 未判定
- CASE|tests/integration/awop-06-09-project-fair-admission/admission-transaction.test.ts|539|未判定|並行Queue受付のservice上限とrollbackを同じDB競合で代替が確認するか未照合|同テスト:539、同テスト:557: 未判定
- CASE|tests/integration/awop-06-09-project-fair-admission/admission-transaction.test.ts|603|未判定|並行receiptのClaim上限と敗者の部分書込み防止について代替が未照合|同テスト:603、同テスト:626: 未判定
- CASE|tests/integration/awop-06-09-project-fair-admission/admission-transaction.test.ts|670|未判定|PRESENT preflight後のreceipt再送で永続状態を変えない保証の代替が未照合|同テスト:670、同テスト:727: 未判定
- CASE|tests/integration/awop-06-09-project-fair-admission/admission-transaction.test.ts|734|未判定|Permission取消しとreceipt eligibilityの競合でClaim・Outboxを作らない代替が未照合|同テスト:734、同テスト:810: 未判定
- CASE|tests/integration/awop-06-09-project-fair-admission/admission-transaction.test.ts|828|未判定|Conflict decision更新とreceipt eligibilityの競合における拒否・無書込みの代替が未照合|同テスト:828、同テスト:908: 未判定
- CASE|tests/integration/awop-06-09-project-fair-admission/admission-transaction.test.ts|924|未判定|永続Queueで安全操作優先とProject公平性を同時に保証する代替が未照合|同テスト:924、同テスト:1066、spec/requirements/07-conflict-and-gates.md:188: 未判定
- CASE|tests/integration/awop-06-09-project-fair-admission/admission-transaction.test.ts|1113|未判定|公平選択からClaim・Lease・Execution・Outboxまでの原子handoffの代替が未照合|同テスト:1113、同テスト:1175: 未判定
- CASE|tests/integration/awop-06-09-project-fair-admission/admission-transaction.test.ts|1183|未判定|原子handoff handler失敗時のTask・Queue・receipt全体のrollbackについて代替が未照合|同テスト:1183、同テスト:1237: 未判定
- CASE|tests/integration/awop-06-09-project-fair-admission/admission-transaction.test.ts|1245|未判定|ExecutionなしPAUSED RunnerのHeartbeat受付・失敗後回復と優先順の代替が未照合|同テスト:1245、同テスト:1295: 未判定
- CASE|tests/integration/awop-06-09-project-fair-admission/admission-transaction.test.ts|1320|未判定|receipt前のdispatch失敗で永続QueueEntryを復元し再dispatchする代替が未照合|同テスト:1320、同テスト:1363: 未判定
- CASE|tests/integration/web-self-task-receipt.test.ts|68|未判定|未割当から自己受領・永続receipt・Runner transportまでの代替が未照合|同テスト:68、同テスト:109: 未判定
- CASE|tests/integration/web-self-task-receipt.test.ts|112|未判定|自己割当済み受付と他者割当・解除の非受付を同じ入口で確認する代替が未照合|同テスト:112、同テスト:130: 未判定
- CASE|tests/integration/web-self-task-receipt.test.ts|138|未判定|binding・権限・依存・Queue等の各拒否で自己割当とreceiptをrollbackする代替を個別に照合する必要がある|同テスト:137、同テスト:182: 未判定
- CASE|tests/integration/web-self-task-receipt.test.ts|197|未判定|並行Web保存におけるClaim・Outboxの一意性と代替の同等性が未照合|同テスト:197、同テスト:203: 未判定
- CASE|tests/integration/web-self-task-receipt.test.ts|207|未判定|WebとCLIの競合で共通Claim・Execution・Outboxを一つに保つ代替が未照合|同テスト:207、同テスト:219、spec/requirements/09-interface-and-artifacts.md:115: 未判定
- CASE|tests/integration/web-self-task-receipt.test.ts|224|未判定|CLI受付の初回読取後にMembershipが失効した場合の再確認と無書込みの代替が未照合|同テスト:224、同テスト:253: 未判定
- CASE|tests/integration/web-self-task-receipt.test.ts|258|未判定|再割当で取消したreceiptを古い自己保存で復活させない保証の代替が未照合|同テスト:258、同テスト:264: 未判定
- CASE|tests/integration/web-self-task-receipt.test.ts|270|未判定|production compositionのQueue上限拒否が自己割当をrollbackする代替が未照合|同テスト:270、同テスト:277: 未判定
- CASE|tests/integration/web-self-task-receipt.test.ts|286|未判定|receipt再送時の権限失効再確認と既存Outbox保持の代替が未照合|同テスト:286、同テスト:294: 未判定
- CASE|tests/integration/web-self-task-receipt.test.ts|298|未判定|汎用AI CLI ResultにProvider認可情報がない場合の拒否と無書込みの代替が未照合|同テスト:298、同テスト:309: 未判定

## Findings

- 報告（未検証）: 実DBの公平dispatchケースは2 Projectの安全操作優先と永続Queueの順序を確認する一方、3 Projectの候補選択や前回cursorが消えた条件をそのまま代替しない。
- 報告（未検証）: 未判定は削除可能という意味ではない。とくにDB競合、権限失効、Restore generation、Safety操作の各ケースは、同じ受付入口と永続状態を比較する必要がある。

## Follow-up

- 残る62宣言について、各テスト本体から製品入口・DB mutationまで追跡し、近接テストが同じ拒否・状態・排他・順序を確認するか照合する。
