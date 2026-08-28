# AWOP-04-11-D2: Integration ConfirmationとWAITING

- 状態：TODO
- 優先度：P0
- 見積もり：5人日
- 対応要件：`requirements/04-workflow.md` 7.9
- 対応AC：AC-02、AC-14
- 親チケット：AWOP-04-11
- 依存：AWOP-04-11-D0、AWOP-04-11-D1、領域09のIntegration Confirmation契約

## 目的

Remote統合を自動確認できない場合、選択可能な対象と必要Evidenceを持つIntegration Confirmation要求を作りWAITINGへ移す。

## 対象

- [ ] 自動確認不能を判定する
- [ ] Confirmation対象と必要Evidenceを構造化する
- [ ] Runner Offline時はREVIEWに留める
- [ ] Confirmation後にDONE条件を再確認する

## 受け入れ条件

- [ ] Evidenceなしの申告でDONEにしない
- [ ] 自動確認不能時に具体的な選択肢と必要Evidenceを提示する
- [ ] Offlineだけで強制DONEへ進めない

## 検証

- [ ] Confirmation契約Integration Test
