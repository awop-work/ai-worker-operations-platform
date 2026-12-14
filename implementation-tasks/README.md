# 実装タスク

## 第2フェーズ

**[チケット一覧](./PHASE_2.md) ｜ [着手順と依存関係](./EXECUTION_ORDER.md) ｜ [要件・受け入れ条件とチケットの対応](./TRACEABILITY.md)**

第2フェーズの進捗は [`AWOP-17` の正式チケット](./17-phase-2/tickets/) で管理する。先行チケットのない [R2-W00 の12件](./EXECUTION_ORDER.md#r2-w00) から候補を選び、[判断が残る項目](./PHASE_2.md#判断が残る項目)と[着手条件](#着手条件)を確認する。

| 目的 | 確認先 |
| --- | --- |
| 機能から作業を探す | [第2リリースの要件](../requirements/17-second-release.md)・[要件書の節別の担当チケット](./TRACEABILITY.md#第2リリース要件書から探す) |
| 既存機能との整合を確認する | [機能別要件](../requirements/README.md#機能から探す)・[基本設計](../basic-design/README.md)・[操作別の詳細設計](../detailed-design/README.md#操作から設計を引く)・[既存機能の決定事項](./EXECUTION_ORDER.md#既存機能の決定事項) |
| 受け入れ条件と実行結果を照合する | [AC別の担当チケット](./TRACEABILITY.md#acから探す)・[検証記録](./17-phase-2/README.md#検証記録)・[統合と公開の判定](./EXECUTION_ORDER.md#統合と公開の判定) |
| チケットを追加する | [テンプレート](./_TICKET_TEMPLATE.md)・[記載方法と保存先](./17-phase-2/README.md)・[チケットの単位](#チケットの単位) |

## 第1フェーズの記録

第1フェーズは未完了0件で終了した。[終了状況と引き継ぎ先](./phase-1/PHASE_1.md)・[当時の着手順](./phase-1/EXECUTION_ORDER.md)・[2026-10-07時点の残作業](./phase-1/REMAINING_TICKETS.md)は `phase-1/` に保存した。引き継いだ作業は[第2フェーズの着手順](./EXECUTION_ORDER.md#第1フェーズから引き継いだ作業)で追う。同じAC番号でも[要件の版](./13-decisions/TRACEABILITY.md)ごとに合否を判定する。

文書検査と実行記録の保存処理が章番号で参照するため、[01〜13の各章](./phase-1/PHASE_1.md#ディレクトリ)と [17-phase-2](./17-phase-2/) は `implementation-tasks/` 直下に置く。

## Task実行Summary

[Task実行Summary](./summaries/README.md)に、Agentごとの実行結果、検証、共有事項、Blocker、次のActionを保存する。Task IDとAgent実行ごとに別ファイルを使う。保存先、自動保存、手動記録のルールは同READMEに定める。

## チケットの単位

外部のIssue管理サービスには同期していない。外部サービスへ登録する場合は、対象サービス、Repository、送信内容、作成するIssueを確認してから実施する。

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
