# AWOP-09-19-C19: Repository Map／Impact Map読取Browser API

- 状態：DONE
- 優先度：P1
- 見積もり：3人日
- 対応要件：[08](../../../requirements/08-maps.md) 13.1〜13.5、[09](../../../requirements/09-interface-and-artifacts.md) 14.1
- 親：AWOP-09-19
- 依存：AWOP-09-19-C11-D2、AWOP-09-19-C12、AWOP-09-19-C18
- 所有Repository：`awop-control-plane`

## Dispatch準備

C12、C11-D2、C18はDONE。Map／Impact MapのDomain ContractとPersistence readerはあるが、Browser向けProject Map／Code Graph／Impact Map read routeがない。RouteのProduction Compositionに共有`server-bootstrap`／`server-runtime-owner`／Production Runtime／`instrumentation.ts`が必要なため、C18の確定済みCompositionを基点に進める。Task dashboard summaryの既存読み取り経路を壊さず、別のread-only Route／Projectionを用意する。

## 目的

Project参加者向けに、Repository Map／Code GraphとImpact Mapの確定済みVersion・Node・関係を認可付きで読むBrowser APIを提供する。

## Write Scope

- `src/app/api/projects/[projectId]/maps/`
- `src/control-server/persistence/project-map-read-model-reader.ts`
- `src/control-server/persistence/project-map-read-model-mapping.ts`
- `src/auth/server-bootstrap.ts`
- `src/auth/server-runtime-owner.ts`
- `src/auth/server-production-runtime.ts`
- `src/instrumentation.ts`
- `tests/project-maps/`
- `tests/integration/project-maps/`

## 対象

- [x] Project scopeを検証するGET read routeと、Code／Impact Mapのversioned projectionを追加する
- [x] Code Node／Relation、Impact Node／Relation、未確認項目、根拠参照を必要最小限でserializeする
- [x] 空Map、Draft未作成、No Access、Reader unavailableを異なる安全な状態として返す

## 対象外

- [ ] BrowserからのMap Mutation／解析／確定（C18／C20の範囲）
- [ ] Source Code本文、Raw Log、絶対Path、Credentialの返却
- [ ] Graphの推測生成、Node／Relationの自動補完、古いVersionへの書込み

## 受け入れ条件

- [x] Project参加者だけが対象Projectの現在の確定Mapを読み取れる。Viewerも読み取り可能とする
- [x] Project越境、未所属、Invalid／Stale Projectionを安全に拒否し、別ProjectのNode存在を推測できない
- [x] APIは保存済みNode／Relation／Version／Evidenceをそのまま投影し、新規解析結果を捏造しない
- [x] 専用DB Integration TestでVersion／Project scope／Empty／Unavailableを確認する
- [x] Typecheck、Lint、`git diff --check`が通る

## 検証

- [x] Map Contract／Serializer／Route Test
- [x] 専用DB Integration TestでRepository Map／Impact MapのProject分離を確認する
- [x] Typecheck、Lint、`git diff --check`

## 実装メモ

`project-dashboard-read-model-reader.ts`と`project-dashboard-read-model-map-mapping.ts`の保存Projection契約を調べ、責務を重複させずにMap Read Modelへ接続する。
