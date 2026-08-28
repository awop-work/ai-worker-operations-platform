# AWOP-08-09-C1: Map領域内E2EとDemo fixture

- 状態：TODO
- 優先度：P0
- 見積もり：5人日
- 対応要件：[08 MapとRepository解析](../../../requirements/08-maps.md) 節13.5、13.9
- 対応AC：AC-09、AC-12
- 親チケット：AWOP-08-09
- 依存：AWOP-08-09-C0

## 目的

TypeScript、Next.js、Prisma fixtureで初期解析からTask Impact、Conflict入力、Remote統合後増分更新までを領域内E2Eで検証する。

## 対象

- [ ] Demo Repository fixtureを用意する
- [ ] 初期解析→Task Impact→増分更新を通す
- [ ] Map更新結果をDONE判定用契約へ返す
- [ ] stale Version／再提出を試験する

## 受け入れ条件

- [ ] 一連のMap lifecycleがDemo fixtureで通る
- [ ] Baseline更新前にDONE成功を返さない
- [ ] Human Gate lifecycleを再実装しない

## 検証

- [ ] Map領域内E2E
