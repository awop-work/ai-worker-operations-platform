# 仕様リポジトリの文書整理

- 担当はCoordinator。実行リポジトリは `spec`。結果は `completed`。
- 更新時刻は `2026-12-09T14:56:48Z`。

## 実行結果

READMEを導入手順と参照先に絞り、初期実装計画と2026年10月時点の残作業一覧を過去の記録として明示した。Control Planeの構成、ライブラリの版管理、CI、配布手順に重複していた説明を整理した。ローカルDBと配布・復旧の手順は、操作に必要な判断条件と参照先を残して短くした。

Phase 1の完了条件を決定事項から参照するようにし、Workflow、Map、受け入れシナリオで繰り返していた同じ要件文を削った。

## 変更Path

- `README.md`、`requirements-draft.md`、`implementation-plan.md`
- `implementation-tasks/README.md`、`implementation-tasks/REMAINING_TICKETS.md`
- `requirements/04-workflow.md`、`requirements/08-maps.md`、`requirements/12-acceptance-scenarios.md`
- `docs/architecture/system-architecture.md`、ADR 0008・0009、Control Planeの分離計画
- ローカルPostgreSQL、配布・復旧、Staging・Productionの手順

## 検証

- `git diff --check` と変更したリンク、見出しを削った箇所への参照を確認した。
- Phase 1の決定本文と、各要件章のそれ以外の本文が変更前と一致することを確認した。
- `check-traceability`、`check-decision-mapping`、`check-open-decisions` は、変更前の `00130410` と変更後でともに失敗した。診断を比較し、追加や消失がないことを確認した。既存の診断にはチケットの依存循環と工数の不整合が含まれる。
