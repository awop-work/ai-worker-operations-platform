# Workflowロールバックのエラー整理

- Task: AWOP-10-35
- Worker: coordinator
- Outcome: 実装・局所検証済み
- Execution Repository: control-plane

## 変更

Workflow結果の受領時、トランザクションを中断する通常のErrorと検証失敗の結果を別に保持するようにした。同じErrorだけを検証結果へ戻し、他の例外は伝播する。各試行の開始時に両方を初期化し、rollbackと既存の失敗結果を維持する。

## 検証

関連単体テスト42件、製品・テストの型検査、対象Lint、差分確認が成功した。独立した静的レビューでは具体的な回帰は見つからなかった。単体テストは模擬トランザクションであり、実DBのrollbackと失敗伝播は最終検証に残る。
