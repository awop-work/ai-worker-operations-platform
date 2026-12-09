# BrowserとCLIのRequest会話をWorkflowへ移管

- 担当はCoordinator。実行リポジトリは `control-plane`。結果は `partial`。

## 実行結果

BrowserとCLIからのRequest会話に共通する処理をWorkflowへ移した。

## 検証

再接続時の重複防止と保存済み結果の再取得を確認した。広いBrowserシナリオは初回に失敗し、新しい専用DBでの再実行では通過した。初回の原因は未特定。

[分離計画と実施結果](../../../../docs/superpowers/plans/2026-12-09-control-plane-crate-separation.md)
