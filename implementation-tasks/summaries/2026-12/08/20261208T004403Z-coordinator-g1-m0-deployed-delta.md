# G1 配布済み変更とM0の照合

- Worker: `coordinator`
- Attempt: M0以後の製品ソースと配布記録の照合
- Outcome: `partial`
- Execution Repository: `spec`、`control-plane`、`runner`、`web`、`protocol`
- Updated At: 2026-12-08T00:44:03Z

## 実行結果

M0の固定コミットと、実際にStagingへ配布したControl Plane `ecd2b5c7`、Web `68adf446`、Macに導入したRunner 0.2.6のソース `70cb1fa` を照合した。中央の配布入力は `68291e3`。アプリ3種の稼働側依存はProtocol `c0fc610`。

## 変更Path

- specの `docs/migrations/rust/compatibility-matrix.md`

## 検証

- Control Planeは `26d9455..ecd2b5c7` の先祖関係、各マージの内容、旧版の `src/`、`prisma/`、`tests/` を比較した。M0の移行SQL 79件のblobはすべて一致。追加2件はインスタンスバックアップの所有範囲とRunner準備の保存。Stagingで直前に使った旧TS `c19e46d` との比較では、`src/` とTS試験は同じで、旧側と共有するSQLの追加はRunner準備の1件だった。配布 `ecd2b5c7` のtreeはPR #180の成功済みCI入力 `c5d712e` と一致した。[実配布とCI](../../tickets/11-release-plan/AWOP-11-02-R2/20261207T151834Z-coordinator-control-plane-merge-staging.md)
- Runnerは `84ab9b8..70cb1fa` の6件のマージで、旧Runtimeの `src/` のtreeが変化していないことを確認した。旧版の試験8ファイルに起動・境界の呼出し変更があり、配布物はRust常駐本体とSwiftのホスト、TS解析器を持つ。Rustの `Cargo.lock` は `c0fc610`、比較用のNodeパッケージは旧 `11c5bc6`。現行の配布ソースと通常CIを通った `6437c2e` のtreeは一致した。[RunnerソースとCI](../../tickets/09-interface-and-artifacts/AWOP-09-21-C12-D1/20261207T154918Z-coordinator-runner-026-main.md) [実機照合](../../tickets/09-interface-and-artifacts/AWOP-09-21-C12-D1/20261208T002003Z-coordinator-current-staging-cli-notification.md)
- Control Planeの合成初期解析CIはRunner `ac3e22e`（0.2.5）を固定して実行した。0.2.6との間で解析本体・解析fixture・Process I/Oは同じだが、通常起動の利用可否通知が追加された。合成CIの成功と署名済み0.2.6でのStaging結果は別の証拠として扱った。
- Webの `08b9f11..68adf446` は依存2ファイルとStaging通知定義1ファイルで、画面・API Clientを含む `src/` は同じGit tree。旧Staging `4c61fc2` はM0の別系統。Protocolの旧依存 `11c5bc6` と `c0fc610` でWebの公開入口 `browser-api` と `common` のソース差分はなかった。WebのCI、固定依存によるビルド、StagingのHealthを既存記録で確認した。[Webの配布](../../tickets/10-deployment-and-quality/AWOP-10-02/20261207T135529Z-coordinator-web-protocol-staging-release.md) [固定コミットのレビュー](./20261208T004144Z-review-g1-web-protocol-deployed-delta-slot-1-attempt-01.md)
- Protocol #23のFinalizer復旧は生成型と意味検証、局所実DBの再開証拠と対応する。#24の準備通知は旧固定版との契約互換、TypeScript 257件、PR CIが成功し、通常Runnerの局所HTTPSとControl Planeの実DBで検証した。旧Stagingの `80a6048` とRunner 0.2.3では鮮度内の受付通知の保存が1件確認されている。現行 `ecd2b5c7` と0.2.6で同じ通知を個別に観測した記録は未確認。[Protocol #24のCI記録](../../tickets/05-local-runner/AWOP-05-10-R38/20261206T222523Z-coordinator-rust-release-pull-requests.md) [Stagingの受付通知](../../tickets/09-interface-and-artifacts/AWOP-09-21-C14/20261207T023245Z-coordinator-staging-conversation-receipt.md)
- 中央の `68291e3` はRustビルド、manifest照合、移行計画の再検証を含む。通知は成功したが中央Actionsに割当可能なRunnerがなく、実配布はMacから既存SSHで成功した。配布したControl PlaneにはJS実行ファイルと `node_modules` が各0件。既に保存されたアーカイブの再梱包一致を採用し、独立ビルドによる再現性は未確認とした。[配布経路のレビュー](./20261208T004415Z-review-g1-spec-deployed-operations-delta-slot-2-attempt-02.md) [配布物の照合](../../tickets/10-deployment-and-quality/AWOP-10-02/20261207T223344Z-coordinator-current-release-inventory.md)

## Findings

- M0に保存した当初の稼働版Control Plane `cc9e7d0` は `26d9455` の先祖ではない。上記の変更範囲はM0のソース基準以降であり、当初の稼働版との差分はそのまま件数に加えない。
- Webの旧StagingとM0との画面・操作差分は対象別の全照合が残る。M0以後の画面ソース差分は0件だった。
- M0以後の変更を台帳に追加した。記載した既存結果は再実行していない。

## Follow-up

- Stagingでの一般Task限定実行、完了済み操作を繰り返さないFinalizer復旧、実行中のCodex停止と再接続を別に追跡する。
