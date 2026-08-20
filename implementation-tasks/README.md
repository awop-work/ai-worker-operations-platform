# 実装タスク

このディレクトリは、[要件定義 Draft 0.4](../requirements-draft.md)と[実装計画](../implementation-plan.md)に基づくローカルチケットを管理する。

外部のIssue管理サービスには同期していない。外部サービスへ登録する場合は、対象サービス、Repository、送信内容、作成するIssueを確認してから実施する。

## ディレクトリ

| 領域 | ディレクトリ | 標準工数 |
| --- | --- | ---: |
| 01 システム境界と共通基盤 | [01-system-boundary](./01-system-boundary/) | 35人日 |
| 02 Project、認証、権限 | [02-project-access](./02-project-access/) | 60人日 |
| 03 RequestとTask Contract | [03-request-contract](./03-request-contract/) | 45人日 |
| 04 開発Workflow | [04-workflow](./04-workflow/) | 160人日 |
| 05 Local Runner | [05-local-runner](./05-local-runner/) | 130人日 |
| 06 Task受領とTask Group | [06-task-assignment](./06-task-assignment/) | 45人日 |
| 07 競合、範囲変更、Human Gate | [07-conflict-and-gates](./07-conflict-and-gates/) | 125人日 |
| 08 MapとRepository解析 | [08-maps](./08-maps/) | 80人日 |
| 09 Dashboard、内部API、Artifact | [09-interface-and-artifacts](./09-interface-and-artifacts/) | 115人日 |
| 10 デプロイと非機能要件 | [10-deployment-and-quality](./10-deployment-and-quality/) | 75人日 |
| 11 公開ベータ計画 | [11-release-plan](./11-release-plan/) | 25人日 |
| 12 受け入れシナリオ | [12-acceptance-scenarios](./12-acceptance-scenarios/) | 25人日 |
| 13 決定事項と設計開始条件 | [13-decisions](./13-decisions/) | 30人日 |
| **合計** |  | **950人日** |

## 実行順

[チケット開始順](./EXECUTION_ORDER.md)に、全115チケットの並行開始Wave、決定Gate、契約Gateをまとめている。Waveは一斉開始日ではなく、各チケットの依存が揃う相対順として扱う。

## Task実行Summary

[Task実行Summary](./summaries/)に、Agentごとの実行結果、検証、共有事項、Blocker、次のActionを保存する。並行編集の競合を避けるため、一つの中央Summaryは作らず、Task IDとAgent実行ごとに別ファイルを使う。

## チケットの単位

各Markdownファイルを一つの親チケットとして扱う。親チケットは、独立した成果物と受け入れ条件を持つ範囲にとどめる。

見積もりが5人日を超える親チケットは、担当者が着手前に1〜5人日の子チケットへ分割する。分割時に新しい機能を加えず、親チケットの対象、対象外、受け入れ条件を引き継ぐ。

状態は次のいずれかを使う。

- `TODO`
- `IN_PROGRESS`
- `BLOCKED`
- `DONE`
- `CANCELED`

## 着手条件

チケットを`IN_PROGRESS`にする前に、次を確認する。

- 対応要件と受け入れ条件が特定されている
- 依存チケットが完了しているか、Mockまたは固定済み契約で代替できる
- 未決定事項がある場合、仮定、決定者、決定期限が記録されている
- 変更する範囲と変更しない範囲が明確である
- 外部接続やデータ送信が必要な場合、対象と送信内容の承認を得ている

## 完了条件

チケットを`DONE`にするには、次をすべて満たす。

- 仕様書の該当要件を満たす最小限の実装である
- 関係のない機能、将来用の拡張、別領域のRefactorを含まない
- 変更した規則をUnit TestまたはIntegration Testで検証している
- Project越境、古いVersion、重複処理など、該当する否定系を検証している
- Migration、運用手順、利用者向け解除手順が必要な場合は同じチケットで更新している
- Test結果とEvidenceの参照を記録している
- 実装担当以外が、認可、排他、復旧、外部書き込みの変更をレビューしている

## 実装上の制約

- 既存の共通契約を優先し、領域ごとに独自のID、状態機械、認可方式を作らない
- 共有されない処理は共通化せず、短い直接実装を優先する
- 抽象化は二つ以上の実装が現在必要な場合、または仕様がAdapter境界を要求する場合に限る
- Errorには理由コードと解除手順を持たせ、内部情報やSecretを含めない
- チケット外の改善を見つけた場合は実装へ混ぜず、別チケット候補として記録する

## テンプレート

新しいチケットは[_TICKET_TEMPLATE.md](./_TICKET_TEMPLATE.md)を使用する。
