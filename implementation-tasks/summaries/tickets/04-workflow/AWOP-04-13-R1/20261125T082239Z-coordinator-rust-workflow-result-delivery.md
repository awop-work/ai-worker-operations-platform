# AWOP-04-13-R1 Rust Workflow の結果保存と通知

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-25T08:22:39Z

## 実行結果

現在の CLI 利用者、Runner Session、Execution と Repository Binding が一致する場合に限り、Task 専用 Worktree のチャネルを準備する。Host が承認した起動引数を使い、旧版の Codex／Claude に対応する相対パスと出力形式を指定する。停止確認ができた工程では、標準出力ではなく、チャネルの nonce と発行済み Workflow に一致する構造化結果を照合する。内容に関する承認は引き続き実行 Host が持つ。

Task ingress は、成功終了でも必要な Workflow が欠落、別 Execution、または秘密情報を含む場合に完了として Journal に保存しない。通知時には、永続記録から再生した Workflow と Host が承認した通知内容の一致を再確認する。

## 変更Path

- `crates/awop-runner/src/workflow/{channel,dispatch,result}.rs`
- `crates/awop-runner/src/execution/ingress.rs`
- `crates/awop-runner/src/transport/{message,task_result}.rs`

## 検証

- 現行の固定 Protocol で Workflow 関連テスト15件が通過。実ファイルを用い、CLI 出力へのなりすましを拒否すること、結果ファイルなしでは完了しないこと、停止未確認で Worktree の結果を採用しないことを確認した。
- 認証済みの合成 Command を ingress と Journal に通し、Workflow 欠落と別 Execution が失敗として再生されること、永続結果と異なる根拠は HTTP メッセージに組み立てられないことを確認した。実 Provider、Control Plane への接続は未実施。

- 実作業ツリーで、固定依存を使った Workspace テスト268件に成功した。手動実行用の3件は除外し、整形チェックと既存差分の空白チェックも通過した。

## Findings

- 旧版では、隔離条件を証明できない場合に通常起動で Task 受領を閉じる。実行能力がある環境での installed Host からの Worktree チャネル接続は未完。構造化結果の検証、永続化と通知のガードは通常の ingress／Result Sender に反映した。

## Follow-up

承認済みの実行能力を持つ Host から Worktree チャネルを呼び出し、同じ Execution の結果と実測による内容の根拠を保存する。
