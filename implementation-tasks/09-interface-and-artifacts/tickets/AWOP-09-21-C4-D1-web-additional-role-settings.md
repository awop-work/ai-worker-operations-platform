# AWOP-09-21-C4-D1: Project設定で二つの追加Roleを割り当てる

- 状態：DONE
- 優先度：P0
- 見積もり：2人日
- 対応要件：`requirements/02-project-access.md` 追加Role、`requirements/09-interface-and-artifacts.md` Project設定
- 対応AC：AWOP-09-21-C4の追加Role管理画面
- 親：AWOP-09-21-C4
- 依存：AWOP-09-21-C1、AWOP-09-21-C4-D0、AWOP-09-21-C15（固定済みAPI契約で実装を先行し、本番連携はC15受入後）
- 所有Repository：`awop-web`

## 目的

Project Adminが参加者一覧から作成Roleと計画Roleの現在値を確認し、Admin／Memberへそれぞれ付与・解除できるようにする。

## Write Scope

- `src/app/project-settings/`
- `tests/project-settings/`

## 対象

- [x] 既存の「参加者」欄に二つの追加Roleを表示し、Project AdminがAdmin／Memberごとに付与・解除できる操作を加える
- [x] 読取GET `/api/projects/{projectId}/roles/assignments`の固定契約`{ projectId, assignments: [{ userId, roles: ("REQUEST_CREATOR" | "TASK_PLANNER")[] }] }`を利用し、既存`/members`のMembership Versionと照合する
- [x] 変更は既存PATCH `/api/projects/{projectId}/roles`の`{ kind: "additionalRole", userId, roleKey, enabled, expectedVersion }`を使い、成功後のVersionと表示を更新する

## 対象外

- Projectごとの権限編集、権限マトリクス、現在ユーザーの権限一覧、Viewerへの付与、追加Roleの新設、C3のRunner会話、外部サービス接続

## 受け入れ条件

- [x] Project Adminだけが追加Roleの現在値と操作を利用でき、Admin／Memberは両Roleを同時に持てる
- [x] Viewerへの付与は画面から行えず、API拒否時も付与済みと誤表示しない
- [x] 保存中、Version競合、認可拒否、取得失敗を明確に表示し、更新失敗時は再読込で回復できる
- [x] 追加Roleは「要件・仕様の作成」「作業計画の見直し」と日本語で示し、既存Project設定の幅・フォーカス・キーボード操作を保つ

## 検証

- [x] GET／PATCHの契約Fixture、Admin／Member／Viewer、両Role併有、競合・拒否・再読込、キーボード操作の対象Test
- [x] Typecheck、Lint、対象Build、`git diff --check`

## 実装メモ

C15のGET契約を固定入力として、Control Planeの実装と別Repositoryで並行できる。C15受入前はFixtureで画面とAPI境界を検証し、本番GET／PATCHの往復は親C4のGateに残す。追加Roleの状態を示す操作はnative buttonまたはcheckboxを用い、名前・選択状態・フォーカスを確認可能にする。エラーは操作箇所で示し、視覚表示だけに依存しない。既存の他Worker差分は保持する。

## Coordinator Review（readiness）

C1とC4-D0はDONE。Webの`project-settings`と対象Testに未Commit差分はなく、C3のRunner Scopeとも重ならない。C15の応答形と既存Role Mutation形をTicketで固定し、C15未完了中はFixtureによる先行実装とする。本番読取・更新はC15受入後に親C4で確認する。

## Coordinator Review（attempt 1〜2）

attempt 1はGET／PATCH契約と二つの追加Roleの画面を実装したが、管理者以外への表示、競合・拒否・再読込の対象Test、日本語表示に不足があった。attempt 2で失敗系Testと文言を追加した一方、非AdminのProject設定画面を新たに開放し、追加Roleの現在値と無効化Checkboxを表示する変更を加えた。Ticket ACの「Project Adminだけが追加Roleの現在値と操作を利用」と利用者の「プロジェクト設定は管理者だけ表示」に反するため受入せず`IN_PROGRESS`を維持した。Worker-1へ非AdminのAccessDenied表示を復元し、Admin側の取得・更新失敗処理とTestを保持するattempt 3を割り当てた。C15との実API往復は親C4のGateに残す。

## Coordinator Review（attempt 3）

非AdminのProject設定をAccessDeniedへ戻し、追加Roleの現在値・操作を描画しないことを差分と対象Testで確認した。Adminの二Role併有、Viewer付与不可、Version競合・403拒否・再読込、native Checkboxのキーボード操作と日本語表示を確認した。WorkerのTypecheck、対象Test 23件、Lint、Build、差分Checkは成功。Web Group Branchで対象6 PathだけをCommit `b928196`へ確定し、他Worker差分は保持した。C15本番GET／PATCH往復は親C4の受入Gateで確認する。
