# test-audit-control-plane-batch-106 実行Summary

- Task: test-audit-control-plane-batch-106
- Worker: slot-2
- Attempt: 6f53bcd2-002d-459d-bc16-6d8300175997
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-20T01:20:59.687Z

## 実行結果

静的調査で3ファイルの16宣言・16登録ケースを確認。暫定分類はA 13、U 3、B–F 0。ループは登録追加でなく各ケース内部の入力反復。Aは重要境界としての暫定評価であり、全テストとの唯一性は証明していないため、削除判断の根拠としては追加照合が必要。テスト実行・変更なし。

## 変更Path

- なし

## 検証

- 静的閲覧のみ: 16宣言・16登録を確認。CI設定とテスト本文を読んだがテストは契約により実行していない。

## Findings

- 報告（未検証）: CI実行経路: .github/workflows/ci.yml:33-39 → package.json:51-53,45 → tsconfig.control-plane-tests.json:69 → scripts/quality/run-compiled-tests.ts:44-60,81-86,98-125。3ファイルはunitのawop-*.test.tsに一致し、DB gate除外はtests/integrationに限定される（scripts/quality/database-gate-test-paths.ts:11-13,126-151）。コード上skipや条件付き登録はない。CIで実際に成功・実行されたことは未確認。価値分類と実行状態は独立し得る。
- 報告（未検証）: tests/unit/awop-06-08-resume-priority-execution.test.ts:139 A: resolved waiting reasons remain WAITING while becoming resumable。解決後もWAITINGとwaitingInfoを保持しRESUMABLEを返す。
- 報告（未検証）: tests/unit/awop-06-08-resume-priority-execution.test.ts:153 A: prioritizes the oldest resumable WAITING Task only after the current Task ends。実行中Taskを停止せず維持し、終了後は非再開候補を除き優先順を返す。
- 報告（未検証）: tests/unit/awop-06-08-resume-priority-execution.test.ts:195 A: fails closed when any latest resume condition is stale。単一登録内で dependencyResolved、conflictCurrent、baselineCurrent、runnerOnline、executionSlotAvailable、bindingCurrent の6項目をfalseにし、それぞれ対応するreasonとWAITINGを検証。restoreGenerationCurrentとcontractCurrentはこのループに含まれない。
- 報告（未検証）: tests/unit/awop-06-08-resume-priority-execution.test.ts:212 A: requires the assigned user, released old Lease, and a fresh Session/Execution。正常条件のRESUME_READYと旧Execution ID再利用の拒否を検証。タイトルにある他の条件の否定ケースはこの宣言では検証していない。
- 報告（未検証）: tests/unit/awop-06-08-resume-priority-execution.test.ts:252 U: resume transition and execution validator fence the old attempt。正常遷移・新attempt snapshot・Runner offline拒否を検証するが、旧ResultはWAITING状態でTASK_STATE_MISMATCHとなる入力であり、再開後の旧Result拒否を実証していない。独自性も未確認。
- 報告（未検証）: tests/unit/awop-06-08-resume-priority-execution.test.ts:302 A: restore WAITING resumes by rebinding the Claim to the new generation。旧INVALIDATED、新generation 8のExecution/Lease/SessionでVALIDとsnapshotを検証。実際のDB rebind操作そのものは検証していない。
- 報告（未検証）: tests/unit/awop-06-08-resume-priority-execution.test.ts:332 A: resume requires each claim, execution and Lease to belong to the same Task。正常例と、claim・oldExecution・oldLease・newExecution・newLeaseのprojectId/taskIdの10組、およびclaim以外の4所有物のclaimId相違を拒否する単一登録。
- 報告（未検証）: tests/unit/awop-06-08-resume-priority-execution.test.ts:347 A: restore pre-rebind validates actual old and new identity, generation and state。正常pre-rebindをVALID、通常validatorをINVALIDとし、16個の異常入力を拒否。内訳はclaim task/generation/released、old execution generation/status、old lease status/session、new execution claim/status、new lease generation/status/releasedAt、new session ID/runner/status/closedAt。いずれも同一登録内。
- 報告（未検証）: tests/unit/awop-06-08-resume-priority-execution.test.ts:382 A: restore rebind accepts a pre-existing non-runner waiting reason。既存DEPENDENCY待機の復元後generation 8をVALIDとしsnapshotを確認。302行のRUNNER_RECONNECT待機とは入力境界が異なる。
- 報告（未検証）: tests/unit/awop-06-09-r4-safety-product-paths.test.ts:14 A: recognizes the Runner result.stop safe-stop proof。resultからstopを取り出しSAFE_STOP/processGroupStoppedへ解釈する組合せを検証。
- 報告（未検証）: tests/unit/awop-06-09-r4-safety-product-paths.test.ts:33 A: does not treat a missing or incomplete Runner stop result as proof。stop欠落、stopを内包する不完全な入力、descriptor取得でthrowするProxyを拒否。内包入力のみであり、直接渡された不完全stopの全形状を検証するわけではない。
- 報告（未検証）: tests/unit/awop-06-09-r4-safety-product-paths.test.ts:44 A: Runner command claim skips durable Safety Queue rows。mock outboxのSAFETY行の後に通常コマンドを返しCLAIMED IDと2回取得を検証。実DBでの永続化や競合は未検証。
- 報告（未検証）: tests/unit/awop-06-assignment-principal-guard.test.ts:9 A: assignment rejects invalid sessions before membership or task access。8入力: sessionなし、generationなし、REVOKED、user不一致、DB generation不一致、session generation不一致、idle期限、absolute期限。それぞれFORBIDDENとmembership/task未アクセスを検証。
- 報告（未検証）: tests/unit/awop-06-assignment-principal-guard.test.ts:41 U: receipt rejection aborts the assignment and audit transaction。assignment・audit書込み後の拒否、throw、mockによるrollbackと戻り値を検証するが、mock自身がstateを巻き戻すため実DBの原子性は証明しない。同一境界・故障の代替テストは未確定。
- 報告（未検証）: tests/unit/awop-06-assignment-principal-guard.test.ts:75 A: CLI receive and resume reject invalid principals before request and database access。principalのnull、文字列、空runnerId、空ownerUserId、空sessionId、文字列generation、負数、小数の8種×receive/resumeの16入力で拒否し、request getter未読とtransaction回数0を検証。登録は1件。
- 報告（未検証）: tests/unit/awop-06-assignment-principal-guard.test.ts:137 U: CLI resume rolls back a denied projection and reports its decision safely。observerThrows=false/trueの2入力で拒否、mock transaction rollbackイベント、診断内容を検証。診断の内部詳細の価値と同じ境界を検出する代替の有無は未確定。実DB rollbackの証明ではない。
- 報告（未検証）: 要件根拠: requirements/07-conflict-and-gates.md:108,232-234 は再開時の最新競合確認・安全停止後のLease解放・同一Runnerで新Executionを要求し、requirements/09-interface-and-artifacts.md:115 はCLI受領にWebと同じ認可等を要求。対象ループはいずれもtest登録の内部にあり、入力反復数と実行時テスト数は異なる。
- 報告（未検証）: baseline 926772ffe2e8b13644de942190671860012db6c7は依頼者提供値。現在のHEADを独立検証する手段は使用しておらず、後続変更の有無は未確認。既存audit分類は参照していない。

## Follow-up

- Aの唯一性を確定するには関連する代替テストについて入力境界・観測結果・検出故障の一致を照合する。特に252、41、137行のUは実DB・他のテストを含め追加調査する。
- 現在のHEADと指定baselineの一致を、許可された読み取り手段で確認する。
