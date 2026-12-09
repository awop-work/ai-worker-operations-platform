# AWOP-09-21-C14 会話配送の再接続と結果再送

- Worker: `coordinator`
- Attempt: 手動記録 `g2-f9c1ecf-regression-batch-v14`
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-12-08T11:15:11Z

## 実行結果

Runnerがオフラインの間はWebからの投稿を1件保存し、命令を発行しなかった。接続後に同じ投稿を送ると、元の投稿を参照する命令が1件作られた。再接続後は旧Sessionおよび異なる復元世代からの結果を拒否し、新Sessionが同じ操作を引き継いだ。正しい結果は一度だけ保存され、同じ結果を再送すると重複と判定された。

## 変更Path

- `crates/awop-control-plane/tests/browser_auth_http.rs`
- `.github/workflows/ci.yml`

## 検証

- `web_conversation_preserves_one_operation_through_runner_reconnect` を専用PostgreSQLで個別に実行し、1件成功、失敗・スキップ0件。
- 対象のRustフォーマット、Clippy、CIのYAML・シェル構文、基準ツリーへのパッチ適用検査が成功。

## Findings

- Control Planeの基準はPR #183のマージツリー `ce546746`。認証済みHTTPと実DBで確認し、既存のRust DB検証に試験を追加する候補に含めた。
- この試験はWebからの会話配送を対象とする。旧C14のCLI往復と初回計画承認の対応は、[先行レビュー](../../../2026-12/08/20261208T104956Z-review-g2-conversation-delivery-legacy-gate-f9c1ecf-slot-2-attempt-01.md)に照らして別途確認する。

## Follow-up

- 残る条件を照合した後、統合候補の必須CIで新規試験が実行されることを確認する。
