# AWOP-09-04-C1-I7: Control Plane Build Module Resolution

- 状態：DONE
- 優先度：P0
- 見積もり：1人日
- 種別：Parent Integration Follow-up
- 対応要件：`requirements/09-interface-and-artifacts.md` 14.1、15.1
- 対応AC：AC-11、AC-22
- 親チケット：AWOP-09-04
- 関連チケット：AWOP-09-04-C1-I1、AWOP-09-04-C1-I2、AWOP-09-04-C1-I4、AWOP-09-04-C2-I1
- 依存：AWOP-09-04-C1-I4、AWOP-09-04-C2-I1、Control Plane PR #45最終Head `f7ee123`
- 所有Repository：`awop-control-plane`

## 目的

AWOP-09-04のHuman Gate／Project settings Compositionが参照する既存NodeNext `.js` importを標準Control Plane Web Buildで解決し、親PR CIを成立させる。

## Write Scope

- `next.config.ts`（失敗ログで特定されたHuman Gate ResubmissionとProject settings Readの2 importに必要な最小Turbopack aliasだけ）
- `implementation-tasks/summaries/tickets/09-interface-and-artifacts/AWOP-09-04-C1-I7/`（Coordinator回収時に生成するSummaryだけ）

上記以外のApplication source、Persistence／Domain／認可、Package／Lockfile、Schema／Migration、Test、CI Workflow、Ticket statusは変更しない。

## 対象

- [ ] `human-gate-resubmission-repository.ts`の既存`./audit-event-store.js` importをBuildで解決する
- [ ] `project-settings-read-repository.ts`の既存`./repository-ownership/repository-ownership-input.js` importをBuildで解決する
- [ ] 既存Turbopack aliasとwebpack extension aliasを維持する

## 対象外

- Source import、Domain／Repository責務、Edge／Node Runtime境界の変更
- Alias体系の一般化またはBuild tool移行
- Package script、Dependency、Lockfile変更

## 受け入れ条件

- [ ] `npm run build:web`がModule not foundなしで成功する
- [ ] `npm run check`が09-04変更に起因するErrorなしで成功する
- [ ] 既存Human Gate／Project settings Route、認可、DB契約、Test結果を変更しない

## 検証

- [ ] `npm run build:web`
- [ ] `npm run check`
- [ ] `git diff --check`

## 実装メモ

PR #45のCI失敗で特定された2 requestだけを既存Turbopack `resolveAlias`へ追加する。Node.js moduleのEdge Runtime warningは既存警告であり、このTicketでRuntime境界を再設計しない。
