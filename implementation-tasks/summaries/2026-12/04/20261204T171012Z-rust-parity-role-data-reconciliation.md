# メンバー変更と初回計画の権限データの照合

- Worker: Coordinator
- Attempt: 手動調査
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-04T17:10:12Z

## 実行結果

固定の権限表が欠ける合成データ2条件を、通常経路の移植修正対象から外した。メンバー変更で使った管理者だけの9行と、承認後の初回計画で使った計画レビュー行の欠落が該当する。

## 変更Path

- 製品コードの変更なし。

## 検証

- `git show` と `git grep` で Control Plane `26d9455` の通常のメンバー変更で使用する `project-access-mutation-adapters.ts` を確認した。所属するProjectの全行を読み、3 Role × 9操作がそろわない場合は例外にする。現行Rustの `browser_member_removal.rs` も27行を要求する。
- 現行の作業ツリーでマイグレーション `00000000000004` と `00000000000054`、`browser_project_create.rs`、`browser_roles.rs`、`request_initial_plan_proof.rs` を照合した。既存Projectは8操作の補完後、すべてのRoleに `TASK_PLAN_REVIEW` が追加される。新規Projectも同じ9操作をRoleごとに保存する。Rustの初回計画は承認した本人と現在有効な所属に加え、その保存行と非負の版を照合する。
- `git diff --check` は成功。今回の権限表の判定は上記のソース照合で、固定版比較で一致済みの完全な権限表を使ったHTTP検証は再実行していない。

## Findings

- 固定権限とRequester本人性の要件を維持する。旧版の通常認可を置き換えた合成入力での成功は、Rustの認可を緩める根拠に含めない。[Project管理用Role](../../../../requirements/02-project-access.md#43-project管理用role)

## Follow-up

- OAuth本人情報の応答サイズは別の条件として残る。
