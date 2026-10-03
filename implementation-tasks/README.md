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
| 05 Local Runner | [05-local-runner](./05-local-runner/) | 156人日 |
| 06 Task受領とTask Group | [06-task-assignment](./06-task-assignment/) | 45人日 |
| 07 競合、範囲変更、Human Gate | [07-conflict-and-gates](./07-conflict-and-gates/) | 125人日 |
| 08 MapとRepository解析 | [08-maps](./08-maps/) | 80人日 |
| 09 Dashboard、内部API、Artifact | [09-interface-and-artifacts](./09-interface-and-artifacts/) | 115人日 |
| 10 デプロイと非機能要件 | [10-deployment-and-quality](./10-deployment-and-quality/) | 75人日 |
| 11 公開ベータ計画 | [11-release-plan](./11-release-plan/) | 25人日 |
| 12 受け入れシナリオ | [12-acceptance-scenarios](./12-acceptance-scenarios/) | 25人日 |
| 13 決定事項と設計開始条件 | [13-decisions](./13-decisions/) | 30人日 |
| **合計** |  | **976人日** |

## 実行順

[残作業の整理（2026-10-03）](./REMAINING_TICKETS.md)に、利用者指定の残作業10件を記載した。09-21-C17〜C19、09-22-C3-R1、10-33、05-10-R6、09-21、09-22、09-22-C5の9件は利用者の完了確認によりDONEへ同期し、残作業から除外した。今回の調査で追加したTicketと修正候補は対象外。別途保留のBACKLOG 2件は主要10件と分けて管理し、正式Ticket本文を状態の正本とする。

[チケット開始順](./EXECUTION_ORDER.md)に、既存チケットと継続的Repository衛生のFollow-upを含む並行開始Wave、決定Gate、契約Gateをまとめている。Waveは一斉開始日ではなく、各チケットの依存が揃う相対順として扱う。

## Task実行Summary

[Task実行Summary](./summaries/)に、Agentごとの実行結果、検証、共有事項、Blocker、次のActionを保存する。並行編集の競合を避けるため、一つの中央Summaryは作らず、Task IDとAgent実行ごとに別ファイルを使う。

## チケットの単位

各Markdownファイルを一つのチケットとして扱う。親チケットは、独立した成果物と受け入れ条件を持つ範囲を定義し、子チケットは親の対象と受け入れ条件を分割した実行単位とする。子チケットは親の範囲を拡張せず、親チケットは全子チケットの完了と親の受け入れ条件確認後に完了とする。

見積もりが5人日を超える親チケットは、担当者が着手前に1〜5人日の子チケットへ分割する。分割時に新しい機能を加えず、親チケットの対象、対象外、受け入れ条件を引き継ぐ。

正式チケットは実装進捗の唯一の正本である。開発用RuntimeはWorker割当とattempt結果だけを保持し、別の業務状態を持たない。

状態は次の6つだけを使う。

| 状態 | 意味 |
| --- | --- |
| `BACKLOG` | 実施対象だが、まだ着手可能と判定していない |
| `READY` | 依存、Gate、Scopeを確認済みで、今すぐ新規Dispatchできる |
| `IN_PROGRESS` | 実装、検証、レビュー、修正のいずれかが進行中 |
| `BLOCKED` | 開発者を追加しても解消できない明示的な外部条件・先行条件待ち |
| `DONE` | 受け入れ条件と必要EvidenceをCoordinatorが確認済み |
| `CANCELED` | 実施しないことが確定した |

既存の`TODO`は移行期間中`BACKLOG`として読み取り、次に状態を変更するとき`BACKLOG`へ正規化する。

`BLOCKED`は、Decision待ち、外部承認待ち、必要環境・Credential・権限の未提供、解消不能な先行仕様矛盾などに限定する。作業途中、Test失敗、レビュー指摘、Codex終了、structured output失敗は`BLOCKED`にせず、Ticketを`IN_PROGRESS`のまま維持する。

Worker実行結果はTicket状態ではない。attempt outcomeとして`completed`、`partial`、`blocked`、`exec_error`を記録し、Coordinatorが実差分と前提を確認してTicket状態を決める。

## 着手条件

チケットを`READY`にする前に、次を確認する。

- 対応要件と受け入れ条件が特定されている
- 依存チケットが完了しているか、Mockまたは固定済み契約で代替できる
- 未決定事項がある場合、仮定、決定者、決定期限が記録されている
- `Write Scope`と変更しない範囲が明確である
- 外部接続やデータ送信が必要な場合、対象と送信内容の承認を得ている

