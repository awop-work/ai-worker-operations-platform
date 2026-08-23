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

[チケット開始順](./EXECUTION_ORDER.md)に、既存チケットと継続的Repository衛生のFollow-upを含む並行開始Wave、決定Gate、契約Gateをまとめている。Waveは一斉開始日ではなく、各チケットの依存が揃う相対順として扱う。

## Task実行Summary

[Task実行Summary](./summaries/)に、Agentごとの実行結果、検証、共有事項、Blocker、次のActionを保存する。並行編集の競合を避けるため、一つの中央Summaryは作らず、Task IDとAgent実行ごとに別ファイルを使う。

## チケットの単位

各Markdownファイルを一つのチケットとして扱う。親チケットは、独立した成果物と受け入れ条件を持つ範囲を定義し、子チケットは親の対象と受け入れ条件を分割した実行単位とする。子チケットは親の範囲を拡張せず、親チケットは全子チケットの完了と親の受け入れ条件確認後に完了とする。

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

## チケットの進め方

チケットはWaveの配置だけで着手や完了を判定しない。次の順で作業単位、依存、競合、進捗、受け入れを確認する。

### 1. 作業単位を確定する

- 対象Ticketが親か子かを、領域README、親子Ticket、EXECUTION_ORDERで照合する
- 5人日を超える親Ticketは、対象、対象外、受け入れ条件を変えずに1〜5人日の子Ticketへ分割する
- 子Ticketだけを担当する場合は、親Ticketの受け入れ確認を担当範囲へ含めない
- 親Ticketを担当する場合は、子Ticketを依存順に並べ、親の受け入れ条件と親Gateを別に確認する

着手前の作業記録には、次の項目を残す。

```text
対象作業単位: 親Ticket / 子Ticket
親Ticket: AWOP-XX-YY
対象: AWOP-XX-YY
実施範囲: 子TicketのIDと依存順
親Gateの確認: する / しない。理由を記載
```

### 2. 依存と開始可能範囲を判定する

依存は、Ticketの依存欄だけでなく、次の3種類に分けて確認する。

- 明示依存：依存、前提、Gate、EXECUTION_ORDERに記載された先行Ticket
- 実装依存：対象機能が実際に呼び出すSchema、状態、認可、API、永続化、Runner、画面
- 受け入れ・Evidence依存：Acceptance、Integration、E2E、動作Evidenceが要求する別Ticketの結果

未完了の依存がある場合は、固定済みContractやMockで代替できる範囲だけを準備または部分実装として扱う。依存を推移的にたどり、先行機能が未実装のまま受け入れ条件を確認しない。Waveが早いことは、受け入れまで完了できる根拠にならない。

### 3. 競合を確認して作業を予約する

作業開始前に、既存の作業ツリー、他Agentの作業マーカー、必要な範囲の差分、Summaryを確認する。同じTicket、親グループ、実装ファイル、共有Schema、Contract、設定を別Agentが所有している場合は着手せず、Coordinatorへ範囲調整を依頼する。

着手直後に、次の項目を作業マーカーへ記録する。

```text
Task group: AWOP-XX-YY
Task: AWOP-XX-YY
Agent: agent-id
Started: UTC時刻
Scope: 変更する実装、Test、文書
Excluded: 変更しない兄弟Ticket、共有ファイル、他Agentの範囲
Status: in-progress
```

既存マーカーを上書きまたは削除しない。競合が判明した場合は、別名のファイルを作って同じContractを二重実装しない。

### 4. 着手時から進捗を記録する

- 着手前にTicketの状態、チェック済みの受け入れ条件、未確認事項、未完了依存、Evidenceの予定を確認する
- 作業中は、実施済み、未実施、依存待ちを分けて記録する
- ファイルを作成したことと、実動作を検証したことを同じ完了として扱わない
- Workerは、担当実装と自分のSummary以外のチケット状態、README、EXECUTION_ORDERを変更しない
- Workerの進捗と未確認事項は、作業マーカーとTask実行Summaryへ記録する。Coordinatorは差分、Test、受け入れ条件を確認してからTicket状態を更新する
- チケット本文を編集できる担当者またはCoordinatorは、実装と検証が完了しEvidenceを確認できた対象項目だけを`[x]`にする。ファイル作成だけではチェックを追加しない
- Worker規約でチケット本文を編集できない場合、Workerはチェックボックスを変更せず、確認結果をSummaryへ記録してCoordinatorへ更新を依頼する

Summaryには、担当範囲の状態をcompleted、partial、blockedのいずれかで記録する。completedは担当範囲の完了を表すだけで、親TicketやTicket全体のDONEを意味しない。

### 5. 受け入れ条件をEvidenceで確認する

引き渡し時は、各受け入れ条件を確認済み、未確認、対象外に分け、Repository相対Pathと検証Commandを記録する。未確認の条件をチェック済みにしない。

Unit Testだけでなく、対象範囲に応じてIntegration Test、否定系、権限境界、古いVersion、重複処理、復旧、外部書き込みの結果を確認する。受け入れ依存が残る場合はpartialまたはblockedとして引き継ぎ、Ticket全体をDONEにしない。

子Ticketの完了は親Ticketの完了を意味しない。親Ticketは、全子Ticketの成果を統合し、親の受け入れ条件と親GateのEvidenceを確認した後に完了とする。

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
