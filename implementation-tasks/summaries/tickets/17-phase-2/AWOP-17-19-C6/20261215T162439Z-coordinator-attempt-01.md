# AWOP-17-19-C6 本体改善の確認方法だけを提案するの確認

- Worker: coordinator
- Attempt: 手動確認 01
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-12-15T16:24:39Z

## 実行結果

模擬サーバーと管理者本人の配送設定を使い、通常Runnerで確認方法の受信・提案・返送と通信断後の再送を確認した。 [担当者の検証記録](./20261215T162341Z-slot-1-attempt-01.md)

## 変更Path

`crates/awop-runner/src/` の `conversation/`、`runtime/installed_conversation.rs`、`runtime/installed_conversation/feedback.rs`、`transport/`。

## 検証

模擬CodexとClaude Codeを使うRust試験3件。配送先・版の不一致、顧客情報の混入を拒否し、再送時は保存結果を使った。差分検査と書式検査に成功。

## Findings

実際の登録情報には開発プロジェクトとRunnerの紐付けがない。今回は合成設定で確認し、設定なしでは配送を受けない。

## Follow-up

AWOP-17-19-C9で配送設定の供給、管理者の失効・別の版の拒否、管理画面との結合を確認する。実際の外部サービスや本体修正には接続していない。
