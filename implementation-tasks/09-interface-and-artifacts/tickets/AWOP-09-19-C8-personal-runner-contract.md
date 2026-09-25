# AWOP-09-19-C8: 本人Runnerの表示契約

- 状態：DONE
- 優先度：P1
- 見積もり：3人日
- 対応要件：[05](../../../requirements/05-local-runner.md)、[09](../../../requirements/09-interface-and-artifacts.md) 14.2
- 親：AWOP-09-19
- 依存：AWOP-09-19-C2、AWOP-09-19-C5
- 所有Repository：`awop-control-plane`

## 目的

本人メニューから参照するRunner状態と導入情報を、Projectごとの共有Runner一覧と分離する。

## Write Scope

- `src/app/api/projects/[projectId]/settings/` の読取に直接必要なFile
- `src/control-server/persistence/project-settings-read-repository.ts`
- 上記読取契約のTest
- `tests/unit/awop-09-19-c8-personal-runner-contract.test.ts`

## 対象

- [x] 認証済み本人の所有Runnerだけを返す読取契約を用意し、Project接続状態を併記する
- [x] Project設定の全Runner表示を本人向け表示契約から分離し、他人のRunner情報を本人メニューへ渡さない
- [x] 配布情報は確定済みZIPと対応OSに沿って返し、配布物の安全性検証はServer側で維持する

## 対象外

- RunnerのProject単位インストール、配布形式変更、Web表示（C9）

## 受け入れ条件

- [x] 複数Owner／複数Projectでも本人Runnerの接続状態だけを取得できる
- [x] 未認証・Project外・取得失敗で他人の情報を出さない
- [x] 既存の配布安全条件とProject境界を維持する

## 検証

- [x] Route／Repositoryの認可・境界・空状態Test、Typecheck、Lint、`git diff --check`
