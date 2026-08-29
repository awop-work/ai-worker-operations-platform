# AWOP-XX-YY: チケット名

- 状態：BACKLOG
- 優先度：P0
- 見積もり：X人日
- 対応要件：`requirements/xx-file.md` 節X.X
- 対応AC：AC-XX、該当なし
- 依存：AWOP-XX-YY、なし

## 目的

このチケットで成立させる結果を一文で記載する。

## Write Scope

- `src/example/file.ts`
- `tests/example/file.test.ts`

実装時に変更を許可する最小のRepository相対Pathを記載する。親Ticketなど直接DispatchしないTicketでは省略できるが、実行単位となる子Ticketは着手前に必須とする。

## 対象

- [ ] 実装対象を記載する
- [ ] 必要なTestまたはMigrationを記載する

## 対象外

- このチケットへ含めない機能を記載する

## 受け入れ条件

- [ ] 利用者または後続処理から確認できる結果を記載する
- [ ] 失敗時に拒否または安全停止する結果を記載する

## 検証

- [ ] Unit Test
- [ ] Integration Test
- [ ] 必要な否定系または障害試験

## 実装メモ

最小限の方式、再利用する共通部品、未決定事項を記載する。方式を固定する必要がなければ空欄にする。
