# AWOP-10-02-C0 実行Summary

- Worker: Coordinator
- Attempt: 準備通知のDB移行を既存履歴から確認
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-06T20:22:15Z

## 実行結果

Control Plane `7712161` の既存80件を隔離PostgreSQLに適用し、準備通知を含む候補で計画を作った。保留は `20261206010000_runner_request_preparation` の1件だった。計画に沿って適用し、適用後の81件の名前・チェックサムを照合した。

## 変更Path

- 追加の製品変更なし。受け入れ済みの初期解析・依頼会話とRust配布前検査のCLIを同じ検証用の作業ツリーに統合した。

## 検証

- `cargo build --locked --offline -p awop-control-plane --bin awop-db`、`awop-db apply-local`、`plan-local`、`apply-planned-local`、`check-local` が成功した。試験DBと専用ロールは終了時に削除した。

## Findings

- Prepare用の追加列がある候補の前方移行を確認した。検証先はローカルの隔離DBで、実Stagingへの配布は未実施。[会話配送の受入記録](../../09-interface-and-artifacts/AWOP-09-21-C14/20261206T201219Z-coordinator-rust-prepared-conversation.md)

## Follow-up

- 署名済みRunnerの配布候補と整合を取り、Stagingの更新前後で実際の移行履歴と受付を確認する。
