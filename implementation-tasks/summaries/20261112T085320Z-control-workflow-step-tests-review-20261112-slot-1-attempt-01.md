# control-workflow-step-tests-review-20261112 実行Summary

- Task: control-workflow-step-tests-review-20261112
- Worker: slot-1
- Attempt: 1beb8e5a-987a-420f-b2db-b9c542062d47
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-12T08:53:20.144Z

## 実行結果

改訂テストは実際の受付・復旧コールバックと変更対象の step を通る。ネストした replan/checkpoint の診断・再試行に新規回帰は確認できなかったが、その経路を検証する重要なテストが残っている。

## 変更Path

- なし

## 検証

- 指定された patch、前回 Summary、関連ソース・テストの読み取り: 完了。契約に従いテスト、DB、Git は実行していない。

## Findings

- 報告（未検証）: [P2] ネストした checkpoint 失敗の検証が不足している。patch の追加テストは SAVED_EVALUATION step の evidence 読み取りで P2034 と P2004 を注入するが、Supervisor replan が Human Gate または依存タスクと状態遷移を作成した後に checkpoint 作成が失敗する経路を通らない。受付時のそれらの変更と Result・Evidence・acknowledgement の rollback、および復旧時に Result が pending のまま残ることを検証できない。checkpoint に競合と非競合を注入するテストを追加し、診断と私的な原因情報の非公開も確認することを推奨する。根拠: review-staging-workflow-step-outcomes-v2-20261112.patch:99、:319、:337、:405、および src/control-server/workflow/task-workflow-production-continuation.ts:330。
- 報告（未検証）: 観察: 改訂テストの $transaction stub は受付・復旧の callback を実行し、stepReads と rollback を確認する。受付側では Result と Evidence が作成されたことを確認してから stub が配列と command 状態を手動復元し、P2034 を UNAVAILABLE、P2004 を INGRESS_REJECTED と分類することを検査する。これは callback の abort と分類の検査であり、実 DB の rollback 検証ではない。根拠: review-staging-workflow-step-outcomes-v2-20261112.patch:355、:367、:405。
- 報告（未検証）: ベースライン比較: replan 内の checkpoint エラーは、旧実装でも外側の REPLAN error の cause が CHECKPOINT error となり、そのさらに内側の P2034 は分類されず INGRESS_REJECTED となる。patch も checkpoint の cause を捨てて checkpoint step の code を replan の cause にするため、同じ診断と分類を維持する。基礎の競合を失う点は既存の制限であり、新規回帰とは判定しない。根拠: src/control-server/workflow/task-workflow-production-continuation.ts:49、:361、:519、src/control-server/runner-transport/task-transport.ts:332、:2779、および patch:106、:149。
- 報告（未検証）: 再試行について、対象の受付経路は Serializable transaction を直接呼び、runRunnerTransaction を使わない。step 内の競合は旧実装でもラップされており、patch でも abort outcome として扱われるため、自動再試行が新たに失われた証拠はない。復旧経路は失敗を捕捉して pending を維持する。根拠: src/control-server/runner-transport/task-transport.ts:2839、src/control-server/runner-transport/transaction-retry.ts:14、src/control-server/workflow/task-workflow-production-continuation.ts:628。

## Follow-up

- なし
