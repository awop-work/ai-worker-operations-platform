# AWOP-08-01-C1: Map Domain制約

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 対応要件：`requirements/08-maps.md` 13.4、13.9〜13.11
- 対応AC：AC-09、AC-12、AC-15
- 親チケット：AWOP-08-01
- 依存：AWOP-08-01-C0

## 目的

Schema上のProject／Foreign Key境界を、Map更新時に利用できるDomain検証へ接続し、状態とVersionの不変条件を一箇所で検査する。

## 対象

- [x] Node状態PROPOSED、ACTIVE、RETIRED、MERGEDを検証する
- [x] MERGED Nodeに統合先が必須で、自分自身や異なるProjectを統合先にできないようにする
- [x] Task Impact段階PLANNED、VERIFIED、BASELINEとREAD／WRITEを検証する
- [x] Edgeの自己参照、越境参照、Evidenceの越境参照を拒否する
- [x] Staleな基準Versionや不正なVersion遷移を拒否する
- [x] Map更新がEvidence単独の承認やTask実行を意味しないことを保つ

## Write Scope

- `src/control-server/persistence/map-constraints.ts`
- `tests/unit/awop-08-01-map-constraints.test.ts`

C0のSchema／Migration、Generic Analyzer、Supervisor、Map Change Approval、画面は変更しない。

## 対象外

- 初期解析、Draft、Remote統合、Baseline確定、Conflict Engine

## 受け入れ条件

- [x] 正常なNode／Edge／Impactの入力を受理し、不正状態・越境・循環を固定Errorで拒否する
- [x] Version状態とTask状態を別の値として扱い、暗黙にDONEや承認へ進めない
- [x] C0のRelational Schemaを迂回するRaw SQLやJSON ID参照を追加しない

## 検証

- [x] Unit Test
- [x] `npm run typecheck`
- [x] `npm run lint`
- [x] `git diff --check`

## Coordinator Review（2026-08-27）

Worker-2のReport、Summary、`codex/w4-awop-08-01`の実差分を照合し、`w4-awop-08-01-c1-map-domain-constraints-20260827`を受け入れた。

変更は`map-constraints.ts`、専用Unit Test、Summaryの3ファイルに限定されている。C0のSchema／Migration／Testは変更されていない。

発行済みProject Context、Canonical Node、Version membership、Node lifecycle、親／統合先、Edge、Task Impact、Change Set、Map Version遷移を実行時に検証し、Project／Version越境、循環、stale基準、Evidence単独の承認、Task状態による暗黙の進行を拒否することを確認した。Raw SQLとJSON ID配列によるRelational参照は追加されていない。

`npm run typecheck`、`npm run lint`、`npm run build:spikes`、対象Unit Test 9件、`npm test`（156成功、17 Skip、失敗0）、`npm run check:decisions`、`git diff --check`が成功した。専用DB Integrationと親Acceptance GateはC2の対象として残す。
