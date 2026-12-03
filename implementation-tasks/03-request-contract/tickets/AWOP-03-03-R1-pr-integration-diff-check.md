# AWOP-03-03-R1: PR統合Diff Check修正

- 状態：DONE
- 優先度：P0
- 見積もり：1人日
- 対応要件：なし（PR統合品質Gate）
- 対応AC：`git diff --check`
- 関連親チケット：AWOP-03-03
- 依存：AWOP-03-03-D0、AWOP-03-03-D1

## Write Scope

- `src/control-server/persistence/contract-draft/index.ts`
- `tests/integration/awop-03-03-D0-clarifying-state-guard.test.ts`
- `tests/unit/awop-03-03-D0-clarifying-schema-state-guard.test.ts`
- `implementation-tasks/summaries/tickets/03-request-contract/AWOP-03-03-R1/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

上記3ファイルの末尾空行だけを修正する。Source／Testの挙動、公開API、Schema、Migration、Package、他Ticket、親Ticket、`implementation-tasks/EXECUTION_ORDER.md`は変更しない。

## Start Gate（2026-09-11）

- Canonical Group：`AWOP-03-03`
- Integration target：`awop-control-plane:main`（開始Base `b32fc9eff6fea139efd9586fff047f86758ab2e1`）
- Group Branch：`coordination/awop-03-03-04-01-09-02`
- 先行確認：AWOP-03-03-D0／D1と親AWOP-03-03は受入済み
- 発生Gate：同一Groupのstaged Snapshotに対する`git diff --cached --check`が上記3Pathの末尾空行を検出

## 目的

PRへ送るcontrol-plane統合SnapshotのDiff Checkを通過させる。

## 対象

- [x] 指定3ファイルの末尾空行を除去する
- [x] 機能差分を追加しない

## 受け入れ条件

- [x] `git diff --check`が成功する
- [x] 変更が指定3ファイルの末尾空行だけである

## 検証

- [x] `git diff --check`

## Coordinator Acceptance（2026-09-11、Attempt 1）

Worker Report、Summary、実差分を突合し、指定3ファイルから末尾空行を各1行除去しただけで、機能差分がないことを確認した。Coordinatorが修正後の3ファイルをcontrol-plane統合Snapshotへstageし直し、`git diff --cached --check`の成功を確認した。
