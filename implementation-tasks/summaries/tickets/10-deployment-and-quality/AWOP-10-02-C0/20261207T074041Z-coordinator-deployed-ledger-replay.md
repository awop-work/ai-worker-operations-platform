# AWOP-10-02-C0 実行Summary

- Worker: Coordinator
- Attempt: 配布済みSQLからのDB履歴再現と移行の事前検査
- Outcome: partial
- Execution Repository: control-plane、spec
- Updated At: 2026-12-07T07:40:41Z

## 実行結果

Stagingの配布記録に残るControl Plane `80a6048` と現在の統合候補は、適用済みの移行SQL 81件と移行ロックが一致した。配布元のSQLで再現した隔離PostgreSQLを候補の `awop-db` で事前検査し、追加適用が0件であることと、履歴・試験用レコードが変化しないことを確認した。

## 変更Path

- spec `docs/migrations/rust/compatibility-matrix.md`。

## 検証

- `awop-db apply-local` で配布元SQL 81件を適用し、試験用のProject、Task、Runner、Bindingを追加した。候補の `plan-preflight-local` と `plan-local` の出力は一致した。
- 適用済みチェックサムを改変したマニフェストと、検証後に変わった適用計画をそれぞれ拒否した。
- 正しい計画では追加適用0件。`awop-db check-local` は履歴81件の一致を確認した。履歴と試験用レコードの照合値は適用前後で一致した。試験用DBは片付けた。

## Findings

配布済みの正確なソースを使ったローカル再現。現在のStaging VPS上にある履歴とレコードの再取得は未実施。

## Follow-up

配布時に対象Linuxバイナリとマニフェストを確定し、実際のVPSで事前検査の結果を確認する。
