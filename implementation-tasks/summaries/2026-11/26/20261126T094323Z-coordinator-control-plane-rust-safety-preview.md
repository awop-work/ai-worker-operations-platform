# Control Plane Rust の安全キュー復旧を含むローカル配布候補

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `partial`
- Execution Repository: `control-plane`
- Updated At: 2026-11-26T09:43:23Z

## 実行結果

契約の再承認、仕様競合の Human Gate、取消と停止結果の Safety Outbox 復旧を含む同一ソースから、macOS arm64 と Linux amd64 の配布候補を生成した。Protocol の固定リビジョンは `529b0604741e0a2aecc2216fad9d601eb772d6`。

## 変更Path

- 配布候補と検証記録を共通基盤の実行領域に保存した。

## 検証

- Rust 1.99.1 の `cargo build --workspace --release --locked --offline` が両環境で成功した。各アーカイブの84ファイルとマニフェストの SHA-256 が一致し、両環境のソースハッシュと97件の操作一覧も一致した。
- Mac では隔離 DB に接続し、Health と認証済みの参照が保守モード中も HTTP 200 を返した。新規解析の受付は保守モード開始後に HTTP 503 となり、SIGTERM で正常に終了した。
- Linux では隔離 DB と79件のマイグレーション履歴が一致し、Health 200 と正常終了を確認した。
- 同じソースの `cargo test --workspace --locked --offline` は135件成功した。

## Findings

- 操作一覧は84件が実装済み、13件が部分対応。配布候補の範囲はこのソースのローカルプレビューに限定する。

## Follow-up

- 部分対応の処理を既存契約と照合する。Staging の systemd・CI 置換と昇格は、中央リポジトリの配布経路と合わせて受け入れる。
