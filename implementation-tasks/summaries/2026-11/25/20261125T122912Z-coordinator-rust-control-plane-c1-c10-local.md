# Control Plane Rust 移植 C1〜C10 の単独検証

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-25T12:29:12Z

## 実行結果

- C1。Axum、SQLx、既存の資格情報ファイルによる loopback 起動を追加。固定 Protocol の 97 操作を旧 TypeScript のルートと照合し、ヘルスチェックを移植した。未実装の96操作はローカル候補では HTTP 501。
- C2〜C4。既存 Session Cookie、CSRF、HMAC、期限と復元世代、Request 再承認の Version、Queue 枠と公平性、Lease の残り時間、Controller の排他を実装した。
- C5〜C8。検証結果と保存済み証跡の照合、取消しの順序・再送、CodeGraphSnapshot v1、旧 AES-256-GCM 形式、Backup 保持と取得済みデータの checksum の判定を実装した。
- C9。Safety 系統の設定・排出判定と `awop-db` を追加。既存 Prisma の履歴テーブルと同じ advisory lock で、互換のローカルマイグレーションを実行する。
- C10。固定 Rust 1.99.1 で Linux x86-64 の Release をビルド。ローカル候補をマニフェストとチェックサム付きで梱包した。

## 変更Path

- `Cargo.toml`、`Cargo.lock`、`rust-toolchain.toml`、`crates/awop-control-plane/`、`README.md`、`.gitignore`。
- 基準 Control Plane は `26d9455`。Protocol は `529b0604741e1a0a2aecc2216fad9d601eb772d6`。

## 検証

- Rust の単体・HTTP テスト35件と、隔離 PostgreSQL の専用テスト3件に成功。fmt、Clippy の警告エラー化、差分チェックも成功した。
- PostgreSQL 16 で現行の79マイグレーションを旧 Prisma と Rust の両方で適用し、Rust で構築した DB が旧 Prisma で移行済みと判定された。排他、再実行、失敗履歴、既存セッションを確認した。
- 合成入力で旧 TypeScript の Graph 正例・拒否例と AES-GCM の暗号文・タグが一致。loopback で起動、既存ヘルス応答、未移植操作の拒否、SIGTERM で終了することを確認。
- Linux x86-64 の最終ビルドで2バイナリと操作一覧を確認。梱包を2回実行し、同じ SHA-256 を得た。

## Findings

既存の TypeScript 実装と作業差分を維持した。Rust の HTTP 実装はヘルスのみ。他の移植済み判定は、今後の HTTP／永続化／Worker 接続に使う単独境界。Backup の同時刻の並びは旧順序を渡す設計で、実運用の照会・ソート接続は未了。

## Follow-up

残りの HTTP 操作と永続化の接続、常駐処理、実 Web／Runner、外部サービス、CI と配布切替は未実施。正式な C1〜C10 の受入は後続の統合で行う。
