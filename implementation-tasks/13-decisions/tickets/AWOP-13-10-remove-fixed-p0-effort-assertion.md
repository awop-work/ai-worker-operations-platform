# AWOP-13-10: 固定P0工数Assertionの削除

- 状態：DONE
- 優先度：P2
- 見積もり：0.25人日
- 対応要件：なし（CI運用調整）
- 対応AC：なし
- 依存：なし

## 目的

チケット追加で変動する全体P0工数を固定値と比較してCIを失敗させるテストだけを削除する。Decision Checkerの汎用ロジック検証と手動コマンドは維持する。

## Write Scope

- `tests/unit/decision-checkers-ticket-effort.test.ts`の固定全体工数Assertionテスト部分
- `implementation-tasks/summaries/tickets/13-decisions/AWOP-13-10`

Product Source、Decision Checker本体、`package.json`、Workflow、他のテストは変更しない。

## 対象

- [ ] `Wave quality follow-up exemptions preserve approved effort totals`テストを削除する
- [ ] 同ファイルの汎用P0工数計算テストは残す

## 受け入れ条件

- [ ] 固定全体P0工数`1092`を検証するテストがなくなる
- [ ] Decision Checker本体、手動`npm run check:decisions`、汎用P0工数計算テストが残る
- [ ] 変更がWrite Scope内に限定される

## 検証

- `npm test`
- `npm run check:decisions`
- `git diff --check`

## Coordinator実行記録

- Group：AWOP-13-10
- Integration target：`main`
- Group Branch：`codex/w5-awop-05-02`（所有者：Coordinator）
- Child Task：AWOP-13-10、担当WorkerはDispatch時に決定
