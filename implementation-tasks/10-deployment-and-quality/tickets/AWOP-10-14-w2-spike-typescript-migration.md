# AWOP-10-14: W2 Spike／TestのTypeScript移行

- 状態：DONE
- 優先度：P1
- 見積もり：2人日
- 種別：開発衛生のFollow-up
- 対応範囲：W2で追加したLocal Runner／Decision Spikeと対象Test
- 依存：AWOP-05-01-P1、AWOP-05-01-P2、AWOP-05-01-P3、AWOP-13-05

## 目的

W2で追加したSpikeと対象TestのJavaScript実行ファイルをTypeScriptへ移行し、型検査・Build・Testを同じ再現可能な手順で実行できる状態にする。製品の実行境界やDatabase Schemaの仕様は変更しない。

## 対象

- `awop-05-01` のP1／P2／P3 SpikeとUnit／Integration Test
- `awop-13-05` concurrency identity SpikeとIntegration Test
- 上記を実行するための最小限のTypeScript設定、Package Script、Spike文書

## 対象外

- `src/` の製品機能、Database Schema、Migration、実行時の安全ポリシーの変更
- W1以前の全Script／Testの一括移行
- 新しいRuntime依存Packageの追加（既存Toolchainで実現できない場合はCoordinatorへ返す）

## 受け入れ条件

- [x] 対象範囲の `.mjs` 実行ファイルとTestを、重複した旧実装なしで `.ts` に移行できる
- [x] `strict` TypeScript検査とNodeの実行経路が再現可能で、対象Unit／Integration Testが成功する
- [x] NodeNextの出力規約と既存のRunner／共有ModuleのImport契約を壊さない
- [x] macOS以外、Dedicated DB未設定などの既存の安全なSkip／Release blocker判定を維持する
- [x] 文書とPackage Scriptが新しい実行手順を指し、生成物をRepositoryへ追加しない

## 検証

- [x] 専用TypeScript設定の型検査またはBuild
- [x] 対象Unit／Integration Test
- [x] `npm run lint` または対象PathのLint
- [x] `npm run check:file-size`
- [x] `git diff --check`

## Coordinator Review

W2のP1／P2／P3およびAWOP-13-05の実差分、Summary、対象Testを確認し、AWOP-10-14を受入した。4つのSpike実装と7つのUnit／Integration Testはstrict NodeNext TypeScriptへ移行され、旧実装`.mjs`は残っていない。P1配下に残る`.mjs`はP4 Resource SpikeがBuild済み`dist/spikes`を利用するための薄いCompatibility Adapterであり、実装の二重化ではない。`build:spikes`、`test:spikes`、P4 Adapter経路、`npm test`、Web／Runner型検査、対象Lint、file-size検査、`git diff --check`をCoordinatorが再実行した。専用DB未設定時の4件Skip、macOS／Credential境界の既存判定、生成物のGit未追跡も確認した。`package-lock.json`の既存230629 bytes警告はfile-size failureではなく、今回の移行による生成物ではない。AWOP-10-14を`DONE`とする。
