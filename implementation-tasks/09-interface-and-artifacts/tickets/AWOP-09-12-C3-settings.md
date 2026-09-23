# AWOP-09-12-C3: Console v7視覚体系の既存設定画面適用

- 状態：IN_PROGRESS
- 優先度：P1
- 見積もり：3人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1
- 親チケット：AWOP-09-12
- 依存：AWOP-09-12-C0
- 所有Repository：`awop-web`

## Write Scope

- `src/app/project-settings/project-settings.tsx`
- `src/app/project-settings/project-settings.module.css`
- `src/app/runner-settings/runner-settings.tsx`
- `src/app/runner-settings/runner-settings.module.css`
- `tests/project-settings/`
- `tests/runner-settings/`

## 目的

既存Project／Runner設定画面をC0の視覚Tokenへ揃え、設定・状態・操作可能性を見分けやすくする。

## 対象

- [ ] 設定の区分、現在値、変更操作、disabled理由の視覚階層を整理する
- [ ] 既存のRole別表示、Loading／Empty／Error、解除手順を維持する
- [ ] 小画面・長いRepository名・Keyboard／Focusを確認する

## 対象外

- v7にしかない実行環境・リポジトリ専用画面
- `src/app/globals.css`、API／logic／DTO、Control Plane・Runner・Protocol変更

## 受け入れ条件

- [ ] 既存の設定画面がC0／v7と一貫し、現在値と操作可否・次の手順を判別できる
- [ ] 権限外操作の不可視性、既存API、失敗からの復帰を維持する
- [ ] Desktop／小画面で横溢れなくKeyboard／Focusが使える

## 検証

- [ ] 設定画面の対象render／Role Test、Typecheck、対象Lint
- [ ] Desktop／小画面・長文・状態の描画確認
- [ ] `git diff --check`
