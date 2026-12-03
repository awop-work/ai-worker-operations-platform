# Rust Control Plane の担当変更と指示送信の原子性

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-11-26T16:33:23Z

## 実行結果

C4 の担当変更について旧版の競合・監査失敗ケースを、Rust の既存 HTTP 回帰テストに追加した。担当の解除と同じ保留指示の送信を並行して試し、どちらか一方だけが成立することを確認する。監査行の書き込みを PostgreSQL で拒否した場合は、担当、Task version、Claim、Lease、予約、Execution、指示、Queue の位置がすべて元の状態に戻ることを照合する。

## 変更Path

- `crates/awop-control-plane/tests/browser_auth_http.rs`

## 検証

- 固定 Protocol のキャッシュを使った Rust テストのオフラインコンパイルと `cargo fmt --all -- --check` が成功した。
- 空の隔離 PostgreSQL へ既存 79 件を適用し、対象の認証付き HTTP テストが 1 件成功、skip 0 件。検証したファイルと作業ツリーへの反映が一致した。
- `git diff --check` が成功した。

## Follow-up

受入範囲は、今回追加した担当変更の競合・ロールバック回帰。C4 全体の受入とは別に扱う。
