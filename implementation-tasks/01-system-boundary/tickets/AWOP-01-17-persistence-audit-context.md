# AWOP-01-17: Persistence Audit Context

- 状態：DONE
- 優先度：P0
- 見積もり：1人日
- 対応要件：`requirements/01-overview.md` 3.2、`requirements/10-deployment-and-quality.md` 18.2〜18.3
- 対応AC：AC-17、20.1共通安全確認
- 親チケット：AWOP-01-04
- 依存：AWOP-01-14

## 目的

永続化入口で操作者、Project、Generation、時刻、safe digest／metadataを一貫して検証する最小Contextを定義する。

## 対象

- [x] actor種別とID、Project Context、Generationを必須Contextとして扱う
- [x] createdAt／updatedAtの意味と更新境界を検証する
- [x] Payload本文を保持せず、必要なdigest／metadataだけを受理する
- [x] Secret、Token、ローカル絶対Path、Raw PayloadをContextへ持ち込めないようにする

## Write Scope

- `src/control-server/persistence/audit-context.ts`
- `tests/unit/audit-context.test.ts`
- `tests/integration/awop-01-04-audit-context.test.ts`

Schema、Migration、共有barrel、業務Audit Event一覧の変更が必要な場合は実装せずCoordinatorへ返す。

## 対象外

- Audit Eventの業務一覧、保持期間、閲覧権限、Artifact保存
- Structured LogのCorrelation伝播、Workflow状態、Controller Endpoint
- Secret Scanner、横断E2E、Release Evidence

## 受け入れ条件

- [x] 必須actor、Project、Generation、時刻を検証できる
- [x] immutable Eventとmutable Recordの時刻差を区別できる
- [x] safe digest／metadataだけを受理し、Payload本文を受理しない
- [x] Secret、Token、絶対Path、Raw LogをErrorやContextへ出さない

## 検証

- [x] Unit Test
- [x] Context欠落、型不整合、時刻不整合の否定Test
- [x] Secret、Token、Payload本文、絶対Pathの漏えい検査

## 実装メモ

AWOP-01-06のStructured LogとAWOP-09-10の業務Audit Eventを再実装せず、永続化境界で利用できる最小Contextだけを定義する。

## Coordinator Review

`w3-awop-01-17-audit-context-20260824` attempt 2のReport、実差分、先行／訂正Summaryを照合して受け入れた。actor、発行済みProject Context、Restore Generation、Event／Record別時刻を必須化し、Payload Digestとsafe metadataは必要な場合だけ既存validatorへ渡す最小Contextになっている。

独自Credential内容Scannerは削除され、既知sensitive keyとローカルPathはAWOP-01-06の`redactLogAttributes`へ委譲し、Payload／Raw metadataと未知top-level fieldは拒否する。Coordinator側でも対象strict TypeScript compile、Unit／Integration Test 14件、対象Lint、全体typecheck、`git diff --check`の成功を確認した。実Controller／Repository／DB write経路への接続は本Ticketの対象外である。
