# AWOP-04-13-R1 Rust Workflow の要求と結果のファイルチャネル

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-25T08:07:01Z

## 実行結果

Task 専用 Worktree を照合し、`.awop-workflow` 配下の所有者限定ディレクトリに要求と結果を置くチャネルを Runner に反映した。同じ操作で複数チャネルを同時に準備できないようにした。要求と結果の照合に 32 byte の nonce と現行の Workflow バリデータを使う。読み取りサイズを制限し、通常ファイルとしての同一性を読み取り前後に確認する。既知の秘密情報、依頼側から指定された書き込み先や nonce、不一致の Task／Execution を拒否する。

応答が確認済みで所属先を照合できる場合だけ、チャネル配下の要求と結果を取り除く。運用上は、呼び出し元が provider の終了を確認した後にこの処理を行う。

## 変更Path

- `crates/awop-runner/src/workflow/channel.rs`
- `crates/awop-runner/src/workflow/mod.rs`

## 検証

- 固定版 Protocol で `cargo test --locked -p awop-runner --lib workflow` の13件が通過。追加した5件で同じ操作の二重準備、上限超過、別の Execution、シンボリックリンクとハードリンク、要求ファイルや親ディレクトリの置換、所有の失効、秘密情報を含む入出力を確認した。
- ローカルの使い捨てディレクトリで確認し、実 AI CLI や Control Plane には接続していない。

## Findings

- [改訂3の Worker 報告](20261125T080144Z-slot-1-attempt-02.md)は差分が無く差し戻した。上記はその後の Coordinator 実装と検証。
- 通常起動の Workflow dispatcher や実 provider への接続、Git 内容の観測との照合、構造化結果の配送は未完。

## Follow-up

現在の TaskHost に Workflow チャネルを渡し、実行権限、Worktree の測定、終了確認と結果通知が同じ Execution に属することを確認する。
