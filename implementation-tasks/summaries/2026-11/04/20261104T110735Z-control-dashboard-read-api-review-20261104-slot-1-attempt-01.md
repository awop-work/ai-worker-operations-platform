# control-dashboard-read-api-review-20261104 実行Summary

- Task: control-dashboard-read-api-review-20261104
- Worker: slot-1
- Attempt: ac3c5479-502a-4dc1-999b-4ebadb497daa
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-04T11:07:35.781Z

## 実行結果

指定範囲の静的レビューでは、error-result 移行による修正必須の欠陥は確認されなかった。Dashboard API の拒否、不在、読み取り失敗、不正データの扱いを HEAD と照合した。実DBでのロールバックは未検証。

## 変更Path

- なし

## 検証

- git diff / git show HEAD および指定範囲の静的確認: 実施。テスト、DB、ソケット、ネットワークは契約に従い使用していない。

## Findings

- 報告（未検証）: 要件: requirements/02-project-access.md:113 は Project 所属データの分離、:115–119 は認証情報と現在の参加状況による認可、非参加 Project の存在秘匿、権限失効を要求する。
- 報告（未検証）: API 経路: src/app/api/projects/[projectId]/dashboard/route-implementation.ts:31 は Project ID を検証し、:34–45 で Session 認証と PROJECT_VIEW 認可を行ってから :49 で読み取る。src/auth/server-bootstrap.ts:1720–1735 は本番 Prisma Client に認可と Dashboard Read Model を接続する。
- 報告（未検証）: 認可とスコープ: src/control-server/authorization/project-authorization.ts:432–481 は canonical Session、Restore Generation、有効期限、ACTIVE Membership を確認して ProjectContext を発行し、:482–497 で Role と操作を確認する。src/control-server/persistence/project-context.ts:100–128 の Context は認可そのものではなく発行済みオブジェクトの識別であり、route-input.ts:203–231 は認可結果を Project、ユーザー、操作に再照合する。
- 報告（未検証）: 応答: route-input.ts:149–169、:193–233 と route-response.ts:65–83 により、無効な ID は 400、認証・認可拒否は 404、認証・認可の例外や不整合は 503。route-implementation.ts:47–60 は読み取り例外を 503、Project 不在を 404、検証済み Projection を 200、不正なシリアライズ結果を 503 とする。HEAD の同ルートもこの応答分岐を持つ。
- 報告（未検証）: Projection と cleanup: src/control-server/persistence/project-dashboard-read-model.ts:35–40 は発行済み Context を検証する。project-dashboard-read-model-reader.ts:251–276 は cleanup の非 ok 結果を例外に変換し、正常な不在だけを null Projection にする。:557–591 と :858–860 は Project 不在と読み取り・不変条件違反を区別する。HEAD は cleanup の例外を伝播し、正常な null を同様に扱っていた。
- 報告（未検証）: 永続データの境界: dashboard-operation-read.ts:777–817、:820–841、:930–960 は入力と Project・Task・Execution の関連を検査し、不在を ok/null、不正な行を invariant_violation とする。:765–774 はストア例外を、例外の任意の code を信用せず store_unavailable に変換する。route-serialization.ts:448–486 は Project ID、必須配列、Task ID の重複などを再検査する。
- 報告（未検証）: cleanup の安全側の判定: dashboard-cancel-cleanup-read.ts:475–516、:660–688 では不正な観測を成功扱いせず、SUCCEEDED と全段階の確認、遷移許可、CANCELED Task、AVAILABLE Runner が揃った場合に AVAILABLE とする。HEAD の明示的な SUCCEEDED 条件は現行の allStagesConfirmed に含まれる。指定 unit test の :871–885 は新しい不正な観測が古い成功を上書きするケースを記述しているが、実行していない。
- 報告（未検証）: 直接利用: src 内の参照検索では dashboard-operation-read の実行時利用は project-dashboard-read-model-reader.ts:211–212 と runner-availability.ts:129–140、cleanup Projection の実行時利用はその reader と runner-availability.ts:140。削除された DashboardOperationReadError / DashboardCancelCleanupReadError と旧コード定数への src 内の参照は見つからなかった。これらの利用経路について、クライアント提供の Project ID をそのまま認可済み Context とする経路は確認されなかった。
- 報告（未検証）: トランザクション: runner-availability.ts:129–140 は既存トランザクションで cleanup を読み、非 ok を例外にする。:185–207 の device RECONCILE はこの確認後に Runner を更新し、:145–155 は該当例外を外側へ再送出する。HEAD も読み取り例外を伝播していた。tests/unit/runner-availability.test.ts:135–147 は read 経路の例外を記述するが、更新経路の実DBロールバックは証明しない。

## Follow-up

- 専用テストDBで device RECONCILE 中の cleanup 読み取り失敗を発生させ、同一トランザクションの変更がロールバックされることを確認する。
