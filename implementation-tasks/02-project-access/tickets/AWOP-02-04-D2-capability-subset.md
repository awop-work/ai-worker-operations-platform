# AWOP-02-04-D2: Capability保存とsubset Predicate

- 状態：CANCELED
- 優先度：P0
- 見積もり：2人日
- 対応要件：`requirements/02-project-access.md` 4.4
- 対応AC：AC-06、20.1共通安全確認
- 親チケット：AWOP-02-04
- 依存：AWOP-02-04-D0、AWOP-02-04-D1

## 目的

ProjectごとのUserの単独Capabilityと一体変更Work Area集合を保存し、Task受領へ渡す副作用なしの最小subset Predicateを提供する。

## Write Scope

- `src/control-server/persistence/capability-repository.ts`
- `src/control-server/authorization/capability-evaluator.ts`
- `tests/unit/capability-repository.test.ts`
- `tests/unit/capability-evaluator.test.ts`

Role／Permissionの認可判定はAWOP-02-03の結果を利用し、再実装しない。

## 対象

- [ ] 同じUserがProjectごとに異なる単独／一体変更Capabilityを持てるようにする
- [ ] 一体変更集合の各Work Areaが同一Userの単独Capabilityに含まれることを保存時に検査する
- [ ] 1領域のrequired setを単独Capability、複数領域のrequired setを一体変更Capabilityで判定する
- [ ] Project越境、未知、空、不正なdisabled領域入力をfail-closedで扱う

## 対象外

- Capability既定値、未設定時の受領可否、Role／Permissionの変更
- Task／Task Group／Contractへのrequired Work Area保存、全Eligibility、Claim、Lease、Reservation
- API、UI、Audit Writer、Runner、Queue、Map、Human Gate、横断E2E
- Skill、Proficiency、汎用Rule Engine、disabled Capabilityの自動削除・自動失効

## 受け入れ条件

- [ ] 同一UserのProjectごとの差分が独立し、Project外のWork AreaやUserを利用できない
- [ ] 単独CapabilityにないWork Areaを一体変更集合へ保存できず、関連Recordを残さない
- [ ] `Frontend + Backend + Database`が許可された一体変更集合から、その部分集合を許可できる
- [ ] 単独／複数、subset／非subset、未知、越境、不正状態を副作用なしで判定できる

## 検証

- [ ] standalone／combinedの保存とsubset PredicateのUnit Test
- [ ] 同一UserのProject差分、Project越境、未知入力、保存拒否時の副作用なしを確認する
- [ ] DBのForeign Key、Migration、Project作成Seed、Compiled TestはD3で確認する

## 実装メモ

B-02が未承認の間は、明示的に保存されたCapabilityだけを扱う。新規Project／招待Memberへの既定付与や未設定時の受領可否を推測で実装しない。Task受領全体のEligibilityはAWOP-06-01へ渡す。
