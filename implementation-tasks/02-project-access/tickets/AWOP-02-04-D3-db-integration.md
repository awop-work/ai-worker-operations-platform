# AWOP-02-04-D3: DB Integrationと親Acceptance Evidence Gate

- 状態：CANCELED
- 優先度：P0
- 見積もり：2人日
- 対応要件：`requirements/02-project-access.md` 4.4、4.5
- 対応AC：AC-06、20.1共通安全確認
- 親チケット：AWOP-02-04
- 依存：AWOP-02-04-D0、AWOP-02-04-D1、AWOP-02-04-D2

## 目的

D0〜D2を専用DBと標準Compiled Test入口へ接続し、AWOP-02-04親Acceptanceの正常系・否定系・Rollback・Cleanupを確認する。

## Write Scope

- `tests/integration/awop-02-04-work-area-capability.test.ts`
- `tsconfig.awop-02-04.json`
- `package.json`のAWOP-02-04専用Build／Test登録部分だけ

共有Package登録やCompiled Test設定が他Groupと重なる場合は、変更せずCoordinatorへ返す。`TRACEABILITY.md`、Decision checker、共有remaining設定は変更しない。

## 対象

- [ ] 新規Projectと複数User／Projectを専用DBへ作成し、4標準Work Area、追加／無効化、単独／一体変更Capability、Project境界を確認する
- [ ] combined保存拒否、subset／非subset、無効化後のID参照、別Project参照拒否で部分Recordを残さないことを確認する
- [ ] Migration／reset、Fixture Cleanup、Compiled Test discoveryを確認する
- [ ] 親ACに必要なUnit／DB Evidenceと未実行項目を正しく記録する

## 対象外

- HTTP/API、React画面、Task受領Transaction、Queue／Runner、Human Gate、Map
- Audit Event Writer、TRACEABILITY／Registry、横断E2E、外部DB／外部Service
- B-02未承認のCapability既定値や受領可否をPASS扱いにすること

## 受け入れ条件

- [ ] Project作成、Work Area lifecycle、Capability保存／subset判定の実行経路を専用DBで確認できる
- [ ] 非Admin、越境、combined包含違反、無効化後参照、Rollback／Cleanupの否定結果を確認できる
- [ ] 専用DBが利用できない場合は未実行またはErrorとして扱い、Skipや広域Test成功を親AC PASSへ変換しない
- [ ] 専用Compiled Test入口が一度だけ登録され、他Groupの設定を上書きしない

## 検証

- [ ] `npm run db:validate`
- [ ] Coordinator承認後のAWOP-02-04専用Build／Test、専用DB Migration／reset／Cleanup
- [ ] `npm run lint`
- [ ] `npm run typecheck`
- [ ] `npm run check:decisions`
- [ ] `git diff --check`

## 実装メモ

AWOP-12-03のRegistryと既存canonical Test Caseへの接続は、その所有者が行う。D3は専用DBの実行結果をEvidenceとして渡すだけで、仕様や未承認Decisionを補完しない。
