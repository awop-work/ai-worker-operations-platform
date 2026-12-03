# AWOP-07-01-C1: Conflict Snapshot読取

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[07 競合、範囲変更、Human Gate](../../../requirements/07-conflict-and-gates.md) 節10.2、10.3、10.7
- 対応AC：AC-15
- 親チケット：AWOP-07-01
- 依存：AWOP-07-01-C0

## Write Scope

- `src/control-server/conflict/conflict-snapshot.ts`
- `tests/integration/awop-07-01-conflict-snapshot-read.test.ts`
- `implementation-tasks/summaries/tickets/07-conflict-and-gates/AWOP-07-01-C1/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

AWOP-07-01-C0のSchema実装、Prisma Schema／Migration、競合判定規則、Conflict Decisionの永続化・適用、API、既存Domainの業務処理、Ticket statusは変更しない。C1は一つのDB transaction内でProject境界を固定した読み取りSnapshotを組み立てる契約だけを所有する。

## 目的

Task、Map、Queue、Claim、Reservationの現在Revisionを一つのVersion固定Snapshotとして読み取る。

## 対象

- [x] C0のSchemaへ各DomainのVersion付きRecordを読み込む
- [x] 基準Commit、Task Contract Version、Map Versionを固定する
- [x] Queue、Claim、Reservation revisionを同じSnapshotへ関連付ける
- [x] 判定後に現在Revisionとの差分を比較できる参照を保持する

## 対象外

- READ／WRITEの競合判定
- 判定結果のTask適用

## 受け入れ条件

- [x] 一つのSnapshotから使用した全入力Versionを追跡できる
- [x] 必須Versionが取得できない場合は判定入力を作らない
- [x] 判定後の更新をSnapshotと比較できる

## 検証

- [x] DB Integration Test
- [x] 欠損Versionと更新競合の否定Test

## Coordinator開始ゲート（2026-09-02）

- AWOP-07-01-C0は`DONE`で、入力Schemaとcanonical hashを利用できる。
- 既存のTask、Task Dependency、Queue、Claim、Change Reservation、Repository、Contract Version、Map Version、Task Impact、EvidenceのProject複合キーとversion列を読み取り、単一transactionのSnapshotへ固定する。C1では判定規則や適用処理を追加しない。
- Validationは明示的に許可されたローカル専用のIntegration DBだけを使い、staging／外部Resource／Credential／実データを要求しない。Snapshot読取が失敗または必須Versionが欠損した場合は、部分的なConflictInputを返さず安全に失敗させる。
