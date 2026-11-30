# test-audit-control-plane-batch-021 実行Summary

- Task: test-audit-control-plane-batch-021
- Worker: slot-1
- Attempt: ca7beb14-8827-4198-8d0f-0697b7ac562b
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T15:22:40.398Z

## 実行結果

静的調査。10個のtest宣言が11個のNode testケースを登録する。主分類はA 8、U 3、B/C/D/E/F 0。実行状況は価値分類と重複し、11ケースすべてが現行CI設定ではDB本体を実行しないDにも該当する。テストは実行していない。指定baselineのHEAD一致は独立確認できていない。

## 変更Path

- なし

## 検証

- 静的読取: 対象2ファイル、package.json、CI workflow、DB gate action、compiled test discovery、関連unit test、requirements: 実施。テストや外部接続は実行していない。

## Findings

- 報告（未検証）: 集計基準: 06-02は8宣言から9登録ケース、06-03は2宣言から2登録ケース。06-02:340のcallerOwned=[false,true]は2ケースを登録する。06-02:470の組合せ[(READ,WRITE),(WRITE,READ),(WRITE,WRITE)]は1ケース内の逐次3反復であり、3登録ケースではない。各反復は前の反復の失敗で到達不能になり得る。
- 報告（未検証）: CI: tsconfig.control-plane-tests.json:80-83が両ファイルをコンパイル対象とし、package.json:43-45,51-53とscripts/quality/run-compiled-tests.ts:44-54,71-85,98-125により通常checkで発見される。ただし.github/workflows/ci.yml:33-39はRUN_DATABASE_INTEGRATION=0、各ファイル:24-25または:31-32、beforeと各testのskip条件により本体はskip。DB gateのPR選択と手動matrixの登録に対象名は見当たらず（.github/workflows/ci.yml:41-105,158-199、.github/actions/run-workflow-database-gates/action.yml:1-95、.github/actionsの対象名検索）、別workflowも別テストを明示指定する（.github/workflows/task-workflow-continuity.yml:42-54）。通常CIでは全11ケースがDとして重複するが、ローカルでRUN_DATABASE_INTEGRATION=1かつ専用DBを指定すれば実行可能であり、恒久的に到達不能という意味ではない。
- 報告（未検証）: tests/integration/awop-06-02-claim-reservation-transaction.test.ts:296 — U、実行状況D。3 index名の存在とrange index定義のreservation_kindおよびWRITE文字列だけを検査。タイトルにあるrunner binding自体や制約の実際の拒否動作は検証しない。名前の存在検査に独立した価値があるか、他の実DB検査で十分代替できるかは未確定。
- 報告（未検証）: tests/integration/awop-06-02-claim-reservation-transaction.test.ts:309 — A、実行状況D。成功時に返却IDとversion、5種類の永続レコード数、task/queue遷移、claim/lease/reservation/execution状態とrunner/session bindingを検査する。実DBでの受領の一括成立を守る。
- 報告（未検証）: tests/integration/awop-06-02-claim-reservation-transaction.test.ts:340 — A、実行状況D、生成名caller-owned: false。再承認がProject行ロックを先取し、receiptの実際のロック待ちを観察してから解放。内部transactionではINELIGIBLE、5種類のreceiptゼロ、task/queue不変、requestが再承認待ちを検査する。
- 報告（未検証）: tests/integration/awop-06-02-claim-reservation-transaction.test.ts:340 — A、実行状況D、生成名caller-owned: true。同じ実DB競合を外部Serializable transactionで実行し、serialization conflictが呼び出し元へ伝播し副作用がないことを検査する。falseとは期待エラーとtransaction所有境界が異なる。
- 報告（未検証）: tests/integration/awop-06-02-claim-reservation-transaction.test.ts:409 — A、実行状況D。既存execution IDの衝突による後段失敗を外部transaction内で捕捉した後もSELECT可能で、receipt全件ゼロ、task/queue不変であることを実DBで検査する。
- 報告（未検証）: tests/integration/awop-06-02-claim-reservation-transaction.test.ts:434 — A、実行状況D。古い期待task versionでVERSION_CONFLICTとなり、5種類のreceiptとtask/queueの部分変更が残らないことを検査する。
- 報告（未検証）: tests/integration/awop-06-02-claim-reservation-transaction.test.ts:445 — A、実行状況D。既存ACTIVE claim下の再受領がreservation conflictになり、既存claimのみ残り他receiptやtask/queue変更がないことを検査する。
- 報告（未検証）: tests/integration/awop-06-02-claim-reservation-transaction.test.ts:457 — U、実行状況D。既存READ reservationと重複READが成功しcommand IDとDBの各receipt件数を検査。tests/unit/awop-06-02-C1-command-outbox-transaction.test.ts:218-243に同じREAD/READの成功例があるが、mock DBであり実DBの永続化・組合せ保証を代替すると確認できないためB/Eにはしない。
- 報告（未検証）: tests/integration/awop-06-02-claim-reservation-transaction.test.ts:470 — U、実行状況D。単一登録内でREAD/WRITE、WRITE/READ、WRITE/WRITEの3組を逐次実行し、それぞれconflict、既存claim/reservationのみ残存、他receiptゼロ、task/queue不変を検査。tests/unit/awop-06-02-C1-command-outbox-transaction.test.ts:218-249が同じkind組合せのエラーをmockで検査するが、実DB rollbackと既存データ保持は代替しない。Eに必要な実境界保証の代替は未確認。
- 報告（未検証）: tests/integration/awop-06-03-overlap-fault-concurrency.test.ts:285 — A、実行状況D。異なる2 taskの重複WRITEをbarrierで同時投入し、成功1・失敗1、許容される3エラーのいずれか、5種類各1件を検査。INELIGIBLEの場合は追加でdecisionのstale rejectionを検査。barrierは呼出し前の同期であり、DB内部の厳密な特定インターリーブを強制するものではない。
- 報告（未検証）: tests/integration/awop-06-03-overlap-fault-concurrency.test.ts:319 — A、実行状況D。transaction開始後のmap version更新を待ってDBから新versionを読むよう制御し、古いselectionがINELIGIBLE、観測version 1、reservationゼロを検査する。他のreceipt全件ゼロまではこのケースでは検査しない。
- 報告（未検証）: 根拠要件: requirements/06-task-assignment.md:39-43は受領再確認、二重受領防止と部分状態のないatomic拒否を要求。requirements/07-conflict-and-gates.md:172-178は受領時の競合入力再確認と古い判定による二重受領の防止を要求。Aは対象テストが守る実境界と故障モードに基づく判断であり、全リポジトリに同一代替が存在しないことの数学的証明ではない。
- 報告（未検証）: baseline 926772ffe2e8b13644de942190671860012db6c7は依頼で提示された値。開始時のgit情報には短縮926772fが最新commitとして提示されているが、今回Git自体を照会する手段がなく、現時点のHEADや調査中の変更の独立確認はできない。

## Follow-up

- CIで必要な実DB保証として残すケースを決める際は、Dを削除根拠とせず、適切なDB gateへの登録と実行コストを検討する。
- Uの3ケースは同じ実DB境界・入力・結果・故障を検出する代替と、保持すべき実境界保証を確認してから分類する。
