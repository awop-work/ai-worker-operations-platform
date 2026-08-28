# AWOP-04-01-D2: WAITINGとTask種別DONE lifecycle

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：`requirements/03-request-contract.md` 5.1、`requirements/04-workflow.md` 7.1
- 対応AC：AC-02、AC-07、AC-08、AC-14
- 親チケット：AWOP-04-01
- 依存：AWOP-04-01-D0、AWOP-04-01-D1

## 目的

WAITINGの理由・次の操作者・解除条件と、Explore／Implementationで異なるDONE条件を既存状態契約へ接続する。

## 対象

- [ ] WAITING理由、次の操作者、解除条件を状態へ関連付ける入口を実装する
- [ ] Explore TaskとImplementation Taskで異なるDONE条件を選択できるようにする
- [ ] WAITING情報と状態履歴の整合を検証する

## 対象外

- Human Gateの承認規則
- Cancel状態機械
- Worker実行

## 受け入れ条件

- [ ] WAITINGへ理由と解除操作を関連付けられる
- [ ] Task種別に合わないDONE条件を適用できない
- [ ] WAITINGの補助情報を新しい利用者向け状態として扱わない

## 検証

- [ ] WAITINGとDONE条件のUnit Test
- [ ] Task種別ごとのIntegration Test
