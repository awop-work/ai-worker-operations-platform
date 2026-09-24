# AWOP-09-14-C0: Task Comment永続化

- 状態：DONE
- 優先度：P1
- 見積もり：4人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.2
- 親チケット：AWOP-09-14
- 依存：受入済みAWOP-09-03のTask Read Model、Task／Project／User Schema
- 所有Repository：`awop-control-plane`

## Write Scope

- `prisma/schema.prisma`
- `prisma/models/task-workflow.prisma`
- `prisma/migrations/`内の本Ticket専用Migration
- `src/control-server/persistence/task-comment-repository.ts`と同領域の必要な専用Module
- `tests/unit/`内のTask Comment専用Test
- `tests/integration/`内のTask Comment専用Test

## 目的

TaskとProjectへ結び付くコメントを投稿者・投稿日時付きで安全にAppend／Listできる永続境界を作る。

## 対象

- [x] Project／Task複合Keyで紐付くComment TableとMigrationを追加し、投稿者を既存Userへ結び付ける
- [x] Server所有のIDと日時を付けてCommentをAppendし、Task内の確定した順序でListするRepositoryを作る
- [x] Project ContextとTask IDの一致、Task存在、本文の空白・長さ制限をServer側で検証する
- [x] 保存・取得失敗は内部SQL・Path・秘密値を露出しない安定Errorにする

## 対象外

- HTTP Route、Browser UI、コメントの編集・削除・添付・通知
- Task状態やHuman Gate判断をCommentから変更する処理

## 受け入れ条件

- [x] 指定したTaskが別Projectに属する場合はCommentを返さず、Appendもできない
- [x] 再取得後も本文・投稿者・投稿日時が保持され、同時投稿を含め順序が安定する
- [x] 空白だけ・長すぎる本文は永続化前に拒否され、失敗時に部分レコードを残さない
- [x] Task Version・状態・Workflow関連RecordをComment追加で更新しない

## 検証

- [x] MigrationとGenerated Clientの整合、Freshな専用Test DBで実DB Integrationを非Skip実行
- [x] Project越境、存在しないTask、空白・長文、同時Append、保存失敗時に部分Recordが残らないことの否定系Test
- [x] 対象Typecheck・Lint・Test・`git diff --check`

## 実装メモ

本文はPlain Textで、trim後1〜4000文字とする。既存Request Conversationとは可視範囲・業務意味が異なるためTableを共有しない。Comment IDや作成日時はClient入力を信用しない。

## 実行状況

- Attempt 1は固定Worker Hostの`local-test-db`接続元が未設定のため、Codex実行前に停止した。`_collect`済み。実装差分はない。
- Attempt 2は`none`プロファイルで再割当したが、Session起動時のHostと現在のBranchでreasoning modelが異なり、routing metadata検査でCodex実行前に停止した。worker-1 Hostだけを現在のBranchのBuildで再起動し、同じattemptを実行・回収した。Outcomeは`partial`。
- Coordinatorが専用`awop_test`をFresh resetし、本TicketのMigration適用と実DB Integration Test 2件成功・skip 0件を確認した。
- Attempt 3でTask不存在の取得境界と否定系Testを補い、未使用の互換Export／外部Transaction Factoryを除去した。Coordinatorが変更後の実DB Integration Test 2件成功・skip 0件を再確認した。Ticketは`IN_PROGRESS`を維持する。
- Attempt 4のcompleted Reportを回収した。Coordinatorは最終差分、Write Scope、対象AC、Migration／Generated Client、専用Test DBの非Skip結果、対象Typecheck・Lint・Test、`git diff --check`を確認した。
