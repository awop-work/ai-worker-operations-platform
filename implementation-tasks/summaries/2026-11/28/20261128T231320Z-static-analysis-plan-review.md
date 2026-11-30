# 多言語静的解析計画の着手前確認

- Worker: Coordinator
- Attempt: 手動確認
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-11-28T23:13:20Z

## 実行結果

静的解析計画（2026-11-22 版、SHA-256 の先頭 `32c2290dd075`）をRust移植計画13章と照合した。S0はG2で受け入れたRelease、Protocolの仕様版、既存TS／JS解析の比較入力を受け取る。実Stagingの受入は保留中。[直近の配布記録](20261128T143849Z-staging-control-plane-redeploy.md)

## 変更Path

本記録のみ。

## 検証

両計画の依存関係を読み合わせ、ProtocolのV1 SchemaとRunnerのTS bridge・既存テストを確認した。文書レビューのため実装テストは未実行。

## Findings

- 静的解析計画4章の図では全言語・形式からS15とS16へ矢印がある。各節の本文ではS15の着手に必要なのはS1・S2、S16の受信側の着手に必要なのはS1。S16の受入時に全言語・形式の代表出力を揃える。
- S1のProtocol配置案にはRustファイルが挙がる。Rust移植計画13章の引渡しではV2を先にJSON Schemaと補足規則に定義し、必要な場合はOpenAPIを更新して、Rust・TypeScript双方へ反映する。現行V1の `schemas/runner/code-graph.schema.json` はversionを1に固定し、追加キーを拒否する。
- S2の配置案は `bridge.mjs`。Runner候補 `1699715` で手書きの入口は `analyzers/typescript/bridge.ts`。現行の `tests/unit/initial-analysis/static-code-graph.test.ts` には別名経由の呼び出しや動的な参照の未解決を照合するケースがある。

## Follow-up

VPSの保守中には、S0の4種類の比較入力と現行テストの対応を整理できる。S0の基準版は実Stagingの受入とG2の完了記録に基づいて確定する。
