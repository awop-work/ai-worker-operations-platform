# AWOP-09-21-C6-D0: 保存済み仕様競合の判断材料をBrowserへ返す

- 状態：DONE
- 優先度：P0
- 見積もり：1人日
- 対応要件：`requirements/07-conflict-and-gates.md`、`requirements/09-interface-and-artifacts.md`
- 対応AC：C6の推奨案・根拠・影響・判断先の実データ表示
- 親：AWOP-09-21-C6
- 依存：AWOP-09-21-C5
- 所有Repository：`awop-control-plane`

## 目的

C5が保存した仕様競合の判断材料を既存Human Gate Browser APIへ投影する。C6が画面側で判断を推測しなくても必要な値を取得できるようにする。

## Write Scope

- `src/app/api/projects/[projectId]/human-gates/route-serialization.ts`
- `src/app/api/projects/[projectId]/human-gates/route-input.ts`
- `tests/unit/awop-09-21-c6-d0/`
- `tests/integration/awop-09-21-c6-d0/`

## 対象

- [x] 保存済みreasonの仕様競合に限り、推奨・根拠・影響・明示された判断先と依頼／構成参照を安全な既存Browser Projectionへ渡す
- [x] 任意のreason全体を公開せず必要なFieldだけを検査する。既存judgmentTargetへ安全に追加できる場合は新しい専用DTOを増やさない
- [x] 未割当からAdminを推測せず、欠損Fieldは欠損として扱い、既存の権限・表示対象の絞り込みを維持する

## 対象外

- 新しい判断種別、Gate生成、Role変更、DB Schema、Web実装

## 受け入れ条件・検証

- [x] C5のRequester／Admin保存形から実値を取得し、欠損・不正値・他Gate種別で推測値や余分な情報を返さない
- [x] 局所Serialization Test、Typecheck、対象Lint、`git diff --check`

## Coordinator Readiness

C5はDONE。C6 attempt 2で画面の推測補完は除去されたが、現行Serializerがreasonの判断材料を落としており既存ACの不足が明確になった。C3-D1のRunner TransportとC12-D2の固有TestとはScopeが重ならない。通常のAPI Projectionのみを変更し、専用DBの再実行や全体Buildをこの局所追補で反復しない。

## Coordinator Review（attempt 1）

Reportと実差分を確認して回収。C5が保存するRequester／Project Adminの明示Role、推奨・根拠・影響を既存judgmentTargetへ限定投影し、reason全体は返さない。欠損の非補完、不正値の拒否、他Gate種別への非適用と既存依頼／構成参照の保持を確認。CoordinatorがNode 24／JITI SourceでUnitとCollection Route Testを実行し4件成功・失敗0・skip0。WorkerのTypecheck・Lint・Compile成功と`git diff --check`も確認済み。C6のWeb接続を後続で確認する。
