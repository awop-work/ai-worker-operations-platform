# test-audit-normalize-control-plane-024 実行Summary

- Task: test-audit-normalize-control-plane-024
- Worker: slot-1
- Attempt: 21e69e14-87f5-4131-a78e-fe06872e4461
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T04:26:13.628Z

## 実行結果

独立静的照合: 15 test宣言、登録時15ケース、動的test生成0。主分類はA 15、B/C/D/E/F/U 0。CI選択は別軸で、15件とも現行CI設定ではDB本体を実行しない。内部ループを展開した最大39の論理試行はtest登録数でも観測実行数でもない。元報告のA 12/U 3に対し、3件を障害注入段階と実DBロールバック境界の違いからAと判断した。テストや外部接続は実施していない。

## 変更Path

- なし

## 検証

- 静的な対象・関連source・要件・元報告・CI設定の閲覧: 完了。テスト実行、CI結果確認、ファイル変更はしていない。

## Findings

- 報告（未検証）: 基準と範囲: 元報告は spec:implementation-tasks/summaries/2026-11/19/20261119T152718Z-test-audit-control-plane-batch-024-slot-1-attempt-01.md:12,29-34。対象は全て control-plane:tests/integration/awop-06-08-resume-priority-execution.test.ts。以下の行番号はこのファイルのtest宣言を指す。要件根拠は spec:requirements/06-task-assignment.md:94-100、spec:requirements/03-request-contract.md:60、spec:requirements/10-deployment-and-quality.md:121-134。
- 報告（未検証）: 選択条件: 対象:33-59,622-630はRUN_DATABASE_INTEGRATION=1とloopbackのawop_test URLを要求。control-plane:tsconfig.control-plane-tests.json:85に対象が含まれ、control-plane:package.json:43-45,52とcontrol-plane:scripts/quality/run-compiled-tests.ts:44-60,98-122によって通常checkで発見されるが、control-plane:.github/workflows/ci.yml:33-39はDB opt-inを0に固定する。PR DBゲート:68-105と手動DBゲート:158-199およびcontrol-plane:.github/actions/run-workflow-database-gates/action.ymlには対象指定がなく、.github内の対象名検索でも一致なし。従って15宣言のDB本体は定義されたCI経路では実行されない。CI成功や実測skipは未確認。
- 報告（未検証）: 宣言:633 — A、登録1、論理試行1。通常再開でTask・新旧Execution/Lease・保持Claim/Reservation・Outboxを実DBから検証し、旧Executionをcurrentでないと拒否する（対象:641-725）。restore再開の:1169は異なる世代とINVALIDATED状態なので同一ケースではない。
- 報告（未検証）: 宣言:731 — A、登録1、最大論理試行3（LEFT、VIEWER、TASK_EXECUTE欠落）。各失権入力で拒否と複数表の不変を検証する（対象:736-760）。失敗すると後続反復は走らない。
- 報告（未検証）: 宣言:767 — A、登録1、論理試行1。未commit membership失効と別caller-owned transactionの再開競合で永続化エラーとWAITING保持、失効commit後の拒否を確認（対象:775-783）。:731の事前失効のみの入力とは異なる。
- 報告（未検証）: 宣言:789 — A、登録1、論理試行1。履歴ID生成失敗を注入し、外側transactionのsentinel更新をcommitしながら再開関連行をrollbackする（対象:797-826）。caller-owned savepointは control-plane:src/control-server/task-assignment/claim-reservation/claim-reservation-waiting-resume.ts:780-794。
- 報告（未検証）: 宣言:832 — A、登録1、論理試行1。Execution作成後のvalidation read失敗でrollbackと外側commitを検証（対象:851-891）。:789の履歴生成失敗は同source:612-634でvalidationより後の障害であり、validation読取自体の例外を検出できない。元報告Uから、固有の故障段階を持つ実DB原子性としてAに変更。
- 報告（未検証）: 宣言:897 — A、登録1、最大論理試行17（post-CAS claim読取失敗1、execution/lease×新旧2×identity4の16）。Task/Claim等のrollbackと外側commitを検証（対象:905-1011）。source:650-710はCAS後に各行のscopeを再検証する。:1110のversion不一致とは入力と検査が異なる。identityReadsの順序断言（対象:986-987）単独は内部順序依存でC相当だが、ケース全体をCとしない。元報告UからA。
- 報告（未検証）: 宣言:1018 — A、登録1、最大論理試行6。restore後のclaim/reservation/repository version変更、旧Execution状態、旧Lease世代、新Session閉鎖について拒否とDB不変を確認（対象:1023-1048）。:1439と:1459は通常再開で入力も異なる。
- 報告（未検証）: 宣言:1056 — A、登録1、論理試行1。queue revision変更後に新Decisionを永続化し、明示指定の古いDecisionを拒否して書込みを防ぐ（対象:1064-1103、source:534-540）。単なるsnapshot staleとは異なる。
- 報告（未検証）: 宣言:1110 — A、登録1、最大論理試行2（CAS不一致、CAS後のclaim再読version不一致）。注入時に実DB上のclaim versionを変え、失敗後の全体rollbackと外側commitを確認（対象:1115-1161、source:650-677）。:897の読取例外・identity mismatchとは異なる。元報告UからA。
- 報告（未検証）: 宣言:1169 — A、登録1、論理試行1。restore後の保持Claim世代更新、新session/Execution/Lease、旧Execution無効化、ReservationとOutboxを実DBで確認（対象:1177-1277）。通常再開:633とは旧世代失効・再bindが異なる。
- 報告（未検証）: 宣言:1286 — A、登録1、論理試行1。実Queue dispatchがWAITINGを選択しtransaction-bound resumeを行い、READY queue entryを保持する（対象:1303-1346）。control-plane:tests/unit/awop-06-08-resume-priority-execution.test.ts:153-193は選択規則のみ、control-plane:tests/integration/awop-06-06-waiting-lease-release.test.ts:951-987は異なるProject公平性であり、同一dispatch後のresume書込みを確認しない。
- 報告（未検証）: 宣言:1352 — A、登録1、論理試行1。実行中Taskがcapacityを占めるとdispatchを行わず、両Executionとqueueを保持する（対象:1363-1433）。unit test:153-173の純粋選択判定だけでは実DB capacityの集計・dispatch接続を検出しない。
- 報告（未検証）: 宣言:1439 — A、登録1、論理試行1。Decision作成後のReservation version変更で通常再開を拒否しExecution数とWAITINGを保持（対象:1446-1453）。:1018はrestore後の入力であり同一ではない。
- 報告（未検証）: 宣言:1459 — A、登録1、論理試行1。Repository baselineとversionを変更後、通常再開を拒否しExecution数とWAITINGを保持（対象:1466-1473）。:1018のrepository反復はrestore後のversion変更のみで、baseline変更も同じではない。
- 報告（未検証）: 宣言:1479 — A、登録1、論理試行1。RunnerをOFFLINEへ変更後、通常再開を拒否しExecution数とWAITINGを保持（対象:1486-1493）。control-plane:tests/unit/awop-06-08-resume-priority-execution.test.ts:195-209はrunnerOnline=falseの規則のみで、DB Runner状態から条件を読む経路は代替しない。
- 報告（未検証）: 件数の解釈: 15宣言すべて静的登録各1。ループを個別の論理試行として数えると通常11、複合3+17+6+2の計39が最大。ただし一つのtest内で失敗時は以降が実行されず、観測された実行件数ではない。価値分類のAはCI実行を意味しない。B/Eは同一入力・結果・故障を満たす具体的代替が確認できず、Fは互換・migration・動的参照の網羅をしていないため付与しない。

## Follow-up

- CIでのDB本体未選択を解消するか判断する場合、実行時間とrestore generation共有・DB隔離を確認し、対象ケースを適切なDBゲートに選択することを検討する。
- :897のidentityReads順序依存の断言は、scope拒否とrollbackの保証とは区別して保守価値を検討する。
