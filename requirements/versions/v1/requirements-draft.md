# AWOP 第1リリース 要件の目次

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
| [12 受け入れシナリオ](./requirements/12-acceptance-scenarios.md) | 20章 | AC-01〜AC-23 |
| [13 決定事項と設計開始条件](./requirements/13-decisions.md) | 21〜22章 | A・B・C分類 |
| [14 初回リリース後の将来要件](./requirements/14-post-first-release.md) | 初回リリース対象外の将来設計 | Execution Integrity / Alignment Monitoring |

[第2リリースの要件目次](../../README.md)
