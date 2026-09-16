# 共有型AI開発オーケストレーション基盤 要件定義

- 文書状態：Draft 0.4
- 更新日：2026-08-20
- 対象リリース：2026年9月30日のハッカソン向け公開ベータ（予備期限：10月7日）
- 仮称：未決定

要件を責務単位の文書へ分割した。章番号は分割前から変更していない。

## ドキュメント構成

| 文書 | 収録範囲 | 主な図 |
| --- | --- | --- |
| [01 サービス概要とシステム境界](./requirements/01-overview.md) | 1〜3章 | [システム構成](./requirements/diagrams/01-overview-01.svg) |
| [Coordinator／Worker構成](./requirements/coordinator-worker-architecture.md) | AWOP製品の横断的な実行構成 | [Coordinator／Worker構成](./requirements/coordinator-worker-architecture.md) |
| [02 Project、認証、権限](./requirements/02-project-access.md) | 4章 | [招待からProject参加まで](./requirements/diagrams/02-project-access-01.svg) |
| [03 用語、Request、Task Contract](./requirements/03-request-contract.md) | 5〜6章 | [RequestからTask作成まで](./requirements/diagrams/03-request-contract-01.svg) |
| [04 開発Workflow](./requirements/04-workflow.md) | 7章 | [開発フロー](./requirements/diagrams/04-workflow-01.svg) |
| [05 Local Runner](./requirements/05-local-runner.md) | 8章 | [通信断から再開まで](./requirements/diagrams/05-local-runner-01.svg) |
| [06 Task受領とTask Group](./requirements/06-task-assignment.md) | 9章 | [Task受領フロー](./requirements/diagrams/06-task-assignment-01.svg) |
| [07 競合、範囲変更、Human Gate](./requirements/07-conflict-and-gates.md) | 10〜12章 | [競合判定](./requirements/diagrams/07-conflict-and-gates-01.svg)、[Cancel](./requirements/diagrams/07-conflict-and-gates-02.svg) |
| [08 MapとRepository解析](./requirements/08-maps.md) | 13章 | [Map生成と更新](./requirements/diagrams/08-maps-01.svg) |
| [09 Dashboard、内部API、Artifact](./requirements/09-interface-and-artifacts.md) | 14〜16章 | [Artifact送信](./requirements/diagrams/09-interface-and-artifacts-01.svg) |
| [10 デプロイ構成と非機能要件](./requirements/10-deployment-and-quality.md) | 17〜18章 | [デプロイ構成](./requirements/diagrams/10-deployment-and-quality-01.svg) |
| [11 公開ベータ計画](./requirements/11-release-plan.md) | 19章 | [公開までの工程](./requirements/diagrams/11-release-plan-01.svg) |
| [12 受け入れシナリオ](./requirements/12-acceptance-scenarios.md) | 20章 | AC-01〜AC-22 |
| [13 決定事項と設計開始条件](./requirements/13-decisions.md) | 21〜22章 | A・B・C分類 |
| [14 初回リリース後の将来要件](./requirements/14-post-first-release.md) | 初回リリース対象外の将来設計 | Execution Integrity / Alignment Monitoring |

## 読み方

- 要件本文を正とし、Mermaid図は状態や処理順を把握するための要約として扱う
- 用語の定義は03、Task状態は04、実行管理の詳細は05〜07を参照する
- 要件を変更した場合は、関連する受け入れシナリオと決定事項も更新する
- 番号付きのP0章とAC項目には、本文の意味を変更しない `awop-requirement-id` コメントで安定IDを付ける。本文を変更する場合は、対応するTraceability表、Test、Evidenceの状態を同時にReviewする

## 参考資料

- [Draft 0.3時点の要件定義ドラフト レビュー結果](./requirements-draft-review.md)
