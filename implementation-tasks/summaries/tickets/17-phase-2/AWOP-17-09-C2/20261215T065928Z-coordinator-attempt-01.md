# AWOP-17-09-C2 担当解除後の候補と優先度

- Worker: coordinator
- Attempt: 手動記録 01
- Outcome: completed
- Execution Repository: workflow
- Updated At: 2026-12-15T06:59:28Z

## 実行結果

[実装記録](./20261215T063932Z-slot-2-attempt-01.md)に対し、awop-workflow `42a289b4df` の変更を結合試験で確認した。

## 変更Path

結合確認に伴う製品の追加変更はない。試験用の複製だけで検証した。

## 検証

専用PostgreSQLでマイグレーションを適用し、Control Plane `3a3eecd753` の試験用複製にこの版のWorkflowを組み込んだ。`cargo test --locked --offline` で `candidate_after_persisted_assignment_change`、`queue_handoff_recovers_only_unclaimed_tasks_and_gives_each_project_a_turn` の2件に合格。

## Findings

担当中は初期値が中で、本人の優先度変更を許可した。既存の担当解除処理を通した後は同じ本人の変更を拒否した。Web、Codex、Claudeの候補が未割当に変わり、DBの担当欄は空、版は1、受領は0件だった。キューの復旧とプロジェクト間の公平性も確認した。

## Follow-up

今回のDB照合は担当・キュー・受領について行った。優先度自体の保存と実際の受領時の再判定は、保存と受領の実装時に再確認する。
