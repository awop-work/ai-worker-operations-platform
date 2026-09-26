# AWOP-05-11-PR3: Runner の最新 main への統合

- 状態：BACKLOG
- 優先度：P0
- 見積もり：4人日
- 親チケット：AWOP-05-11
- Execution Repository：`awop-runner`
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.4、8.6、8.7
- 対応AC：AWOP-05-11-C2／C5／C6-R2／R3／R5／R10／R12／R13の受入条件
- 依存：上記子Ticket（DONE）、最新 main の取得、既存 Worker 差分の安全な引継ぎ
- Environment Profile：`none`

## 目的

受入済み AWOP-05-11 の Runner 差分を最新 main の `src/` 構成へ移し、試験専用 Transport の PR を提出可能にする。R11 の Resource 実適用を本 PR に混ぜない。

## Write Scope

- `package.json`
- `package-lock.json`
- `packaging/release.ts`
- `native/keychain-bridge.ts`
- `native/vm-task-host.swift`
- `src/runtime/`
- `src/cancel/remote-cancel-http.ts`
- `src/execution/`
- `src/repository/task-worktree-lifecycle.ts`
- `src/security/vm-task-os-boundary.ts`
- `src/transport/task-transport-http.ts`
- `tests/integration/awop-05-10-c0-distribution-signing.test.ts`
- `tests/integration/awop-05-11-c2-task-transport.test.ts`
- `tests/integration/awop-05-11-c6-macos-task-boundary.test.ts`
- `tests/integration/awop-05-11-c6-r10-vm-task-boundary.test.ts`
- `tests/integration/awop-05-11-c6-vm-task-boundary.test.ts`
- `tests/unit/awop-05-10-c0-distribution-signing.test.ts`
- `tests/unit/awop-05-11-c2-production-host.test.ts`
- `tests/unit/awop-05-11-c2-runtime-configuration.test.ts`
- `tests/unit/awop-05-11-c2-task-transport.test.ts`
- `tests/unit/awop-05-11-c6-r10-vm-task-host.test.ts`
- `tests/unit/awop-05-11-c6-r10-vm-task-os-boundary.test.ts`
- `tests/unit/awop-07-12-r6-remote-cancel-http.test.ts`
- `tests/fixtures/awop-05-11-c6-macos-task-boundary/`
- `tests/fixtures/awop-05-11-c6-vm-task-boundary/`

Fixture の R11 作業は取り込まず、必要な C6-R10 以前の固定入力だけを残す。別 Task の `AWOP-01-06-PROP` と `AWOP-12-05` 差分も再移植しない。

## 対象

- [ ] 最新 main で再配置された Runner entrypoint／Task ingress／Session／VM Host へ受入済み AWOP-05-11 差分をまとめて移す
- [ ] 配布／Keychain／未構成 fail-closed と停止・再接続の既存契約を維持する
- [ ] 対象局所検証で移植漏れを一括確認する

## 受け入れ条件

- [ ] Typecheck、Native Build、配布 Build、対象 Unit／Integration が最新 main で成功する
- [ ] 通常 Runner は `DISABLED`、試験専用固定 Fixture と明示引数のときだけ VM 境界を使う
- [ ] 関係のない差分、Credential、生成物を PR に含めず `git diff --check` が成功する

## Coordinator Gate

2026-09-26 の最新 main は旧 root `main.ts` と Task／Cancel／Repository の root module を `src/` 以下へ移した。既存差分は単純な Patch 適用不可と確認した。移植に使う Worker 成果と別作業の未 Commit 差分は元 Worktree に保持する。固定 Worker が最新 main の専用 Worktree を使える配置になった後だけ READY にする。PR の Push／作成は Coordinator が担当する。
