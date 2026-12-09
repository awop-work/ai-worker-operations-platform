# AWOP-09-21-C3 Rust Runnerの会話CLIのパイプ入力

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `runner`
- Updated At: 2026-12-05T01:14:50Z

## 実行結果

`conversation --command-file` で名前付きパイプを読み取れるようにした。書き込みが始まるまで待ち、分割されたJSONを終端まで読む。通常ファイルと同じデコードと128 KiBの上限を使う。

## 変更Path

- `crates/awop-runner/src/main.rs`

## 検証

- `cargo test --locked --offline -j 2 -p awop-runner --bin awop-runner --no-run` でビルドし、テストバイナリの3件が成功した。ローカルの名前付きパイプを使い、途中のJSONで終了せず、書き込み完了後に全文を返すことを確認した。
- `git diff --check` が成功した。

## Findings

- 旧 `runner@84ab9b8` の `src/runtime/main.ts` はNodeの `readFile` で同じCLI入力を処理する。現行Rustの `--command-json` への引き渡しは従来どおり。
- [Runner上のCLI会話](../../../../09-interface-and-artifacts/tickets/AWOP-09-21-C3-runner-conversation.md)の入力経路で確認した。導入済みの署名済みバイナリは未確認。

## Follow-up

- 次の署名済み配布物で `conversation --command-file` の動作を確認する。
