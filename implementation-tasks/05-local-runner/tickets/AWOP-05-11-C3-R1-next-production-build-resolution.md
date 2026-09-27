# AWOP-05-11-C3-R1: Artifact配線後のNext.js Production Build解決

- 状態：DONE
- 優先度：P0
- 見積もり：1人日
- 親チケット：AWOP-05-11
- Execution Repository：`awop-control-plane`
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.4、8.6、[09 Interface and Artifacts](../../../requirements/09-interface-and-artifacts.md) 節15.1
- 対応AC：AC-07、AC-08、AC-18、AC-21
- 依存：AWOP-05-11-C3。C4の固定Protocol Packageが実行Worktreeに導入済み
- Environment Profile：`none`

## 目的

C3のArtifact本番起動配線を含む現在のControl Planeで、Next.js production buildがArtifact／Command OutboxのTypeScript moduleを解決して成功するようにする。

## Write Scope

- `next.config.ts`（既存Turbopack解決設定の必要最小限の修正だけ）

本番Source、Route、Schema、package／lockfile、Test Fixtureは変更しない。設定だけで解消できない場合は、実際に不足するPathと失敗Evidenceを`partial` Reportで返す。

## 対象

- [x] C3で実Routeから到達するArtifact Volume／RepositoryとC1のCommand Outbox importを、現在のNodeNext `.js` specifierのままproduction bundlerが解決できるようにする
- [x] 既存の認可、Artifact永続化、Task配送の実行経路を変更しない

## 対象外

- Artifact／Outboxの業務ロジック変更、Next.js Version更新、Bundler切替、汎用alias Refactor
- C4のProtocol固定依存更新、署名・本番Deploy

## 受け入れ条件

- [x] C3／C1／C4の現在の固定Snapshotで`npm run build:web:compiled`が成功する
- [x] 対象Typecheckと既存C1／C3のUnitが成功し、Sourceの挙動を変えない
- [x] 変更は`next.config.ts`の必要な解決設定だけに限定される

## 検証

- [x] `APP_BASE_URL=http://127.0.0.1:3000 npm run build:web:compiled`
- [x] 対象Typecheck、C1／C3 Unit、`git diff --check`

## Coordinator Gate（2026-09-24）

C4 attempt-03で固定ProtocolのTypecheck、Repository build、通常Test 1,198 pass／0 failが成功した一方、Next.js production buildはTurbopackでArtifact／Outboxの`.js` specifierを解決できず31 errorで停止した。`next.config.ts`には既存の同種aliasがあり、本TicketのWrite ScopeはC4のpackage／lockfileと重ならない。C4のBuild受入は本修正と再検証後に行う。

Worker attempt-01の差分は`next.config.ts`の必要なTurbopack aliasだけ。Next.js production buildはRunner API Routeを含め成功し、Web Typecheck、C1／C3 Unit 15/15、差分検査も成功した。`cleanup-state.js`の新aliasはArtifact lifecycle内の使用箇所だけを指すと確認した。C4の固定依存Build Gateへ同Snapshotを引き継ぐ。
