# AWOP-10-35-C10: Settings APIのHTTP状態重複保存を除去

- 状態：DONE
- 優先度：P1
- 見積もり：1人日
- 対応要件：AWOP-10-35 元計画4、requirements/09-interface-and-artifacts.md、requirements/07-conflict-and-gates.md、requirements/02-project-access.md
- 対応AC：該当なし（利用者依頼）
- 依存：なし。共有Web出力の検証は専用一時出力または直列とする。

## 目的

Settings APIのHTTP状態重複保存を除去。公開挙動・安全条件を保ち、同じ規則の同期修正をなくす。

## Write Scope

- `web:src/app/project-settings/project-settings-api.ts`
- `web:tests/project-settings/api.test.ts`

## 対象

- [ ] 同じ責務の重複のみを既存所有者へまとめる。
- [ ] 公開境界の成功・拒否・失敗を対象検証で保護する。

## 対象外

RETURN条件緩和、非同期Lifetime/loader identity修正、Maps再構成、legacy export削除、routing・Client境界・依存・Protocol変更、一般UI再設計。

## 受け入れ条件

- [x] path別responseStatuses Map・ResponseStatusLookup・追跡fetchとfallback引回しを除去し、既存BrowserApiClientErrorの安全なstatus読取へ統一する。REQUEST_FAILEDかつstatus403の判定を一箇所へ集約する。
- [x] 既定clientは各request時のglobalThis.fetchを参照し続ける。通常6GETの開始順/並列性、read-only1GET、PROJECT_VIEW拒否、management403無効化・outage失敗、denied/unavailable/emptyの区別、全DTO validation・mutation固有error/CSRF/削除snapshotを維持する。
- [x] 既存API testsと不足の403/outage/default fetch動的差替えの公開観測を確認し、型検査・変更PathLint/diffが成功する。shared BrowserApiClient、API契約、依存、server/DB、画面lifecycleは変更しない。
- [x] 独立レビューで状態Mapを不要にする根拠とcaller挙動同値を確認し、既存Node/CIと他者差分を保持する。最終check/nested/buildはCoordinator所有で、未実行を成功扱いしない。

## 検証と分担

Workerは全文・Callerと既存Testを確認し、既存configと依存で対象Test・source型検査・Lint/diffを実行する。新規toolはTypeScriptで型検査する。全体check/nested/Next buildは最後のWeb snapshotでCoordinatorが一度実行する。DB/server変更はなくDB testを新設しない。lifecycle/focusを変えないため実Browser検証はこの子の必須ではないが、Node harnessの限界を記録する。

## 根拠

[全文調査](../../summaries/2026-10/23/20261023T054110Z-web-ui-refactor-boundaries-20261023-slot-1-attempt-01.md)を現在Sourceと照合した。Current settings1046-1075,1406-1413 retain path keyed status Map while shared client already attaches status for every GET REQUEST_FAILED. Injected client cannot populate Map. Existing fetch wrapper dynamically resolves globalThis.fetch; retain with stateless forwarder. No auth decision or transport schema changes.

## 2026-11-18の受け入れ

現行差分、受け入れ条件、検証結果と独立レビューを照合し、Coordinator が受け入れた。[Coordinatorの現行受け入れ記録](../../summaries/tickets/10-deployment-and-quality/AWOP-10-35/20261118T080535Z-coordinator-acceptance.md)
