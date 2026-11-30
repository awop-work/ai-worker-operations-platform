# control-evaluator-result-dbtest-review-20261112 実行Summary

- Task: control-evaluator-result-dbtest-review-20261112
- Worker: slot-1
- Attempt: 58bf1eb5-1af4-42b9-829b-053fec126880
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-12T07:52:59.073Z

## 実行結果

指定された差分を静的レビューした。追加された rollback ケースは実DBトランザクションを使うが、実際に発行された Command を改変しているため、本番経路での rollback の証拠にはならない。DB・テストは指示どおり実行していない。

## 変更Path

- なし

## 検証

- 指定 patch、前回 Summary、対象実装・integration test の読み取り: 静的照合のみ。実DBおよびテストの実行は禁止されているため未実施。

## Findings

- 報告（未検証）: 【要修正】rollback ケースは専用 fixture と実際に発行された Command を使っていない。patch の review-staging-evaluator-result-v3-20261112.patch:998-1019 では、発行済み impactReview の evaluationResult.resultVersion を変更した invalidReview を、元の savedCommand と組み合わせて acceptTaskWorkflowResult に直接渡している。実際の transport は src/control-server/runner-transport/task-transport.ts:2826-2836 で保存済み Command から workflowCommand を読み込むため、この組み合わせは通常の ingress から到達できない。実際の発行内容を使い、書き込み後に continuation が失敗する専用 fixture を設ける必要がある。既存の tests/integration/awop-04-13-result-continuation.test.ts:363-389 には未分類 Evaluator failure の実DB rollback ケースがあるため、その観測範囲も踏まえて不足分を確認する。
- 報告（未検証）: 【要修正】不一致 replay と membership loss の拒否理由が検証されていない。patch の review-staging-evaluator-result-v3-20261112.patch:981-985 は assert.rejects のみで、send は tests/integration/awop-04-13-result-continuation.test.ts:197-209 で transport エラーだけでなく ACK 確認失敗も例外に変換する。別の障害による拒否でも成功するため、各ケースで transport のエラーコードと該当する診断境界を検証する必要がある。
- 報告（未検証）: 【観測】完全一致 replay は同じ evaluation、output、resultId を production transport に再送し、不一致 replay は summary を変更している。membership は同じ fixture の所属を LEFT にしてから finally で ACTIVE に戻す。受理済み OperationResult の不変性は確認するが、replay による Evidence や後続 Command の重複は比較していない（review-staging-evaluator-result-v3-20261112.patch:975-990）。
- 報告（未検証）: 【観測】追加 rollback の snapshot は Result、Evidence、Command、Task を比較する（review-staging-evaluator-result-v3-20261112.patch:1006-1023）。失敗箇所は Impact 更新前の Evaluator validation であるため、Impact 更新後の rollback を検証するものではない。実DBでの成否は未確認。

## Follow-up

- 実際に発行された Command と独立した fixture で continuation の書き込み後の失敗を再現し、必要な永続データを前後比較する。
- 専用テストDBで対象 integration test を実行し、拒否診断と rollback を確認する。
