# runner-workflow-stale-review-20261104 実行Summary

- Task: runner-workflow-stale-review-20261104
- Worker: slot-1
- Attempt: 4f5a2fbb-713b-4589-b724-622035b40e40
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-04T01:30:54.747Z

## 実行結果

読み取り専用のレビューでは、結果読み取り中に Session または Generation が変わった場合の実装経路に、通常の durable FAILED として保存される具体的な不具合は見つかりませんでした。一方、実際の Runner Task Ingress から Journal までを通す回帰テストが不足しています。

## 変更Path

- なし

## 検証

- 指定範囲のソース、差分、要件、Ticket、テストを静的確認: 完了。テスト、実ソケット、DB、外部サービスは指示に従い使用していません。
- 対象作業の実行 Summary を確認: 対象作業者は typecheck と対象 Unit Test 82 件の成功を報告しています。本レビューでは再実行していません。実ソケット・DB の検証結果はありません。

## Findings

- 報告（未検証）: [P2] 実 Ingress 経由の stale 読み取り回帰テストがありません。tests/unit/awop-05-06-idempotent-receive-replay.test.ts:96 は dispatcher と Journal を接続しますが、同ファイル:106 で Ingress の変換を再実装しています。このため src/execution/runner-task-ingress.ts:740 の currentness callback、同:443 の EFFECT_REJECTED 変換、同:459 の拒否処理が壊れても、このテストは検出できません。tests/integration/awop-04-13-runner-workflow.test.ts:36 は正常な結果と再送を対象にしています。既存の Ingress テストを拡張し、readResult 待機中に Session または Generation を変更して成功・失敗を解放し、拒否と Journal の UNKNOWN／結果なし／未通知を直接確認することを推奨します。
- 報告（未検証）: 静的に確認した経路: src/runtime/task-workflow-dispatch.ts:53 は読み取りと parse の成功・例外の両方で currentness を再確認し、stale の拒否を返します。現在の不正な結果や読み取り失敗は FAILED、正常な結果は workflow 付きで返ります。
- 報告（未検証）: 実経路では src/execution/runner-task-ingress.ts:743 が Session と Generation を確認し、同:757 が拒否を伝播します。同:443 が EFFECT_REJECTED に変換し、src/journal/operation-journal.ts:462 が UNKNOWN、null、NOT_NOTIFIED を記録します。これはソース上の追跡であり、実行による検証ではありません。
- 報告（未検証）: 保守性と不要コードを対象差分内で確認しました。dispatcher の追加処理は既存の結果判定に局所化されており、今回の変更だけを理由とする分割や削除が必要な旧経路は確認できませんでした。

## Follow-up

- 実 Ingress から Journal までの回帰テストを追加または既存テストへ組み込み、Session と Generation の各変更について読み取り成功・失敗を確認してください。
