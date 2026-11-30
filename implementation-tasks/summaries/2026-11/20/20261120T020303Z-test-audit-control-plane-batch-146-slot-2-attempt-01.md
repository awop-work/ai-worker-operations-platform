# test-audit-control-plane-batch-146 実行Summary

- Task: test-audit-control-plane-batch-146
- Worker: slot-2
- Attempt: 8cf5412e-3795-4096-ac40-7eabfa8cef11
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T02:03:03.430Z

## 実行結果

静的監査結果: test宣言10箇所、実行時に登録されるテスト14件。主分類はA 13件、U 1件、B/C/D/E/F各0件。テスト内部の反復は独立した登録テストではない。実行状況と検出価値は別軸であり、重複し得る。テストは実行していない。

## 変更Path

- なし

## 検証

- 静的調査のみ（テスト・コマンド実行なし）: 対象ファイル全体、CIとテスト収集、関連仕様、関連unit/integrationテストを確認。CI実績および現在HEADは未検証。

## Findings

- 報告（未検証）: CI: .github/workflows/ci.yml:33-39 → package.json:51-53 のcheck → test:run:regular。tsconfig.control-plane-tests.json:69が対象を含み、scripts/quality/run-compiled-tests.ts:44-60,81-86,98-125がコンパイル済みtestを収集・実行する。database-gate-test-paths.ts:11-13,126-151の除外対象はintegrationのみなので本unitファイルは除外されない。各テストにskip条件はない。CIでの実際の成功・実行は未確認。Dと価値分類は本来重複し得るが、本件にDの根拠はない。
- 報告（未検証）: 基準926772ffe2e8b13644de942190671860012db6c7は提示された作業開始時情報で、現在のHEADや差分は独立確認できていない。後続変更を示す証拠は観察していない。仕様根拠: requirements/03-request-contract.md:96、implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-21-C16-control-plan-chat-route.md:32-46。
- 報告（未検証）: tests/unit/awop-09-21-c16-plan-route.test.ts:122 — A: 公開Task状態のシリアライズ。1登録内で有効7値 READY, IN_PROGRESS, WAITING, REVIEW, CANCELING, DONE, CANCELEDをそのまま返し、無効8値 RUNNING, CANCELLED, 空文字, null, undefined, 0, {}, Object('READY')をnullにする。公開状態の拒否境界を検出。
- 報告（未検証）: tests/unit/awop-09-21-c16-plan-route.test.ts:262 — A: 承認済み未割当PlanのGET 200、全公開フィールド・Task・日時・canReviewPlan=trueを照合。HTTP公開応答の変更を検出。
- 報告（未検証）: tests/unit/awop-09-21-c16-plan-route.test.ts:294 — A: Plan不在は200/null/レビュー不可、repository失敗は503と区別。
- 報告（未検証）: tests/unit/awop-09-21-c16-plan-route.test.ts:312 — A: 1登録で6入力を反復。Plan project不一致・request不一致は409、負のrevision、Task project不一致、Task plan ID不一致、負のTask versionは503。各々部分Planやタイトルの漏出がないことも検査。
- 報告（未検証）: tests/unit/awop-09-21-c16-plan-route.test.ts:334 — A: 自由文POSTが200/SENT、Requester actorとPLAN_REVISION_REQUEST payloadを送信し、Plan versionを変えず、同一キー再送がREPLAYかつ送信1件であることを確認。
- 報告（未検証）: tests/unit/awop-09-21-c16-plan-route.test.ts:387 — A: POST時にoperation storeへRunner ID・session ID・restore generationが渡ることを確認。保存先はモックであり実DBへの永続化は証明しない。実DB側の関連確認はtests/integration/awop-09-21-c16/plan-route.test.ts:588-605。
- 報告（未検証）: tests/unit/awop-09-21-c16-plan-route.test.ts:418 — A: 1登録内で古いversion 409、別ユーザー403、offline Runnerは200/WAITING/RUNNER_OFFLINEかつ送信0件を確認。前2ケースは送信0件を直接確認していない。
- 報告（未検証）: tests/unit/awop-09-21-c16-plan-route.test.ts:452 — A: レビュー権限がなくてもProject memberがPlanを読め、canReviewPlan=falseになるHTTP契約。
- 報告（未検証）: tests/unit/awop-09-21-c16-plan-route.test.ts:474 — A、生成名 'Plan GET preserves project-first review capability checks: wrong user': override userId=OTHER_USER_ID、descriptor参照順[outcome,projectId,userId]、200、Planあり、canReviewPlan=false、送信0。identity不一致をHTTPで拒否。
- 報告（未検証）: tests/unit/awop-09-21-c16-plan-route.test.ts:474 — A、生成名 '...: wrong project': override projectId=other-project、参照順[outcome,projectId]、200、Planあり、canReviewPlan=false、送信0。越境decisionを拒否。
- 報告（未検証）: tests/unit/awop-09-21-c16-plan-route.test.ts:474 — A、生成名 '...: wrong operation': override operationKey=PROJECT_VIEW、参照順[outcome,projectId,userId,operationKey]、200、Planあり、canReviewPlan=false、送信0。別操作の認可decisionを拒否。
- 報告（未検証）: tests/unit/awop-09-21-c16-plan-route.test.ts:474 — U、生成名 '...: allowed': overrides={}、参照順[outcome,projectId,userId,operationKey]、200、Planあり、canReviewPlan=true、送信0。公開成功は同ファイル:262と重なり、descriptor参照順はtests/unit/awop-09-21-c2-request-plan-control.test.ts:1517-1574のallowedケースでも検査するが、同一HTTP境界で全assertionを代替する単独テストは特定できない。参照順は内部詳細なので、ケース全体をB/Cと断定しない。
- 報告（未検証）: tests/unit/awop-09-21-c16-plan-route.test.ts:474 — A、生成名 '...: authorization failure': overrides={}だがauthorizeが例外、参照順[]、200、Planあり、canReviewPlan=false、送信0。認可障害時の安全なHTTP表示を検出。
- 報告（未検証）: tests/unit/awop-09-21-c16-plan-route.test.ts:508 — A: Project認可DENIEDの非参加者GETが404で、approved projectionとPlan persistenceの読み取りを両方行わない。情報漏洩防止を確認。
- 報告（未検証）: 生成ケース5件は:467-473の配列で登録される。各生成ケースには公開結果に加えProxy descriptor読取順という内部詳細のassertionが混在する。下位control境界のtests/unit/awop-09-21-c2-request-plan-control.test.ts:1517-1574にも同一decision値があるが、HTTP直列化・statusは検査しないため、境界が異なりBとはしない。integrationのtests/integration/awop-09-21-c16/plan-route.test.ts:549-615にはGET、POST、再送、staleの重なりがあるが、全入力・観測を一致させていないため単純な代替とはしない。

## Follow-up

- なし
