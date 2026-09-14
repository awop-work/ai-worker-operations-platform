# AWOP-10-22: Runner Task Execution入力境界整理

- 状態：DONE
- 優先度：P2
- 見積もり：2人日
- 対応要件：なし（既存Runner実行境界の保守性整理）
- 対応AC：該当なし（既存Contractと挙動を維持する構造改善）
- 依存：AWOP-05-08-I1-R5、AWOP-10-18-C3-R4の受入済みSnapshot
- 実行先Repository：`runner`

## 目的

`awop-runner/task-execution.ts`に同居するuntrusted input／Provider Permissionの準備処理と、Task processの開始・停止・完了Lifecycleを、`TaskExecutionBoundary`の公開Facadeと安全境界を維持したまま整理する。

## Write Scope

- `task-execution.ts`
- `task-execution-input.ts`（必要な新規内部Module）

WorkerはRuntime Repositoryの実装ファイルだけを変更し、Ticket、Summary、Test、設定、Packageは変更しない。既存の`task-execution.ts`から解決される公開型・Status・Factory・Facadeは維持する。

## 対象

- [x] Task input、scope identity、command／argument、Provider Permission envelopeの検証・準備を実行Lifecycleから分離する
- [x] `TaskExecutionBoundary`を既存の公開入口として維持し、CallerのImport、lease loss／permission revocation、cancel／stopの順序を保つ
- [x] OS process、process group、Credential／Provider Permission、durable result、cleanupの所有者と失敗経路を変えない

## 対象外

- Command実行、Process group、Credential、Provider Permission、Lease loss、Cancelの仕様変更
- 公開型、Status、Error／Result形式、OS／外部接続境界、Test、README、Ticket、Summary、Package／CIの変更
- 行数だけを理由にした新しいExecution abstraction、巨大Context、validationの省略・重複

## 受け入れ条件

- [x] 既存のTaskExecutionBoundary／Factory／型／Statusと全Runner Callerが破壊的変更なく解決する
- [x] 外部入力検証が実行開始前に行われ、Provider Permission／scope identityのfail-closed境界が維持される
- [x] execute／cancel／lease loss／permission revocation／natural finishの作用順と後処理が変わらない
- [x] 既存Runner boundary Unit／Integration Testが同じ結果になる
- [x] 変更PathがWrite Scope内の実装ファイルだけである

## 検証

- [x] `npm run typecheck`
- [x] `npm run build`または所有Repositoryの同等TypeScript build
- [x] Runner boundary／execution slots／permission revocation／cancelの既存Unit・Integration Test
- [x] invalid input、scope mismatch、lease loss、permission revoke、stop failureの否定経路
- [x] `git diff --check`

## 実装メモ

行数削減ではなく、untrusted inputの検証とOS process Lifecycleの変更理由を分離する。実行Facadeは一つに保ち、入力準備Moduleがprocessやdurable stateを所有しないようにする。
