# AWOP-02-04-D1: Work Area lifecycleとProject標準Seed

- 状態：CANCELED
- 優先度：P0
- 見積もり：2人日
- 対応要件：`requirements/02-project-access.md` 4.4
- 対応AC：AC-06、20.1共通安全確認
- 親チケット：AWOP-02-04
- 依存：AWOP-02-04-D0、AWOP-02-03

## 目的

Project作成時の4標準Work Area、Project Adminによる追加／無効化、無効化後の識別と過去参照を、D0の契約へ接続する。

## Write Scope

- `src/control-server/persistence/work-area-repository.ts`
- `src/control-server/persistence/project-repository.ts` の標準Work Area Seed接続部分だけ
- `tests/unit/work-area-repository.test.ts`

`project-repository.ts`の予約はAWOP-02-03-D2の受入・統合後にCoordinatorが明示する。Role／Permission、Membership、Repositoryの既存意味は変更しない。

## 対象

- [ ] 新規Projectの作成TransactionでFrontend、Backend、Database、InfrastructureをSeedする
- [ ] 認可済みProject AdminだけがProject内のWork Areaを追加・無効化できるRepository境界を作る
- [ ] 無効化をHard Deleteにせず、既存IDを過去参照へ解決できるようにする
- [ ] 空、未知、重複、別ProjectのWork Area入力を安全に拒否する

## 対象外

- Capability保存／評価、Role／Permissionの実装、Membership Mutation、API、UI
- B-02に基づくCapability既定値、無効化Capabilityの自動削除・自動失効
- Task／Task Group、Queue、Audit Table／Sequence／検索、Runner、Map、Human Gate、横断E2E

## 受け入れ条件

- [ ] 新規Projectに4標準Work Areaが一度だけ作成され、未承認のCapability既定値を作成しない
- [ ] Server側のAuthorization結果を使い、ClientのProject IDやRole文字列だけを認可根拠にしない
- [ ] 無効化後もWork Areaの識別子と過去参照が維持され、新規利用との区別を保てる
- [ ] 不正入力や権限不足で既存Projectや既存Work Areaへ部分変更を残さない

## 検証

- [ ] Work Area RepositoryのUnit Test
- [ ] Admin／非Admin／別Project／重複／無効化後参照の否定Test
- [ ] Project作成TransactionのDB成功／Rollbackと4標準行の確認はD3で実施する

## 実装メモ

Work Areaの追加はProject内の行として扱う。新しい領域ごとのSchema変更、未承認のCapability初期値、Audit Eventの具体的な保存規則は追加しない。
