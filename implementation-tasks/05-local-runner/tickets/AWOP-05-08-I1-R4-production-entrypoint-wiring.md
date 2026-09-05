# AWOP-05-08-I1-R4: Production Runner Entry Point配線

- 状態：IN_PROGRESS
- 優先度：P0
- 見積もり：4人日（PRレビュー追補。I1標準工数へ二重計上しない）
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.2、8.6、8.7
- 対応AC：AC-21、20.1共通安全確認
- 親チケット：AWOP-05-08-I1
- 依存：AWOP-05-08-I1-R3、AWOP-05-04、AWOP-05-05、AWOP-05-07
- 発生元：PR #81 再レビュー High 1

## 目的

LaunchAgent等が起動するProduction Runnerの実entrypointから、authenticated Command受信、Runner Owner policy、OS capability、Worktree resolverを構成した唯一のLifecycle adapterへ到達させる。未構成のadapterや不完全なwireをTask実行可能として扱わず、`DISABLED`／`RELEASE_BLOCKER`で安全停止する。

## Write Scope

- `src/local-runner/main.ts`
- `tests/unit/awop-05-08-runner-entrypoint.test.ts`
- `tests/integration/awop-05-08-runner-entrypoint.test.ts`
- `implementation-tasks/summaries/AWOP-05-08-I1-R4/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

R1〜R3の既存Source／Test、Transport／Session本体、Operation Journal、Lease／Checkpoint、Credential Store／Keychain、Schema／Migration、Package、配布物、署名／notarization、Ticket statusは変更しない。既存のProduction entrypointが追加Adapterの構成に必要なPathを超える場合は、推測でScopeを広げずCoordinatorへ返す。

## 対象

- [ ] 実際に直接起動されるRunner entrypointから、authenticated Task ingressを開始するLifecycle adapterを構成する
- [ ] Transport／Session、Owner policy、OS capability、Worktree resolverを同一Runner lifetimeへ束ね、Task／Cancel／Lease callbackの入口を分岐させない
- [x] adapter未構成、wire不成立、必要Capability不足ではTaskを開始せず`DISABLED`／`RELEASE_BLOCKER`を返す
- [ ] Production entrypoint起動からauthenticated Command受信、child開始または安全停止までをTestする

## 受け入れ条件

- [ ] LaunchAgent／直接起動のProduction entrypointが、Test専用helperではなく実Runner compositionへ到達する
- [ ] authenticated CommandがOwner policyとOS capabilityを経由し、未隔離の別spawn経路を持たない
- [ ] concrete wireまたは必須Capabilityが未提供の場合、health／CLI経路からTaskを暗黙開始せず安全停止する
- [ ] Production entrypoint起動のIntegration Testで、同一Compositionへの受信・実行・Cancel経路を確認する

## 検証

- [x] Production entrypoint起動のUnit／Integration Test
- [x] adapter未構成／Transport未接続／Capability未成立のno-spawn否定Test
- [x] 対象Typecheck、ESLint
- [x] `git diff --check`

## 対象外

- 新しいOS隔離方式、Network Extension、privileged helper、外部Service接続
- Operation Journal、Lease watchdog、Checkpoint、既存Policyの再実装
- 実macOS配布、署名、notarization、Release Evidence

## Coordinator Review（2026-09-05）

- attempt-03 の Report、Summary、Write Scope 内の実差分を確認し、fail-closed の起動結果、no-spawn 否定テスト、対象 Typecheck／ESLint／Unit／Integration、`git diff --check` の成功を確認した。
- 直接起動から authenticated ingress へ到達させる concrete host bootstrap（HTTPS／WSS transport、Owner／OS policy、Worktree resolver）は Repository 内および依存 Ticket に存在しない。これはStaging／Production環境や実機の未実施を意味しない。現TicketのWrite ScopeにはTransport／Session本体、OS隔離、外部Service／privileged構成を追加する権限がなく、未定義のRepository-level契約を推測実装できないため、Production wiringの残りACは先行コード契約待ちとする。
- 先行コード契約の未提供を理由に `_block` とした以前の判定は、必須Scopeの未実装を前提条件待ちと誤分類したものである。外部／先行環境Blockerではなく、R4のWrite Scope分解不備として判定を訂正し、Ticketを `IN_PROGRESS` に戻す。partial成果は保持し、親ACを引き継いだScopeを確定したうえで同じTicketを継続する。
