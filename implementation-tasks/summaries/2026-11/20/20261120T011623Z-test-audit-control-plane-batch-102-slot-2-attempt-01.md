# test-audit-control-plane-batch-102 実行Summary

- Task: test-audit-control-plane-batch-102
- Worker: slot-2
- Attempt: 1d6883f6-a341-48db-89d1-ca2e5ad9f164
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T01:16:23.646Z

## 実行結果

静的調査の結果、テスト宣言16件、登録される実行時テスト21件を確認した。実行時分類は A 17、U 4、B/C/D/E/F 0。Aは保護すべき振る舞いとしての判断であり、他の全テストとの重複が存在しないことを証明したものではない。対象テストの実行やファイル変更はしていない。

## 変更Path

- なし

## 検証

- 静的読取: 対象2ファイル、package.json、CI workflow、compiled-test runner、DB gate filter、tsconfig、関連要件および比較対象テスト: 完了。実テスト・ビルド・外部接続は契約に従い未実行。

## Findings

- 報告（未検証）: 前提と実行経路: coordinator提示baselineは926772ffe2e8b13644de942190671860012db6c7。会話冒頭のgit状態は同じ短縮HEAD 926772fを示すが、現在のHEADや差分は独立に確認していない。後続変更の証拠は今回の読取では見つかっていない。
- 報告（未検証）: CI: .github/workflows/ci.yml:3-5,17-39 のPR・手動実行のcheckは RUN_DATABASE_INTEGRATION=0 で npm run check を実行する。package.json:45,51-53、tsconfig.control-plane-tests.json:38-69、scripts/quality/run-compiled-tests.ts:44-60,71-85,98-125 により両 unit ファイルがコンパイル・発見される。scripts/quality/database-gate-test-paths.ts:11-13,126-151 のDBゲート除外は integration パスのみ対象。対象ファイルにはskip条件がなく、通常checkが該当段階に到達すれば全21ケースが登録される見込み。実CIの成否は未確認。実行状態とテスト価値は別軸であり、たとえ不実行でもA等とDが重なり得るが、今回はDを裏付ける条件はない。
- 報告（未検証）: 要件根拠: spec側 requirements/06-task-assignment.md:29-47 は本人Assignee、Membership、Permission、競合、Queue、Runner bindingの再検証、二重受領防止、解除済み受領の再送復活禁止、部分状態を残さないatomicな拒否を求める。以下のAはこれらや関連する受領・回復の重要な検出を根拠にする。
- 報告（未検証）: C1 tests/unit/awop-06-02-C1-command-outbox-transaction.test.ts:128 — A: receipt transaction writes a pending START command with the same execution identity。戻り値のoperation/command、project/repository/task/runner/session/generation、conflict decision gate、lease/execution、outboxの全フィールドとPENDINGを検証。実DB commitは検証しない。integration/awop-06-02-C1-command-outbox-transaction.test.ts:188-212 はDB行の一部を検証するが、unit側の完全なpayloadとlease/execution引数は検証しないためBとはしない。
- 報告（未検証）: C1 :194 — A: receipt rejects independently supplied Runner and Session identities。単一登録テスト内で runnerId=runner-not-selected と runnerSessionId=session-not-selected の2入力を順に試し、INVALID_INPUTかつtransaction未開始を検証。ループはテスト登録を増やさない。
- 報告（未検証）: C1 :218 — A: reservation overlap rejects only pairs containing WRITE。同一登録内で existing/requested の READ/READは成功、READ/WRITE・WRITE/READ・WRITE/WRITEはreservation conflict。4通りは登録ケース4件ではない。
- 報告（未検証）: C1 :252 — U: command outbox rejects an invalid digest before opening the transaction。not-a-digestをINVALID_INPUTとして拒否しtransaction未開始を確認。入力検証には価値があるが、この内部境界に固有の必要性や同一境界の代替網羅は未確定。
- 報告（未検証）: C1 :265 — U: receipt rejects a missing command before opening the transaction。commandを削除しINVALID_INPUTとtransaction未開始を確認。公開入力境界との対応と同一境界の代替を確定できない。
- 報告（未検証）: C1 :280 — U: receipt rejects a non-START command before opening the transaction。STOPでINVALID_INPUTとtransaction未開始を確認。呼出元の保証や同一入力境界の代替を確定できない。
- 報告（未検証）: C1 :362 — A: receipt rejects a READY Task while its Request awaits reapproval。AWAITING_REQUESTER_APPROVALをINELIGIBLEとしtask/queue更新0。承認待ちの古い受領の拒否を検知する。
- 報告（未検証）: C1 :377 — A: receipt rejects a Task Plan that points at an older approved Contract Version。最新承認versionを別IDにしてINELIGIBLE、task/queue更新0。古い契約での受領を拒否する。
- 報告（未検証）: C2 tests/unit/awop-06-02-C2-claim-failure-recovery.test.ts:410-420 — 動的登録6件。staleCasesの全パラメータは assignee={task.assigneeUserId:different-user}、role={membership.roleKey:VIEWER}、permission={permission.enabled:false}、queue={queue.isNext:false}、conflict={eligible:false,state:BLOCKED,reasonCode:CONFIRMED_CONFLICT}、task version={task.version:1,inputVersion.task:1}。各ケースは異なる最新Eligibilityを読み、INELIGIBLEと全state副作用なしを確認する。以下それぞれA。
- 報告（未検証）: C2 :420 — A: stale assignee is returned as the latest ineligible reason without writes。担当不一致を拒否。assertionは共通エラーコードのみで、名前にある個別のlatest reason内容までは確認しない。
- 報告（未検証）: C2 :420 — A: stale role is returned as the latest ineligible reason without writes。VIEWERを拒否。個別reason内容は未検証。
- 報告（未検証）: C2 :420 — A: stale permission is returned as the latest ineligible reason without writes。権限失効を拒否。個別reason内容は未検証。
- 報告（未検証）: C2 :420 — A: stale queue is returned as the latest ineligible reason without writes。順番が先頭でない受領を拒否。個別reason内容は未検証。
- 報告（未検証）: C2 :420 — A: stale conflict is returned as the latest ineligible reason without writes。最新の競合ブロックを拒否。個別reason内容は未検証。
- 報告（未検証）: C2 :420 — A: stale task version is returned as the latest ineligible reason without writes。選択時から変化したtask versionを拒否。個別reason内容は未検証。
- 報告（未検証）: C2 :434 — A: the guarded database update rejects a stale application precheck without creating a receipt。task.updateManyがcount=0を返すとVERSION_CONFLICT、全副作用なし。実DBの競合は再現しない。
- 報告（未検証）: C2 :447 — U: an intermediate outbox failure rolls back every receipt record。outbox mockがthrowするとPERSISTENCEを返し状態ゼロだが、createHarnessの$transaction自体がcatch時にsnapshotを復元する（:150-168）。実DB atomicityの証拠にはならず、例外伝播テストとして固有価値があるかは未確定。
- 報告（未検証）: C2 :460 — A: a deadlock retries the whole transaction and creates each side effect once。P2034を1回模擬し、transactionとeligibility各2回、operation一致、各receipt要素1件を検証。DBが実際にdeadlock検出・rollbackする保証ではない。
- 報告（未検証）: C2 :487 — A: a retry observes the latest ineligible reason after the first transaction rolls back。最初のP2034後にpermissionを無効化し、2回目でINELIGIBLE、状態ゼロ。詳細reason自体は検証しない。
- 報告（未検証）: C2 :505 — A: a duplicate request replays the persisted receipt without duplicating side effects。同一要求を2回呼び結果一致、eligibility1回、各副作用1件を確認。tests/unit/awop-06-03-claim-reservation-faults.test.ts:384-407 は既存mock行からのreplayであり、初回作成から再送までの副作用個数は検証しないため同一ではない。
- 報告（未検証）: C2 :538 — A: invalidated receipt cannot be resurrected by replaying its original operation。INVALIDATEDを模擬した元operation再送がREPLAY_CONFLICTで、直前の状態を維持。spec側 requirements/06-task-assignment.md:37 の復活防止に対応。
- 報告（未検証）: C2 :553 — A: only the conflict gate's rejection signal is classified as ineligible。単一登録内で CONFLICT_DECISION_APPLICATION_INPUT_INVALID→INELIGIBLE と、別のError→PERSISTENCE の2ケースを検証し、副作用なし。ループは登録件数を増やさない。
- 報告（未検証）: 件数内訳: C1は宣言8・実行時8（A5/U3）、C2は宣言8・実行時13（A12/U1）。合計宣言16・実行時21（A17/U4）。B/Eとするには同じ入力境界・観測結果・故障を検知する具体的代替が必要で、確認できなかった。Fは互換性・動的参照までの到達不能証明がなく採用しない。

## Follow-up

- なし
