# AWOP-08-04-R3-F1: PR #78 C0 Runner authorization Fixture適合

- 状態：DONE
- 優先度：P0
- 見積もり：0.5人日（既存Fixture追補）
- 種別：PRレビュー追補
- 親チケット：AWOP-08-04
- 対象PR：#78
- 依存：AWOP-08-04-C0

## 目的

PR #78 R3で導入したServer-ownedなRunner authorization decision契約に、既存C0 Integration Fixtureを適合させる。仕様を緩めず、認可Decisionが検証済みRunner IDを返すpositive pathを既存Fixtureで再現可能にする。

## Write Scope

- `tests/integration/awop-08-04-version0-initial-analysis.test.ts`（Runner authorization stubへ固定されたServer-owned `runnerId`を追加する最小Fixture修正だけ）
- `implementation-tasks/summaries/tickets/08-maps/AWOP-08-04-R3-F1/`（新規Summaryのみ）

`src/control-server/analysis/initial-analysis.ts`、既存C0／C1の実装、Prisma Schema／Migration、既存Ticket／Summary、`package.json`、共有tsconfig、Ticket statusは変更しない。Runner bindingの検証を無効化する互換処理、任意入力の通過、Test assertionの削除・緩和は行わない。

## 対象

- C0 FixtureのALLOWED Runner decisionに、入力の固定Runnerと一致するServer-owned `runnerId`を含める
- Version 0作成、Project Admin明示開始、非Admin拒否、read-only capability境界の既存確認を維持する

## 受け入れ条件

- [x] C0 Integration TestのVersion 0／初期解析3件がR3のRunner binding契約下で成功する
- [x] Fixtureは固定Runner IDの一致を表し、Runner bindingの検証を迂回しない
- [x] 既存のProject Admin認可、Version 0の重複不能、Repository登録だけでは自動開始しない挙動を変更しない
- [x] 変更がWrite Scope内で、`git diff --check`が成功する

## 検証

- [x] `awop-08-04-version0-initial-analysis.test.ts`のFocused Integration Test
- [x] `npm run typecheck:web`
- [x] 対象ESLint
- [x] `git diff --check`

## Coordinator Review

- Report／Summaryと実差分を確認した。変更はC0 Integration Fixtureへの固定`runnerId: "runner-a"`追加とSummaryだけで、Write Scope内に収まっている。
- C0 Focused Integration Testは3/3成功し、Project Admin認可、Version 0作成、非Admin拒否、read-only capability境界を維持している。R3のRunner binding検証を迂回する互換処理は追加されていない。
- `npm run typecheck:web`、対象ESLint、`git diff --check`が成功しているため、F1を受け入れ可能と判定する。
