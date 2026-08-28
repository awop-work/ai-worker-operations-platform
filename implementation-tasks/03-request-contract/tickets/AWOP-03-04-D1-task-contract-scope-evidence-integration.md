# AWOP-03-04-D1: Task Contract Project Scope・Evidence・DB結合

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：`requirements/03-request-contract.md` 6.4、`requirements/13-decisions.md` A-05、A-16
- 対応AC：AC-01、AC-21の許可範囲条件
- 親チケット：AWOP-03-04
- 依存：AWOP-03-04-D0、AWOP-02-02、AWOP-02-04

## 目的

D0のTask Contract SchemaをProject Scopeと永続化へ接続し、Repository、Work Area、Evidence参照が同一Projectの承認対象だけを指すことを保証する。

## 対象

- [ ] ContractをDBへ保存・取得する
- [ ] 対象RepositoryとWork Areaが対象Projectへ属することを検査する
- [ ] 参照EvidenceをProject Scope内で関連付ける
- [ ] 許可領域・禁止領域とProject／Work Area参照を合わせて検証する
- [ ] Project越境、Evidence越境、無効Work Areaを具体的な項目Errorとして返す
- [ ] D0 SchemaとDBのIntegration Testを追加する

## 対象外

- Task ImpactとMap Node
- Human Gate実処理、Artifact本文
- 画面、Runner、Cancel、横断E2E

## 受け入れ条件

- [ ] 対象RepositoryとWork Areaが対象Projectへ属する
- [ ] Project外EvidenceをContractへ関連付けられない
- [ ] 許可領域と禁止領域の矛盾を永続化前に拒否する
- [ ] Contractと無関係な変更を許可範囲として解釈しない

## 検証

- [ ] DB Integration Test
- [ ] Project越境、Evidence越境、無効Work Area、範囲矛盾の否定Test
- [ ] D0必須Schemaとの結合Test

## 実装メモ

D0のSchemaを唯一のContract構造として再利用し、DB専用の別Schemaを作らない。Evidence本文やMapはそれぞれの領域へ残す。
