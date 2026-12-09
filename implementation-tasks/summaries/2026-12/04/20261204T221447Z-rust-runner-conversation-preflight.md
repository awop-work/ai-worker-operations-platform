# Runner会話開始前のCLI確認

- Worker: Coordinator
- Attempt: 手動実装・検証
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-04T22:14:47Z

## 実行結果

会話開始前は会話のキャンセル条件をCLI確認へ渡す。状態表示を明示的に要求する場合は、従来どおり5秒で確認を打ち切る。固定の確認引数と出力上限、子プロセスの停止確認を使う。

## 変更Path

- `crates/awop-runner/src/cli_adapters/availability.rs`
- `crates/awop-runner/src/cli_adapters/mod.rs`

## 検証

- Runner `1699715` の現行作業ツリーで `cargo test --locked --offline -j 2 -p awop-runner --lib -- cli_adapters::availability:: cli_adapters::process_io::tests claude_legacy_final_text_passes_the_verified_gate_only_when_safe` は11件成功、失敗0件。ignoredの2件は他の試験から呼ぶ合成の子プロセス入口。
- `--version` が6秒後に正常終了する模擬CLIを使用した。会話前の確認はREADYになり、状態表示用の確認はREADYを返さなかった。終了確認、キャンセル、出力上限の既存テストも通過した。
- `git diff --check` は成功した。

## Findings

- 旧版 `84ab9b8` の `local-cli-adapter.ts` では通常会話は会話が所有するキャンセルを使い、明示的な状態確認の入口だけで独自の5秒制限を使っていた。現行Rustの呼出元を確認し、会話と状態表示が同じCLI確認処理に別々のキャンセル条件を渡すことを確認した。[R5・R7のソース照合](./20261204T171036Z-review-runner-r5-r7-compatibility-batch-slot-1-attempt-02.md)

## Follow-up

- 実CLIを使った配布版の会話は未検証。
