# test-audit-control-plane-batch-050 実行Summary

- Task: test-audit-control-plane-batch-050
- Worker: slot-1
- Attempt: 3a5b4c4b-04d2-4708-b279-594b54d6d652
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T19:41:47.555Z

## 実行結果

静的監査: 17個のtest宣言から29実行ケース（DB側10宣言→22ケース、招待側7宣言→7ケース）。主分類は A 28、U 1、B/C/D/E/F 0。実行状況は価値分類と重複し、29ケースすべてに現行CI実行漏れのD相当がある。Aは個々の境界と故障を検出する価値判断であり、全Repositoryに同等試験が絶対存在しないという証明ではない。指定基準926772ffe2e8b13644de942190671860012db6c7から後の変更を示す証拠は得ていないが、HEAD自体は独立検証していない。

## 変更Path

- なし

## 検証

- 静的調査のみ（テスト実行なし）: 対象2ファイルの全宣言・動的登録、CI、コンパイル対象、関連要件を確認。実行結果や現HEADの独立検証は未取得。

## Findings

- 報告（未検証）: CI共通: .github/workflows/ci.yml:33-39 は通常チェックで RUN_DATABASE_INTEGRATION=0、package.json:43-45,51-53 はコンパイル済みテストを実行し、scripts/quality/run-compiled-tests.ts:71-125 は指定dist配下を探索する。DBファイルは tsconfig.control-plane-tests.json:62-63 に含まれるが、tests/integration/web-self-task-receipt.test.ts:22-33 の全ケースがskipされる。PR用明示ゲート .github/workflows/ci.yml:68-105 および手動matrixの各actionに当該ファイル指定なし。通常環境以外の専用DBで RUN_DATABASE_INTEGRATION=1 として手動実行する可能性はあるため、テスト自体が到達不能という意味ではない。
- 報告（未検証）: 招待ファイル: tsconfig.control-plane-tests.json:38-160、tsconfig.repository-remaining.json:33-105、tsconfig.repository-maintenance.json:28-38、tsconfig.json:30-38 の対象に tests/invites/confirmation-code-route.test.ts がなく、CIの明示ゲートにも指定なし。従って標準ビルド・通常CIで登録されないD相当。実行状況と各ケースの契約価値は別に記す。
- 報告（未検証）: 根拠要件: spec requirements/06-task-assignment.md:33 は自己受領の単一Transaction、失敗時rollback、再送・CLI競合とWAITINGを明記。spec requirements/02-project-access.md:56-58,61 は招待確認、期限、再発行、受諾時再確認と秘密値保護を定める。
- 報告（未検証）: tests/integration/web-self-task-receipt.test.ts:68 A — 未割当から自己受領: assignment/version、Claim・Lease・Reservation・Execution・Outbox各1件、重複再送、Runner claimと結果永続化を一連で検査。実DBからtransportまでのユーザーフロー。
- 報告（未検証）: tests/integration/web-self-task-receipt.test.ts:112 A — 既存自己割当の受領と他人割当・解除の非受領、conflict decision不変およびreceipt副作用なしを一つのケースで検査。
- 報告（未検証）: tests/integration/web-self-task-receipt.test.ts:137-138 は1宣言から13登録。全てA: 各入力で拒否理由、assignment=null/version=7、Claim/Lease/Reservation/Execution/Outboxなし、audit増加なしを実DBで検査する。waitingはWAITING情報の維持も検査。以下は各生成ケース。
- 報告（未検証）: tests/integration/web-self-task-receipt.test.ts:138 A — binding: Repository Runner bindingをREVOKEDにしRUNNER_UNAVAILABLE。
- 報告（未検証）: tests/integration/web-self-task-receipt.test.ts:138 A — provider: Runner CLI availability削除でRUNNER_UNAVAILABLE。
- 報告（未検証）: tests/integration/web-self-task-receipt.test.ts:138 A — runner-paused: Runner PAUSEDでRUNNER_UNAVAILABLE。
- 報告（未検証）: tests/integration/web-self-task-receipt.test.ts:138 A — permission: TASK_RECEIVE権限無効化でPROJECT_ACCESS_DENIED。
- 報告（未検証）: tests/integration/web-self-task-receipt.test.ts:138 A — membership: membership LEFTでTASK_ASSIGNMENT_FORBIDDEN。
- 報告（未検証）: tests/integration/web-self-task-receipt.test.ts:138 A — session: application session REVOKEDでTASK_ASSIGNMENT_FORBIDDEN。
- 報告（未検証）: tests/integration/web-self-task-receipt.test.ts:138 A — dependency: 未完了先行TaskでTASK_NOT_RECEIVABLE。
- 報告（未検証）: tests/integration/web-self-task-receipt.test.ts:138 A — queue: eligibleAtが未来ならTASK_NOT_RECEIVABLE。
- 報告（未検証）: tests/integration/web-self-task-receipt.test.ts:138 A — stale-version: expectedVersion=6でTASK_ASSIGNMENT_CONFLICT。
- 報告（未検証）: tests/integration/web-self-task-receipt.test.ts:138 A — conflict: map version更新でTASK_NOT_RECEIVABLE。
- 報告（未検証）: tests/integration/web-self-task-receipt.test.ts:138 A — waiting: HUMAN_GATEのWAITINGでALREADY_STARTED、状態とwaitingInfo維持。
- 報告（未検証）: tests/integration/web-self-task-receipt.test.ts:138 A — restore: session restoreGenerationを1増やしFORBIDDEN。
- 報告（未検証）: tests/integration/web-self-task-receipt.test.ts:138 A — runner-slot: 別Taskのactive Claim/held Lease/executionでQUEUE_FULL。
- 報告（未検証）: tests/integration/web-self-task-receipt.test.ts:197 A — 並行Web保存で少なくとも一方成功、active ClaimとOutboxが各1。名前は二重Execution防止だがExecution件数そのものはassertしていない。
- 報告（未検証）: tests/integration/web-self-task-receipt.test.ts:207 A — Web/CLI同時受領後のactive Claim・Execution・Outbox各1。Promise.allSettledの各結果は検査しないため、双方の応答契約は保証しない。
- 報告（未検証）: tests/integration/web-self-task-receipt.test.ts:224 A — CLIの初回eligibility読取後、2回目transaction直前にmembership失効しPROJECT_ACCESS_DENIED、副作用なし。transactionCount=2への依存は実装順序に敏感だが、検出対象は権限失効競合。
- 報告（未検証）: tests/integration/web-self-task-receipt.test.ts:258 A — 受領後の担当解除を古い保存で復活できずCONFLICT、active Claimとpending Outboxなし。
- 報告（未検証）: tests/integration/web-self-task-receipt.test.ts:270 A — production compositionに渡したqueue policyがPROJECT_CLAIM_LIMITを返し、自己割当とreceiptを残さない。
- 報告（未検証）: tests/integration/web-self-task-receipt.test.ts:286 A — 受領後にTASK_RECEIVE権限を剥奪して同一入力を再送するとFORBIDDEN、Outboxは増えない。
- 報告（未検証）: tests/integration/web-self-task-receipt.test.ts:298 A — 汎用AI CLI結果にProvider認可情報がなければtransport ingress拒否、operationResultを保存しない。
- 報告（未検証）: tests/invites/confirmation-code-route.test.ts:113 A — 発行成功時の200/SENT/no-storeとサーバー導出したproject、invite、token hash、利用者、generationを検査し、レスポンスにコード・宛先を返さない。
- 報告（未検証）: tests/invites/confirmation-code-route.test.ts:130 A — reissue=trueがissueではなくreissueを呼び、200/SENTを返す。
- 報告（未検証）: tests/invites/confirmation-code-route.test.ts:155 U — resend=trueをreissueとして受理する互換alias。src/app/api/invites/[token]/confirmation-code/route-implementation.ts:98-108 に現行実装はあるが、互換維持要件や動的利用者の十分な証拠がなく、A/Fの確定は避ける。
- 報告（未検証）: tests/invites/confirmation-code-route.test.ts:173 A — 未認証403/INVITE_ACCESS_DENIEDとCSRF欠落403/AUTH_CSRF_REJECTEDを1登録で検査。
- 報告（未検証）: tests/invites/confirmation-code-route.test.ts:195 A — 不正なrecipientEmail入力400とissue未呼出、期限切れ・取消済み招待の404を1登録で検査。
- 報告（未検証）: tests/invites/confirmation-code-route.test.ts:230 A — token targetなし404、lifecycle拒否404、invite ID不一致503を検査し、スコープおよびfail-closed応答を保護。
- 報告（未検証）: tests/invites/confirmation-code-route.test.ts:264 A — 別のaccept routeの成功200、DENIED→404、INVALID_INPUT→400、CONFLICT→409、ALREADY_MEMBER→409、および投げられたコード付き値・Errorの503/情報非開示を1登録で検査。tests/invites/confirmation-code-route.test.ts:279-296 の4要素はtest登録の生成ではなく、1ケース内の反復assertである。
- 報告（未検証）: 重複判定: tests/unit/web-self-task-receipt.test.ts:38-67,108-131 はrouteやmock transactionで一部関連するが、対象DB試験と同一の永続化・競合境界ではない。したがってB/Eと断定しない。Fも互換性・動的参照の排除を示す証拠がないため使用しない。

## Follow-up

- CI漏れの修正要否、特に専用test DBを必要とする22ケースをどのゲートに登録するか判断する。
- resend aliasの公開互換要件と動的利用状況を確認し、Uを再分類する。
