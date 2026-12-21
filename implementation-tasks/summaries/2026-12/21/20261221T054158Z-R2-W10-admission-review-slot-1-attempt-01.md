# R2-W10-admission-review 実行Summary

- Task: R2-W10-admission-review
- Worker: slot-1
- Attempt: ab4e4a7b-4fa7-4b05-af77-e90fc3919168
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-21T05:41:58.878Z

## 実行結果

指定差分37件を静的レビューし、容量解放と安全処理の進行を妨げる問題を5件確認した。明示受領の200/503は今回の差分だけでは解消を確認できない。専用DB試験はCoordinator担当のため実行していない。

## 変更Path

- なし

## 検証

- git branch --show-current / git merge-base HEAD fe172165fa93 / git diff / git ls-files --others --exclude-standard: phase-2/r2-w10、指定基点との変更33件、新規4件を確認。
- 要件・実装・試験コードの静的照合: AWOP-17-21-C2、AC-23、AC-38、B-09 Revision 1を基準に確認。解析2種は同じSERIALIZABLE取引内でProject・全体使用量を計上し、一括予約の失敗時は取引を破棄する。安全処理の初期値と3プールの起動配線も確認した。
- 明示受領の競合経路の静的追跡: crates/awop-control-plane/src/task_receipt.rs:128-137,244-298,427-434 は保存済み操作を版比較より先に照合し、確定した競合を最大3回試行する。runner_task_receipt/explicit_test.rs:363-382 は200/409とVERSION_CONFLICTを要求するが、競合順序を固定していない。前回503の発生箇所と再現性は未確認。

## Findings

- 報告（未検証）: [P1] タイムアウト後の旧STARTが再試行に必要な最後の枠を占有する。crates/awop-control-plane/src/runner_execution_recovery.rs:153-159,185-189、runner_task_resume.rs:171-190。旧STARTの退役は新STARTの容量判定後に行う。vendor/workflow/awop-workflow/src/execution_recovery/proof.rs:83-84 はタイマー先行時に旧STARTのSENTを要求し、claim_reservation.rs:141-145 はその行を使用中に数える。Outbox上限1では毎回拒否され、停止確認済みでも進まない。同一取引で退役が確定する分を差し引く必要がある。追加試験はOutbox上限10で、この条件を通らない。
- 報告（未検証）: [P1] 通常のQueue復旧が安全処理3系統をまとめて止め得る。crates/awop-control-plane/src/runner_queue_handoff.rs:48-65 は排他Controllerロックを保持したまま復旧する。vendor/workflow/awop-workflow/src/queue_handoff.rs:470-494 は対象全行をFOR UPDATEし、assignment.rs:423-433 は世代行を更新する。通常取引が対象行を保持すると、待機中はdb.rs:115-120の共有ロック取得が全系統で失敗する。復旧取引のロック待ちを制限し、競合時は次回へ回す必要がある。
- 報告（未検証）: [P1] Workflow復旧だけでResultの受付用接続を使い切れる。crates/awop-control-plane/src/main.rs:432-437、runner_task_command_claim.rs:104-108 は常駐復旧とClaim中の復旧を同じResultプールへ移した。runner_workflow_recovery.rs:11-15 はProjectロックを待ち、db.rs:29-34,52-54 の接続数は2、取得期限は3秒。両者が待機すると別ProjectのResult・Reportも永続化前に503になり得る。復旧の同時接続数を制限するか、競合Projectを待たずに保留する必要がある。
- 報告（未検証）: [P2] 未処理の安全操作が1件でもある間、全Projectの未受領Queue復旧が止まる。crates/awop-control-plane/src/runner_queue_handoff.rs:57-64 はSafetyPendingで終了する。vendor/workflow/awop-workflow/src/queue_handoff.rs:406-421,529-532 の判定は全Project共通。別Projectの安全操作が継続的に到着する場合や、safety_worker.rs:118-135 で保留が続く場合、空き枠のあるProjectもDEQUEUEDのままになる。安全処理の優先を維持しながら、独立したProjectの復旧機会を確保する必要がある。
- 報告（未検証）: [P2] 割当変更による再投入の最終枠競合で容量理由と再試行時刻が失われる。crates/awop-control-plane/src/browser_assignment_change.rs:52-58,110-120 は新しい容量判定で発生するDB競合を一律TASK_ASSIGNMENT_CONFLICTへ変換する。vendor/workflow/awop-workflow/src/assignment_change.rs:365-372 と assignment.rs:423-433,467-472 は別Projectでも同じ世代行を更新するため、後続取引が40001で中断され得る。確定した中断だけ取引全体を再試行し、最新使用量で拒否理由を返す必要がある。

## Follow-up

- 専用DBで明示受領のWeb先行・CLI先行をそれぞれ固定し、HTTP結果、競合のSQLSTATE、試行回数、Task版、Receipt・STARTの件数を確認する。成否不明のCOMMITは再実行しない。
- タイマー先行の旧STARTがSENTのままOutbox上限1となるケースと、通常復旧がQueue行を待つ間の別ProjectのLease失効・Cancel・Result処理を検証する。
- runner_safety_cancel_test.rs:13-49 は取消し受付後の状態をSQLで作るため、実際の取消し受付と競合時の永続化は未検証。runner_safety_ingress_test.rs:206-221 も通常プールの接続占有のみで、通常取引の行ロックやWorkflow復旧によるResultプール占有は再現していない。
