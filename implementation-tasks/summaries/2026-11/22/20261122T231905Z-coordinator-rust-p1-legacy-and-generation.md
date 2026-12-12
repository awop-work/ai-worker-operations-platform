# Rust 移植の旧版比較と生成・検証の追試

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `partial`
- Execution Repository: `spec`
- Updated At: 2026-11-22T23:19:05Z

## 実行結果

固定版 `11c5bc6` の既存テスト5スイートを Worker に割り当てた。TypeScript 6.0.3 のビルドと既存44件の成功を確認し、試験前後で製品リポジトリに差分がないことを照合して受け入れた。 [Worker の実行結果](20261122T231519Z-rust-p1-legacy-verification-slot-1-attempt-01.md)

## 変更Path

- [P1 の調査結果](../../../../research/migrations/rust/contract-probe.md)
- [M0 の互換性台帳](../../../../research/migrations/rust/compatibility-matrix.md)

## 検証

- Next.js 16.3.4 同梱の Webpack で Ajv の CommonJS 出力をブラウザー向けにバンドルした。最小化を無効にした隔離環境で Node.js のグローバルを供給せず、8入力の結果と入力の非変更を確認した。
- Ajv と jsonschema で、参照先の文書をローカル登録した場合は解決でき、未登録の場合は validator の作成に失敗することを確認した。
- typify は文書間参照の直接入力で失敗した。参照を文書内にまとめ、コードが使う `regress` を明示すると、オフラインで型生成・コンパイル・入力の受理と拒否を確認できた。openapi-typescript の出力は同じ入力で再生成差分がなかった。

## Findings

- 元の Schema を正本にし、Rust 生成用の単一文書はカタログから作る方式を候補とした。製品の依存設定、実装、テストは変更していない。
- 配布先は Control Plane が linux/amd64、Runner が darwin/arm64。ローカルの Rust は macOS ターゲットのみで、検証候補の Linux イメージは存在しなかった。

## Follow-up

- M0 の受入に必要な稼働中の CP／Web と導入済み Runner の版、Linux の実ビルド、製品ツールチェーンの固定は未確認。
- P1 の製品側の生成・検証の入口は未実装。全 Schema の適合は P5、製品 Web ビルドの確認は P6 に残る。
