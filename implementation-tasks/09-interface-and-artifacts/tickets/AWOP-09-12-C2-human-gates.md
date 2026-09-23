# AWOP-09-12-C2: Console v7 Human Gate表示調整

- 状態：IN_PROGRESS
- 優先度：P1
- 見積もり：3人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1〜14.2
- 親チケット：AWOP-09-12
- 依存：AWOP-09-12-C0
- 所有Repository：`awop-web`

## Write Scope

- `src/app/human-gates/HumanGates.tsx`
- `src/app/human-gates/human-gates.module.css`
- `tests/human-gates/`

## 目的

既存Human Gate画面の判断内容・根拠・結果をv7の「判断」画面を参考に読み取りやすくする。

## 対象

- [ ] 既存のGate一覧・詳細・判断操作の優先順位と状態表現を調整する
- [ ] 判断前、pending、success、error、権限外・操作不能状態の説明を維持する
- [ ] 小画面とKeyboard／Focusを確認する

## 対象外

- Prototype固有の競合判断・疑似Data・新しいDecision type／Mutation
- `src/app/globals.css`、API／logic／DTO、Control Plane・Runner・Protocol変更

## 受け入れ条件

- [ ] 利用者が既存Gateの判断対象、理由、結果、次の操作を画面から判別できる
- [ ] 認可・二重送信防止・Error復帰を変更せず、権限外操作を表示しない
- [ ] Desktop／小画面で横溢れなくKeyboard／Focusが使える

## 検証

- [ ] Gateの対象render／interaction Test、Typecheck、対象Lint
- [ ] pending／success／error／Role別の描画確認
- [ ] `git diff --check`