初回Dispatchできるのは`READY`だけとし、Dispatch時にCoordinatorが`IN_PROGRESS`へ変更する。retryは`IN_PROGRESS`のまま同じ正式Ticketを再Dispatchする。

## チケットの進め方

チケットはWaveの配置だけで着手や完了を判定しない。次の順で作業単位、依存、競合、進捗、受け入れを確認する。

### 1. 作業単位を確定する

- 対象Ticketが親か子かを、領域README、親子Ticket、EXECUTION_ORDERで照合する
- 5人日を超える親Ticketは、対象、対象外、受け入れ条件を変えずに1〜5人日の子Ticketへ分割する
- 子Ticketが実行単位である場合、別の内部実装Task JSONを作らない
- 親Ticketを担当する場合は、子Ticketを依存順に並べ、親の受け入れ条件と親Gateを別に確認する

### 2. 依存と開始可能範囲を判定する

依存は、Ticketの依存欄だけでなく、次の3種類に分けて確認する。

- 明示依存：依存、前提、Gate、EXECUTION_ORDERに記載された先行Ticket
- 実装依存：対象機能が実際に呼び出すSchema、状態、認可、API、永続化、Runner、画面
- 受け入れ・Evidence依存：Acceptance、Integration、E2E、動作Evidenceが要求する別Ticketの結果

未完了の依存がある場合は、固定済みContractやMockで代替できる範囲だけを準備または部分実装として扱う。依存を推移的にたどり、先行機能が未実装のまま受け入れ条件を確認しない。開始可能と確認できた時点でCoordinatorがTicketを`READY`へ変更する。

### 3. 競合を確認する

作業開始前に、既存の作業ツリー、現在`IN_PROGRESS`または`BLOCKED`のTicket、必要な範囲の差分、Summaryを確認する。同じ実装ファイル、共有Schema、Contract、設定を別Ticketが所有している場合は同時Dispatchしない。

開発用Runtimeは`ticket_id`、Worker、attempt番号、attempt phase、outcome、feedbackだけを一時保持する。正式Ticketと同じGoal、Acceptance Criteria、依存、Write ScopeをRuntimeへ複製しない。

### 4. 進捗とattempt結果を分離する

- WorkerはTicket本文の状態を変更しない
- Workerは現在のRepository状態と正式Ticketを直接読んで作業する
- `partial`は有効な成果があるが同じTicketを継続できるattempt結果であり、Ticketは`IN_PROGRESS`のままにする
- `exec_error`はCodex process、structured output、Host/report handoffの失敗であり、Ticketは`IN_PROGRESS`のままにする
- Workerが`blocked`を返しても自動でTicketを`BLOCKED`にしない。Coordinatorが外部/先行条件待ちであることを確認した場合だけ`BLOCKED`へ変更する
- ReviewやChanges RequestedはTicket状態を増やさず、Ticketは`IN_PROGRESS`のままattempt feedbackとして扱う
- 実装と検証が完了しEvidenceを確認できた対象項目だけを`[x]`にする

### 5. 受け入れ条件をEvidenceで確認する

引き渡し時は、各受け入れ条件を確認済み、未確認、対象外に分け、Repository相対Pathと検証Commandを記録する。未確認の条件をチェック済みにしない。

Unit Testだけでなく、対象範囲に応じてIntegration Test、否定系、権限境界、古いVersion、重複処理、復旧、外部書き込みの結果を確認する。受け入れ依存が残る場合はTicketを`IN_PROGRESS`または真の外部待ちなら`BLOCKED`として維持し、`DONE`にしない。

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

Workerの`completed`は`DONE`を意味しない。Coordinatorが実差分、受け入れ条件、Validationを確認して初めて`DONE`へ変更する。

## 実装上の制約

- 既存の共通契約を優先し、領域ごとに独自のID、状態機械、認可方式を作らない
- 共有されない処理は共通化せず、短い直接実装を優先する
- 抽象化は二つ以上の実装が現在必要な場合、または仕様がAdapter境界を要求する場合に限る
- Errorには理由コードと解除手順を持たせ、内部情報やSecretを含めない
- チケット外の改善を見つけた場合は実装へ混ぜず、別チケット候補として記録する

## テンプレート

新しいチケットは[_TICKET_TEMPLATE.md](./_TICKET_TEMPLATE.md)を使用する。
