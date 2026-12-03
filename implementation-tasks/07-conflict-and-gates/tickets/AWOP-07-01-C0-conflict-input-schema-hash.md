# AWOP-07-01-C0: Conflict入力Schemaとcanonical hash

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節10.2、10.3、10.7
- 対応AC：AC-15
- 親チケット：AWOP-07-01
- 依存：AWOP-08-01、IP-01の共通ID、IP-03のTask Contract Version

## 目的

Conflict Decisionが参照する全入力Versionを表現するSchemaと、順序に依存しないcanonical hashを定義する。

## Write Scope

- `src/control-server/conflict/conflict-input.ts`
- `tests/unit/awop-07-01-conflict-input.test.ts`
- `implementation-tasks/summaries/tickets/07-conflict-and-gates/AWOP-07-01-C0/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

DBからのSnapshot読取、Conflict判定規則、Decision永続化、API、既存Map Domain、Task／Queue／Reservationの業務処理、Package設定、Ticket statusは変更しない。C0はConflict入力の型、検証、canonical hashだけを所有する。

## 対象

- [ ] Project、Repository、基準Commit、Task Contract Versionを定義する
- [ ] Task Impact、Map Version、解析範囲、Evidence参照を定義する
- [ ] 関連Task、Queue、Claim、Reservation revisionを定義する
- [ ] READ／WRITE、Node、操作、変更前後前提を定義する
- [ ] canonical入力hashとConflict Decision IDを生成する

## 対象外

- DBからのSnapshot読取
- 競合判定規則

## 受け入れ条件

- [ ] 必須Version欠落をSchema検証で拒否する
- [ ] 同じ論理入力は順序違いでも同じhashになる
- [ ] Conflict Decisionから入力Identityを追跡できる

## 検証

- [ ] canonical化、hash、Schema ValidationのUnit Test

## Coordinator開始ゲート（2026-09-02）

- AWOP-08-01は`DONE`でMap Version／Repositoryの参照契約を利用できる。
- IP-01の共通ID／Versioned Envelopeは`AWOP-01-02`、IP-03のTask Contract Versionは`AWOP-03-04`で受入済みである。
- C0は入力Schemaとcanonical hashに限定し、DB Snapshot読取とConflict判定は後続C1／C2へ残す。実装は既存共有契約を再利用し、専用の秘密情報やProject外参照を追加しない。
