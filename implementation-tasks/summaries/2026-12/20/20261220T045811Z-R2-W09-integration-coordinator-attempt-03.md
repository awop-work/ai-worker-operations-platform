# R2-W09 改善提案の検証結果と再送の確認

- Worker: Coordinator
- Attempt: 手動記録 03
- Outcome: completed
- Execution Repository: control-plane、spec
- Updated At: 2026-12-20T04:58:11Z

## 実行結果

[前回の結合試験](./20261220T043434Z-R2-W09-integration-coordinator-attempt-02.md)の後、改善提案の結果番号の比較でClippyの警告が出た。[照合処理の修正](./20261220T044820Z-R2-W09-control-plane-integration-slot-1-attempt-01.md)を確認し、専用DBで再試験した。対象は [AWOP-17-18-C7](../../../17-phase-2/tickets/AWOP-17-18-C7.md) で実装した検証履歴。

## 変更Path

awop-control-plane #209 の `a5cbea8546b9` で `crates/awop-control-plane/src/improvement_proposals/results.rs` の比較を修正。awop-workflow `891ec1d67c05` が記録する文字列を、DBの結果番号を10進表記にした文字列と照合する。

## 検証

- `cargo clippy --workspace --all-targets --locked --offline -- -D warnings` と `git diff --check` に合格。警告を抑制する設定は追加していない。
- `cargo test --offline --locked -p awop-control-plane --lib improvement_proposals` で4件成功。通常実行から除外される `database::migration` と `database::adoption_http` は専用のPostgreSQL 16でそれぞれ `--ignored --exact` を付けて実行し、両方成功した。

## Findings

- 別の人の送信と、同じ結果番号で内容を変えた送信は拒否された。本人が同じ結果を再送しても、履歴には失敗と成功が順に1件ずつ残った。
- 結果番号の欠落、数値型、表記の違いはコードで拒否を確認した。これらの入力ごとのHTTP試験は実施していない。

## Follow-up

採用後の計画と受領には試験データを使用した。提案から検証までの一連の操作は[改善提案の統合確認](../../../17-phase-2/tickets/AWOP-17-18.md)で扱う。
