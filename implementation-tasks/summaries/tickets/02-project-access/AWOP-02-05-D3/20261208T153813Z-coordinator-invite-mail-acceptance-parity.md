# 配信した招待と確認コードで受諾

- Task: AWOP-02-05-D3
- Worker: coordinator
- Attempt: 手動記録 `g2-f9c1ecf-regression-batch-v23`
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-08T15:38:13Z

## 実行結果

Rustの招待配信試験に、受信した招待メールと確認コードを使う受諾、再利用の拒否、監査の非開示を追加した。別Projectへの招待発行は拒否した。確認対象は固定した `f9c1ecf` と候補差分。

## 変更Path

- `crates/awop-control-plane/tests/support/invite_delivery.rs`

## 検証

- ローカルPostgreSQLに移行SQLを適用し、既存のループバックメールアダプターで `invite_delivery_preserves_authorization_reissue_and_redaction` を実行した。成功1件、失敗・スキップ0件。Memberは1件だけ有効になり、招待はACCEPTEDに進んだ。存在しない・失効済み・期限切れの確認コード要求では、メール、コード、監査件数が増えなかった。
- Rustのフォーマット、テストビルド、Clippy、候補パッチの適用検査が成功。

## Findings

- 旧試験の配信と受諾をつなぐ検証が不足していた。今回の対象試験で差を埋めた。 [照合報告](../../../2026-12/08/20261208T150953Z-review-g2-invite-final-gate-exactness-slot-1-attempt-01.md)

## Follow-up

- 旧 `awop-invite-production-composition.test.ts` は条件付き撤去候補。G1の受入と統合版の必須Rust DB CI成功を撤去の条件とする。
