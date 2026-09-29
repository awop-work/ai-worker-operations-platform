# AWOP-11-02-R1: Project読取回帰Testの型検査登録

- 状態：DONE
- 優先度：P0
- 見積もり：0.5人日
- 親チケット：[AWOP-11-02](./AWOP-11-02-demo-reset.md)
- 対応要件：[12](../../../requirements/12-acceptance-scenarios.md) AC-09
- 依存：AWOP-11-02-C0 `DONE`、AWOP-11-02-C1 `DONE`
- 所有Repository：`awop-control-plane`

## 目的

PR前に、C0で追加した手書き回帰TestをControl Planeの試験用型検査へ含める。

## Write Scope

- `tsconfig.control-plane-tests.json`
- `tests/integration/awop-11-02-c0-project-read-503.test.ts`（型エラーが出た場合の必要最小限の修正だけ）

製品Sourceと他のTestは変更しない。

## 対象

- [x] C0の既存回帰Testを`tsconfig.control-plane-tests.json`へ登録する
- [x] 型エラーは発生せず、既存Testの修正は不要だった

## 対象外

- 回帰Testの追加、製品の挙動変更、既成功のDB Integration TestやBuildの再実行

## 受け入れ条件

- [x] C0とC1のTestが試験用型検査に含まれる
- [x] 型検査が成功し、製品Source差分を増やさない

## 検証

- [x] `npm run typecheck:control-plane-tests`
- [x] `git diff --check`

## Coordinator開始確認（2026-09-30）

親とC0／C1は受入済み。PR前の差分確認でC0のRoot階層の新規Testが試験用TypeScript設定の明示的な`include`に存在せず、既存のWildcardもこのPathを含まないと確認した。C0の対象実行Test、Lint、Web型検査、Buildは成功済みであり、本Ticketでは繰り返さない。C1は登録済み。Workerは既存差分を保護し、この小さな登録と型検査結果だけを返す。

## Coordinator受入確認（2026-09-30）

Worker attempt 1のReport、`tsconfig.control-plane-tests.json`の実差分、`git diff --check`を確認した。C0・C1の両Testが型検査へ登録され、`npm run typecheck:control-plane-tests`が成功した。製品SourceおよびTest本文は変更していない。
