# AWOP-13-09-R1: 標準CheckからDecision Checkを削除

- 状態：READY
- 優先度：P1
- 見積もり：0.25人日
- 種別：AWOP-13-09追補
- 親チケット：AWOP-13-09
- 対応要件：なし（CI運用調整）
- 対応AC：なし（PR前標準Gate）
- 依存：AWOP-02-03-D3

## 目的

`npm run check`からDecision Checkの呼び出しを外し、製品実装と無関係なDecision管理やTicket記述で標準PR Gateを停止させない。

## Write Scope

- `package.json`
- `implementation-tasks/summaries/AWOP-13-09-R1/`

WorkerはTicket状態、Decision Checker本体、手動実行用`check:decisions`、Product Source、Test、他のScriptを変更しない。

## 対象

- [ ] `package.json`の`check` Scriptから`npm run check:decisions`だけを削除する
- [ ] File Size、Lint、Typecheck、Test、Web Buildの標準Gateを維持する

## 対象外

- Decision Checker本体と手動`check:decisions`コマンドの削除
- Test追加、固定期待値更新、Ticket工数やDecision記録の修正
- Product Source、Schema、Migration、Workflowの変更

## 受け入れ条件

- [ ] `npm run check`が`check:decisions`を呼び出さない
- [ ] `npm run check`がFile Size、Lint、Typecheck、Test、Web Buildを実行して成功する
- [ ] 変更が`package.json`の標準Check接続とSummaryに限定される

## 検証

- [ ] `npm run check`
- [ ] `git diff --check`
- [ ] `package.json`の`check:decisions`手動コマンドが残っていること

## 実装メモ

新しいScriptや条件分岐は追加せず、既存`check` Scriptから1つの呼び出しだけを除去する。
