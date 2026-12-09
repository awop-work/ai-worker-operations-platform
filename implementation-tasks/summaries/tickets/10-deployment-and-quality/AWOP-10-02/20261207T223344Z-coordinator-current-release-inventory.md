# AWOP-10-02 実行Summary

- Worker: `coordinator`
- Attempt: Staging配布物とRunnerの解析入力の照合
- Outcome: `completed`
- Execution Repository: `spec`、`control-plane`、`runner`、`web`、`protocol`
- Updated At: 2026-12-07T22:33:44Z

## 実行結果

Staging配布記録に対応するControl Plane `ecd2b5c7` のLinux配布物と、Macに導入済みのRunner 0.2.6を読み取った。Control Planeの配布アーカイブではJavaScriptの実行ファイルと `node_modules` は各0件だった。Runnerでは既存のTypeScript解析に使う同梱ファイルが0.2.5と一致した。

## 変更Path

- specの `docs/migrations/rust/compatibility-matrix.md` と `docs/migrations/rust/feature-inventory.md`

## 検証

- Control Planeの配布記録、配布マニフェスト、アーカイブとsystemdユニットから算出した配布ダイジェストを照合した。内容マニフェスト記載の86ファイルすべてがSHA-256で一致した。移行SQL 81件の集合とハッシュおよび `Cargo.lock` のハッシュが配布元と一致した。配布時に稼働プロセスもRust本体と確認済み。[配布記録](../../11-release-plan/AWOP-11-02-R2/20261207T151834Z-coordinator-control-plane-merge-staging.md)
- 旧配布記録の97操作と現行配布物の98操作をメソッド、パス、operation IDで照合した。97件をそのまま保持し、Finalizer復旧の `recoverRunnerFinalizerObservation` が1件加わった。現行配布物のProtocolは `c0fc610`。
- Runner 0.2.5と0.2.6の解析bridge、CodeGraph実装、TypeScriptのパッケージ仕様と実装の4ファイルをSHA-256で照合した。すべて一致し、解析器はTypeScript 6.0.3の既存実装を使用する。[固定Demo・合成Sourceの既存試験](../../11-release-plan/AWOP-11-02-C1/20261207T090353Z-coordinator-c1-pinned-runner-regression.md)
- Web `68adf446` の配布アーカイブでProtocolの依存固定先、公開入口14件の定義と、参照先27ファイルの存在を確認した。公開入口の定義はProtocol `c0fc610` のGitの内容と一致した。

## Follow-up

- Finalizer復旧の実機確認と、Codexが起動してからの停止・再接続はG1で追跡する。 `awop-demo` のGitHub `main` は `9d00a17` で、前回解析した `504a694` とGit treeが一致する。前回の解析結果を再利用する。
