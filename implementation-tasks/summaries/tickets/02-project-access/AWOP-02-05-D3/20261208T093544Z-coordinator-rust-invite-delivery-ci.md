# AWOP-02-05-D3 実行Summary

- Worker: `coordinator`
- Attempt: 手動記録 `g2-f9c1ecf-regression-batch-v4`
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-12-08T09:35:44Z

## 実行結果

Control Plane `f9c1ecf` のRust HTTP入口と既存のメールアダプターを使い、招待・確認コードの配信を隔離PostgreSQLと模擬メールサーバーで検証した。非管理者の発行を拒否し、DB・監査・配信に副作用がないことを確認した。正常な招待、再発行による旧招待の失効、失効済み・期限切れ・未知の招待の確認コード配信拒否を確認した。確認コードの配信失敗から再発行すると、旧コードが無効になり、新しいコードが使用待ちになる。招待発行の応答にトークンが含まれず、確認コード再発行の応答は送信済みの状態だけを返した。配信失敗の応答に配信元の詳細が含まれず、成功・失敗の監査にもトークンやコードが含まれなかった。

## 変更Path

- `crates/awop-control-plane/tests/browser_auth_http.rs`
- `crates/awop-control-plane/tests/support/invite_delivery.rs`
- `.github/workflows/ci.yml`

## 検証

- 隔離DBにMigrationを適用し、`invite_delivery_preserves_authorization_reissue_and_redaction` の指定実行は1件成功・失敗0・スキップ0。初回の403は専用Fixtureの管理権限行が欠けていたためで、Fixtureを修正して同じ1件を再実行した。
- Rustフォーマット、対象Clippy、CIのYAMLとシェル構文、基準ツリーへのパッチ適用検査を実施した。

## Findings

- 配信先はループバックの模擬サーバーで、実際のメール配信は未検証。既存の受諾・同時受諾試験の結果を使用した。
- 先行9件と今回の2件を、既存のRust必須DBジョブに加える差分にまとめた。候補パッチのSHA-256は `fb21a1bca4355c7fa4a3b7d95d8fffe223e5edc263c0b37349929592a4526d96`。

## Follow-up

- 最終PRでRustの必須DBジョブが成功するまで、旧招待ゲートを維持する。
