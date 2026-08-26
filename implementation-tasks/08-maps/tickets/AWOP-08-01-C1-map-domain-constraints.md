# AWOP-08-01-C1: Map Domain制約

- 状態：TODO
- 優先度：P0
- 見積もり：3人日
- 対応要件：`requirements/08-maps.md` 13.4、13.9〜13.11
- 対応AC：AC-09、AC-12、AC-15
- 親チケット：AWOP-08-01
- 依存：AWOP-08-01-C0

## 目的

Schema上のProject／Foreign Key境界を、Map更新時に利用できるDomain検証へ接続し、状態とVersionの不変条件を一箇所で検査する。

## 対象

- [ ] Node状態PROPOSED、ACTIVE、RETIRED、MERGEDを検証する
- [ ] MERGED Nodeに統合先が必須で、自分自身や異なるProjectを統合先にできないようにする
- [ ] Task Impact段階PLANNED、VERIFIED、BASELINEとREAD／WRITEを検証する
- [ ] Edgeの自己参照、越境参照、Evidenceの越境参照を拒否する
- [ ] Staleな基準Versionや不正なVersion遷移を拒否する
- [ ] Map更新がEvidence単独の承認やTask実行を意味しないことを保つ

## Write Scope

- `src/control-server/persistence/map-constraints.ts`
- `tests/unit/awop-08-01-map-constraints.test.ts`

C0のSchema／Migration、Generic Analyzer、Supervisor、Map Change Approval、画面は変更しない。

## 対象外

- 初期解析、Draft、Remote統合、Baseline確定、Conflict Engine

## 受け入れ条件

- [ ] 正常なNode／Edge／Impactの入力を受理し、不正状態・越境・循環を固定Errorで拒否する
- [ ] Version状態とTask状態を別の値として扱い、暗黙にDONEや承認へ進めない
- [ ] C0のRelational Schemaを迂回するRaw SQLやJSON ID参照を追加しない

## 検証

- [ ] Unit Test
- [ ] `npm run typecheck`
- [ ] `npm run lint`
- [ ] `git diff --check`
