# O1・O2 のローカル実装と G1 切替検証

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `partial`（G1 の実環境での受入は保留）
- Execution Repository: `spec`、`control-plane`
- Updated At: 2026-11-27T12:17:43Z

## 実行結果

中央の環境設定、HTTPS、Web の起動、台帳検査、DB 移行・旧アプリ検証、復旧判定、Rust 配布物の作成・昇格を Rust の CLI に移した。Control Plane の受付停止を旧 TypeScript 版と Rust 版で共有し、配布・切戻し時に受付と DB を検査する。旧版に戻すときは現在の Rust 版で DB 履歴を照合し、Prisma の移行処理を再実行しない。Linux amd64 のローカル候補の SHA-256 は `a28ee35143741a45db69fc7672544ff985d3318338be16250cf6ee9421cbeb60`。作業ツリーから生成した候補で、公開リリースはない。

## 変更Path

- spec: `tools/awop-ops/`、`scripts/awop-ops`、`package.json`、`scripts/local/`、`scripts/deployment/`、`implementation-tasks/13-decisions/README.md`、`deployment/{staging,production}/`、配布関連の GitHub Actions、`docs/dev/`、`docs/migrations/rust/compatibility-matrix.md`。
- control-plane: `crates/awop-control-plane/src/{runtime,http,main}.rs`、`src/bin/awop-db.rs`（同 crate）、`src/control-server/execution-admission.ts`、新規実行を受ける旧 API・バックグラウンド処理、ヘルスチェック。

## 検証

- `npm run local:test` は Rust 3件と TypeScript 24件が成功。3つの台帳検査では、過去の正常な台帳、意図的な不整合、現在の台帳それぞれについて、旧版と新版の標準出力・標準エラー・終了コードが一致した。過去の正常な台帳は AC 23件、Ticket 188件、工数983人日。
- 運用 CLI の PostgreSQL 16 試験では、歴史的な51本から60本への移行と旧アプリの書き込みを検証し、終了後に検証用スキーマが空に戻ることを確認した。
- 固定 Protocol で旧 Control Plane の型検査・Next.js 製品ビルドに成功。Rust ライブラリテストは141件成功、専用環境を要する20件は通常実行から除外。両 Rust crate の整形・Clippy、配布設定・シェル構文・差分を確認した。
- 別の使い捨て DB には現行の79本を適用した。旧版→Rust 版→旧版の各段階で受付停止、残件検査、同じセッションでの参照権限、計9経路の HTTP 応答を照合した。独立した状態データでは、未適用の会話と初期解析の委譲中・受領後に切替を保留し、結果適用・ドラフト保存後に解除できた。[互換行列と計測条件](../../../../research/migrations/rust/compatibility-matrix.md)
- Staging／Production の配布設定検査が成功。配布テスト123件がすべて成功し、未適用の SQL や処理残件がある場合の切戻し保留、履歴が一致した場合の旧版への復帰、旧版への復帰で Prisma の移行を実行しないことを確認した。
- Linux amd64 の固定依存を使い、外部ネットワークなしでビルドした。2回の梱包でアーカイブがバイト一致し、マニフェストの84ファイル、移行79本、操作97件、Protocol と Cargo.lock の対応を確認した。

## Findings

- 現在の台帳は旧版・Rust 版の両方で検査に失敗する。具体的には、A-20 を宣言する Ticket の対応表漏れ、旧検査の対象8件に対する B-09 の追加、P1 の除外件数・工数の差を報告する。台帳の内容をこの移植で変更していない。
- 旧 Control Plane の既設 node_modules にある Protocol は宣言された固定版と異なっていた。型検査・製品ビルド・切替確認には、ローカルの固定コミットからビルドした同一パッケージを使用した。
- ローカル検証の対象はステージング・本番用の配布手順と隔離 DB。正式環境での切替、Web・Runner 全体の混在受入、配布版に対する性能評価は未実施。

## Follow-up

G1 で新旧 Control Plane と Runner の混在4構成を使い、Web 経由の操作、実際の Claim・結果返送・取消し・再接続、署名済み Runner の PAUSED 導入、Staging の切替・切戻しを検証する。配布版との変更照合と計測結果を記録し、受入後に G2 の旧版撤去へ進む。
