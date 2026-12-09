# AWOP-09-19-C33-D1 実行Summary

- Worker `coordinator`
- Attempt 手動記録
- Outcome `completed`
- Execution Repository `runner`
- Updated At 2026-12-05T00:42:20Z

## 実行結果

初回解析の受領応答で、スキーマ検証を通った復元世代とMapのRoot版を数値として照合する。復元世代 `2`・`2.0`・`2e0` と、同じ版を表す `3`・`3.0` を等しく扱う。異なる世代、異なる版、別Repository、内容照合値の不一致は引き続き拒否する。[正式Ticket](../../../../09-interface-and-artifacts/tickets/AWOP-09-19-C33-D1-initial-analysis-binding-runner.md)

## 変更Path

- `crates/awop-runner/src/transport/initial_analysis.rs`

## 検証

- `cargo test --locked --offline -j 2 -p awop-runner --lib --bins --quiet` は297件成功、失敗0件、既定の除外3件。Claudeの会話試験と同じ実行で確認した。
- 登録側の変更も含む最終ビルドの `claim_retains_exact_command_bytes_and_rejects_stale_or_unmatched_scope` は1件成功。`git diff --check` 成功。

## Findings

- 旧Runner `84ab9b8` の `src/cancel/remote-cancel-http.ts` はJSONのNumberとして復元世代を比較する。Rustはダイジェスト検査に使う命令本文を書き換えず、スキーマを通った照合対象の数値表記だけを同値として扱う。

## Follow-up

- 署名済み配布版と実Stagingでの受領は未確認。
