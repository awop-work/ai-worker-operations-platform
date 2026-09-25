# AWOP-09-19-C4: 差し戻しと未割当への担当変更契約

- 状態：IN_PROGRESS
- 優先度：P1
- 見積もり：5人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1、[07](../../../requirements/07-conflict-and-gates.md)
- 親：AWOP-09-19
- 依存：AWOP-09-18-C2
- 所有Repository：`awop-control-plane`

## 目的

承認の差し戻し入力を既存情報に合わせて減らし、担当変更から未割当状態へ戻せるようにする。

## Write Scope

- `src/control-server/gate/human-gate-domain.ts`
- `src/control-server/gate/human-gate-resubmission.ts`（RETURN条件の省略に伴う再提出入力契約のみ）
- `src/control-server/gate/human-gate-authorization.ts`
- `src/control-server/persistence/human-gate-decision-repository.ts` とHuman Gateの読取・再提出に直接必要なFile
- `src/control-server/persistence/human-gate-resubmission-repository.ts`
- `src/control-server/persistence/project-dashboard-read-model.ts`（Human Gate Projectionのみ）
- `src/app/api/projects/[projectId]/human-gates/` の判断APIに直接必要なFile
- `src/app/api/projects/[projectId]/human-gates/[humanGateId]/route-implementation.ts`
- `src/app/api/projects/[projectId]/human-gates/route-implementation.ts`
- `src/app/api/projects/[projectId]/human-gates/route-input.ts`
- `src/app/api/projects/[projectId]/human-gates/route-serialization.ts`
- `prisma/models/task-workflow.prisma` と対応Migration（Schema変更が必要な場合のみ）
- `prisma/migrations/00000000000047_awop_09_19_c4_human_gate_reassignment/migration.sql`
- 上記契約に対応するTest
- `tests/integration/awop-09-04-c1-i1-human-gate-browser-api.test.ts`
- `tests/unit/awop-09-04-c1-i1-human-gate-browser-api.test.ts`
- `tests/unit/awop-09-19-c4-gate-decision-contract.test.ts`

## 対象

- [ ] RETURNのコメント以外の4項目がそれぞれ必須である理由と再提出時の利用箇所を確認する。既存の判断対象・根拠から確実に導ける値はServerで導出し、当該判断に不要な項目は契約と永続化から整理する。再提出の判定に不可欠なのに導けない条件だけ手入力を求める
- [ ] RETURNの判断根拠と再提出条件を誤って同一視せず、再提出時に必要な条件が残るようにする
- [ ] 現承認者による担当変更で未割当を正式な状態として扱い、現担当者の判断権が直ちに消える。Project Adminは未割当Gateだけを後から担当設定でき、割当済みGateの強制変更は提供しない
- [ ] 未割当・再割当の認可、Project境界、Version競合、Audit、一覧・詳細Projectionを整える

## 対象外

- AIによる無確認の判断送信、未割当中の任意ユーザーによる判断
- 承認UI（C7）

## 受け入れ条件

- [ ] コメント以外の項目は必要なものだけ契約に残り、既存情報から導いた値が実際の判断記録と再提出条件に一致する
- [ ] 未割当後は旧担当者が操作できず、正当な再割当後に新担当者だけが操作できる
- [ ] 二重操作・Version競合・Project外参照・権限不足を拒否し、履歴に担当変更が残る

## 検証

- [ ] Domain／Route／Repository／DBの認可・競合・再提出Test、Typecheck、Lint、`git diff --check`
