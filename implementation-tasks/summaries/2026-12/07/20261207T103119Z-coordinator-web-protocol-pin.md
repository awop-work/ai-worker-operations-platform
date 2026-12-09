# WebのProtocol固定先の更新

- Worker: Coordinator
- Attempt: 登録Webの依存宣言とlockfileの照合
- Outcome: completed
- Execution Repository: web、spec
- Updated At: 2026-12-07T10:31:19Z

## 実行結果

登録WebのProtocol固定先を `a716dbb4` から、Rust Control Plane・Runnerと同じ `c0fc610` に更新した。差分は依存宣言とlockfileの計3行で、先に検証したWeb候補の両ファイルと内容が一致する。

## 変更Path

- web `package.json`、`package-lock.json`。
- spec `docs/migrations/rust/compatibility-matrix.md`。

## 検証

- 現在の登録Web `083ff941dacc` で `git diff --check`、対象差分の照合、JSONのProtocol参照3か所の一致確認が成功した。
- 検証済みWeb候補 `b6fecf20b1d0` とは通知workflowにだけGit差分があり、対象のアプリソースは一致する。既存の型検査、通常84件・UI616件、Production Buildの検証記録を照合した。[先行検証](20261207T024221Z-web-protocol-pin-verification-coordinator.md)

## Findings

Workerによる変更後、共通基盤は有効な完了Reportを取得できなかった。Coordinatorが登録作業ツリーの実差分と検証済み候補を照合した。クリーンなCIでの依存取得、PR、Staging反映は未実施。

## Follow-up

Webの通常CIでlockfileからのインストールとBuildを確認し、Control Plane・Runnerと組み合わせたStagingの契約参照を照合する。
