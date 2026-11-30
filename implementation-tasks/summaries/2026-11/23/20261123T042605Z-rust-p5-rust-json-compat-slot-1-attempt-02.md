# rust-p5-rust-json-compat 実行Summary

- Task: rust-p5-rust-json-compat
- Worker: slot-1
- Attempt: b452dc3c-4931-4366-8d8b-0025e36a66a6
- Outcome: partial
- Execution Repository: protocol
- Updated At: 2026-11-23T04:26:05.732Z

## 実行結果

JSON の解析、出力、破棄を非再帰化し、指定された深さの事例でプロセス終了を防止した。ただし、Node の実行環境に依存する深さの境界は固定値による近似であり、完全な互換性は未達。

## 変更Path

- crates/awop-protocol/src/rules/js_json.rs

## 検証

- node --experimental-strip-types ../../../../dev-agent-platform/runtime/awop/rust-m0-p8psou7j/p1-p6/verify-p5-rust-json-safe.mts .: 成功。既存4事例のUTF-8バイト列が一致し、4000段を受理、8000・16000段をプロセス終了なしで拒否。初回は名前の衝突によるコンパイルエラーがあり、修正後に成功。
- rustfmt +stable --check --edition 2024 crates/awop-protocol/src/rules/js_json.rs: 成功。
- git diff --check: 成功。
- node -e 'for (const n of [6000,6001]) {try {JSON.stringify(JSON.parse("[".repeat(n)+"0"+"]".repeat(n))); console.log(n, "accepted")} catch {console.log(n, "rejected")}}': この環境の Node は6000段と6001段を受理。

## Findings

- 報告（未検証）: Rust 側は出力対象のコンテナ深さを6000段に制限する。これは共有プロトコルの上限ではなく、Node のバージョンや利用可能なスタックに依存する JSON.stringify の失敗境界の保守的な近似。実測した Node は6001段を受理するため、この入力では Rust と不一致が残る。
- 報告（未検証）: 重複キーで上書きされた値は深さ判定の対象に含めない。

## Follow-up

- 深さ境界の完全な互換性に必要な Node 実行条件と、近似境界を許容するかを決定する必要がある。
