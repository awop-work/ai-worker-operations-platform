# AWOP-05-10-R30 Repository設定のRust回帰試験

- Worker: `coordinator`
- Attempt: 手動記録 `g2-f9c1ecf-regression-batch-v9`
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-12-08T10:20:04Z

## 実行結果

旧 `control-plane@26d9455` の `tests/integration/runner-repository-setup.test.ts` と、Rustの `f9c1ecf` に含まれる通常経路の試験を照合した。Rustの既存試験で不足していたロールバック、競合、拒否時の状態保持を、同じHTTP入口を使う4試験で補った。既存のRust必須DBジョブに専用DBを追加する候補にまとめた。

## 変更Path

- `crates/awop-control-plane/tests/runner_session_http.rs`
- `.github/workflows/ci.yml`

## 検証

- 先行の3試験で、Repository許可の書き込みが失敗したときの両Bindingのロールバック、同時認可と再送、Runner削除・Membership退出・資格情報失効との競合を確認した。実DBのロック待ちを観測してMembership退出と資格情報失効の順序を確定した。
- 追加の1試験で、権限不足、対象の不存在、Repository無効、資格情報の期限切れを拒否し、Context読み取りと失敗時にBindingを変えないことを確認した。先行3試験のコードは変更せず、その結果を使用した。
- 専用PostgreSQLで合計4件成功、失敗・スキップ0件。Rustフォーマット、対象Clippy、CIのYAMLとシェル構文、基準ツリーへのパッチ適用検査が成功。

## Findings

- 旧試験と比較して欠けていたのは試験の証拠だった。既存のRust実装で今回の期待結果をすべて確認できた。 [照合報告](../../../2026-12/08/20261208T101551Z-review-g2-repository-setup-transaction-f9c1ecf-slot-2-attempt-01.md)

## Follow-up

- G2の最終候補の必須CIで新規試験の実行を確認する。旧Repository設定のCIゲートは現行版に残っている。
