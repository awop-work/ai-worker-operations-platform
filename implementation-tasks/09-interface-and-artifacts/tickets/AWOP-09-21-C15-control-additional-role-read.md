# AWOP-09-21-C15: 参加者の追加Roleを管理者が読み取る経路を用意する

- 状態：DONE
- 優先度：P0
- 見積もり：2人日
- 対応要件：`requirements/02-project-access.md` 追加Roleの付与・解除、`requirements/09-interface-and-artifacts.md` Project設定
- 対応AC：AWOP-09-21-C4の参加者別追加Role表示
- 親：AWOP-09-21
- 依存：AWOP-09-21-C1
- 所有Repository：`awop-control-plane`

## 目的

Project Adminが参加者ごとの二つの追加Roleの現在値を安全に読み取り、既存の付与・解除APIと組み合わせて管理できるようにする。

## Write Scope

- `src/app/api/projects/[projectId]/roles/assignments/`
- `src/control-server/persistence/role-permission-repository.ts`
- `src/auth/server-production-runtime.ts`
- `src/auth/server-runtime-owner.ts`
- `src/instrumentation.ts`
- `tests/unit/awop-09-21-c15-additional-role-read.test.ts`
- `tests/integration/awop-09-21-c15/`
- `tsconfig.control-plane-tests.json`

## 対象

- [x] Project Admin専用のGET `/api/projects/{projectId}/roles/assignments`を追加する
- [x] 応答を`{ projectId, assignments: [{ userId, roles: ("REQUEST_CREATOR" | "TASK_PLANNER")[] }] }`とし、有効なProject参加者の追加Roleだけを返す。付与のない参加者は配列から省略できる
- [x] 現行のProject内永続化Rowを使い、Roleの編集・権限Matrix・新しい永続化方式を追加しない

## 対象外

- Web画面、追加Roleの付与・解除Mutation、管理Roleの権限変更、他Projectの参加者探索

## 受け入れ条件

- [x] Project Adminが自Projectの追加Role割当を取得でき、両Role保有と未付与を識別できる
- [x] Member／Viewer／未参加者の読取を拒否し、Project越境・非Active参加者の情報を漏らさない
- [x] 既存の`/members`応答とRole Mutationの契約を壊さず、DB障害時は安全な取得失敗にする

## 検証

- [x] 認可・Project Scope・付与／解除後の値・Viewer／非Activeの否定系を専用`awop_test`で確認する（DB GateはCoordinatorが実行）
- [x] Typecheck、対象Test・Lint、`git diff --check`

## 実装メモ

既存の`/members`はWebの厳密Parserが利用中のため応答形を変更しない。追加Role Mutationの`expectedVersion`には既存`/members`のMembership Versionを使う。C4-D1は上記GET形を固定契約として先行実装できるが、両Ticket受入と本番API往復は親C4のGateで照合する。外部サービス接続は不要。

## Coordinator Review（readiness）

C1はDONEで、追加Roleの永続化・付与・解除Mutationは存在する。一方、Project設定の参加者一覧は管理RoleとMembership Versionだけを返し、追加Roleの現在値を読めない。C14のControl Plane作業はDONEで、C15の新規Route・Read PathとActive AttemptのWrite Scopeは重ならない。専用DB GateはCoordinatorが実行する。

## Coordinator Review（attempt 1〜3）

attempt 1のRoute・永続化Read・本番配線とUnit 4件を確認した。最初の専用`awop_test` Gateは結合Test内の無効なMembership状態`INACTIVE`がDB制約に違反して失敗した。attempt 2は`local-test-db`環境プロファイルの起動前失敗で差分なし。attempt 3で状態を有効な`LEFT`へ修正し、結合Test本体は1/1成功した。ただし二つのProject IDを共通Fixtureの後処理対象へ登録していないため、後処理のUser削除が外部キー違反になった。受入せず`IN_PROGRESS`を維持し、Worker-2へC15 Test内の登録修正を依頼した。専用DB GateはCoordinatorが再実行する。

## Coordinator Review（attempt 4）

Testで作成する二つのProject IDを共通Fixtureの後処理対象へ登録した。Coordinatorの専用`awop_test` GateはMigration 56まで適用し、結合Test本体1/1と後処理が終了コード0で成功した。管理者読取、両Role保有、Member／Viewer拒否、Project越境拒否、LEFT参加者の除外を確認した。ただし検証欄で要求する「追加Roleの解除後の値」はTestされておらず、MembershipのLEFT化とは別操作である。Role自体のPATCH解除と後続GETを確認するattempt 5をWorker-2へ割り当て、`IN_PROGRESS`を維持する。

## Coordinator Review（attempt 5）

二Role付与後に`REQUEST_CREATOR`をPATCHで解除し、GETが`TASK_PLANNER`のみを返す結合Testを確認した。Coordinatorが専用`awop_test`をResetして全Migrationを適用し、C15結合Test 1/1・skip 0・後処理終了コード0を確認した。管理者限定、Member／Viewer・Project越境拒否、非Active参加者除外、DB障害時の安全な失敗、既存`/members`とMutation契約の維持を差分とUnit 4件で照合した。Typecheck、対象Lint、差分Checkも成功。C15を受け入れ、本番WebとのGET／PATCH往復は親C4のGateに残す。
