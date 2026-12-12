# Rust 移植 M0 の基準確定

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `spec`
- Updated At: 2026-11-22T23:48:27Z

## 実行結果

確認済み VPS の Control Plane と Web は稼働しており、リリース先は Staging の配布成功記録と一致した。別の稼働環境と導入済み Runner はないことをユーザーが確認した。受入対象を Staging と署名済み Runner 配布物の導入に定めた。

Rust／Cargo 1.99.1 を基準に固定した。macOS arm64 で使用した検証用 Cargo.lock を Linux amd64 でも使用し、公式 Debian Bookworm イメージの digest を固定して、オフライン Release ビルドと実行を確認した。両方で8入力の結果が一致した。

## 変更Path

- [基準コミット・稼働版・ツールチェーン](../../../../research/migrations/rust/baseline.json)
- [互換性と検証](../../../../research/migrations/rust/compatibility-matrix.md)
- [P1 の調査](../../../../research/migrations/rust/contract-probe.md)
- [実装上の前提](../../../../requirements/10-deployment-and-quality.md#172-実装上の前提) と [作業規約](../../../../AGENTS.md)

## 検証

- 稼働リリース先とサービス状態を確認し、成功記録の Release ID とローカル Git のソース SHA を照合した。
- Linux 検証では隔離コピーに参照用 Schema が不足していた。macOS で使った同一ファイルを補い、`cargo build --release --locked --offline` と3バイナリの実行に成功した。
- P1 の隔離手順で `check`、`generate`、`verify` が成功。保存した入力とロックからも再実行でき、構造判定と TypeScript の再生成差分を確認した。

## Findings

- 移植対象を Control Plane、Local Runner本体、中央の対象運用Toolingに定めた。初期実装、Web の技術構成、既存の通信契約・永続形式、性能計測に基づく切替判断を維持する。
- 基準 SHA、現行機能の割当、互換境界、受入対象、検証用ツールチェーンを確認し、M0 を受け入れた。

## Follow-up

- P1 の正式な生成・検証の入口は Protocol リポジトリ側の作業に残る。製品ごとの Cargo.lock は、各作業で依存関係を確定する際に作成する。
