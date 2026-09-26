# AWOP-05-11-PR1: Protocol の最新 main への統合

- 状態：DONE
- 優先度：P0
- 見積もり：1人日
- 親チケット：AWOP-05-11
- Execution Repository：`awop-protocol`
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.4、8.6
- 対応AC：AWOP-05-11-C0 の受入条件、公開 runner-api entrypoint
- 依存：AWOP-05-11-C0（DONE）、最新 `origin/main` の取得と統合
- Environment Profile：`none`

## 目的

受入済み Task Transport 契約を最新 main の Protocol module 配置へ統合し、AWOP-05-11 の PR を型検査可能にする。

## Write Scope

- `runner-api/task-transport.ts`
- `runner-api/index.ts`
- `runner-api/runner-transport-contract.ts`（重複する公開定数の整理に必要な範囲のみ）
- `tests/task-transport.test.ts`、`tests/boundary-entrypoints.test.ts`（公開契約に必要な範囲のみ）

他の Protocol 契約や消費側 Repository は変更しない。

## 対象

- [x] 最新 main の `common/`、`runner-api/` 配置へ Task Transport の参照を合わせる
- [x] 公開 entrypoint の重複 export を解消し、既存 C0 契約を保つ

## 受け入れ条件

- [x] `npm run typecheck` と対象の Protocol test が成功する
- [x] AWOP-05-11-C0 の wire contract と検証境界を変更しない
- [x] Scope 外差分、秘密値、生成物を含めず `git diff --check` が成功する

## 検証

- [x] Typecheck と Task Transport／boundary entrypoint の局所 test
- [x] `git diff --check`

## Coordinator Gate

2026-09-26 に `origin/main` の module 配置変更を受入済み C0 Commit に競合なしで統合したが、Typecheck は旧 import path と二重 export で失敗した。実装修正だけを本 Ticket として Worker に割り当てる。一般 Runner 有効化や R11 Resource Gate は対象外。

## Coordinator受入Gate（2026-09-26）

Worker attempt-01 の差分は `runner-api/task-transport.ts` の import 更新と重複再export削除のみ。公開定数は `runner-transport-contract.ts` の既存entrypointから引き続き公開され、wire contract とvalidatorに変更はない。Typecheck、対象12 Test、`git diff --check` の成功をReportと差分で確認した。
