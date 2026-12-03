# AWOP-09-19-C11-D2 競合した自動 Finalizer 要求のロールバック

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-11-27T08:13:56Z

## 実行結果

既存と異なる操作 ID を指定した自動 Finalizer 要求を拒否する際、トランザクションのロールバックを待ってから応答する。指示取得はロック中の行を読み飛ばすため、拒否された要求が取得可能な指示を一時的に隠すのを防ぐ。[対象 Ticket](../../../../09-interface-and-artifacts/tickets/AWOP-09-19-C11-D2-control-plane-finalizer.md)

## 変更Path

- `crates/awop-control-plane/src/runner_finalizer_automatic.rs`

## 検証

- 修正前の隔離 PostgreSQL で、競合する要求を拒否した直後、Commit が `PENDING` でも取得が `EMPTY` になることを確認した。同じ試験の再実行では通過したため、一時的な事象だった。
- 修正後の Linux amd64 版で、入力拒否、同時再送、競合する操作 ID の拒否直後の取得、Commit → Push → Draft PR、設定切替の HTTP 試験が通過した。自動3段階の試験は続けて3回再実行し、すべて通過した。
- 固定依存で Rust 通常試験143件、Clippy、整形、差分検査が通過した。
