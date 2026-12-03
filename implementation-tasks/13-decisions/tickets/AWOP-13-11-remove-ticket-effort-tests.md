# AWOP-13-11: Ticket工数テストの削除

- 状態：DONE
- 優先度：P2
- 見積もり：0.25人日
- 対応要件：なし（CI運用調整）
- 対応AC：なし
- 依存：なし

## 目的

実装要件ではないTicket工数計算の単体テストを削除し、計画情報をテスト対象にしない状態にする。

## Write Scope

- `tests/unit/decision-checkers-ticket-effort.test.ts`
- `tests/unit/decision-checkers.test.ts`の削除対象ファイル参照
- `implementation-tasks/summaries/tickets/13-decisions/AWOP-13-11`

Product Source、Decision Checker本体、手動`check:decisions`、`package.json`、Workflow、他のテストは変更しない。

## 対象

- [ ] Ticket工数計算テストファイルを削除する
- [ ] 削除ファイルへの不要な参照を削除する

## 受け入れ条件

- [ ] `tests/unit/decision-checkers-ticket-effort.test.ts`が存在しない
- [ ] `tests/unit/decision-checkers.test.ts`に削除ファイルへの参照がない
- [ ] Decision Checker本体と手動`npm run check:decisions`は残る
- [ ] 変更がWrite Scope内に限定される

## 検証

- `npm run check:decisions`
- `git diff --check`
- 削除ファイルへの参照検索

## Coordinator実行記録

- Group：AWOP-13-11
- Integration target：`main`
- Group Branch：`codex/w5-awop-05-02`（所有者：Coordinator）
- Child Task：AWOP-13-11、担当WorkerはDispatch時に決定
