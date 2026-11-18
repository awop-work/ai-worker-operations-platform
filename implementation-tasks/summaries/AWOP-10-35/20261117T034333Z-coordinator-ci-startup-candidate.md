# CI用DB起動処理の修正案と局所検証

- Worker: coordinator
- Outcome: candidate verified; not applied
- Execution Repository: control-plane
- Updated At: 2026-11-17T03:43:33Z

## 対象と修正案

- 既存のDB起動Actionは、容量不足のログを検出すると、所有者を確認せず未使用Dockerボリュームの一括削除を要求する。実際のデータ削除は確認されていない。
- 修正案はその分岐と再試行を除き、起動失敗時にログを出して失敗する。正常起動、DB接続先設定、別ステップの検証とジョブ終了時の対象コンテナ削除は変更しない。
- 現行ActionのSHA-256は `bcac15520f87a5f70c9daf598bd47dae871f6154ba151810e3ea8c194b288673`、隔離コピーの修正案は `2ee5a563754265da9c40d32e77a15b0d3749542d8a4c5038a42207e83df0d6b3`。

## 検証

- 対象のTypeScriptテスト案（SHA-256 `0cc2d022a0723415f730911bcbe50802bd1874d0e3b8f405cb95e9c6bbdc6098`）は、Actionから起動シェルを取り出し、正常起動と容量不足を検査する。Docker呼び出しは明示的なシェル関数と偽物の実行ファイルに限定し、GUI起動も無効にした。実Docker、実DB、外部接続や他者データは使用していない。
- 現行Actionでは正常起動が成功し、容量不足テストが未所有ボリュームの一括削除要求を検出して失敗した。修正案では2件成功、失敗・スキップ0件。
- 現行ソースの隔離コピーに修正案とテスト案を加えた状態で、Control Planeテスト用のTypeScript型検査と対象テストのLintが成功した。型検査設定のSHA-256は `503c686392814096b746c7ba1b822705741280153e08f79c9bd8542bca5ceb38`。

## 留保

- これはCoordinatorが作った修正候補の記録であり、実リポジトリには未反映。Hosted CIと実Dockerの障害注入は実施していない。
