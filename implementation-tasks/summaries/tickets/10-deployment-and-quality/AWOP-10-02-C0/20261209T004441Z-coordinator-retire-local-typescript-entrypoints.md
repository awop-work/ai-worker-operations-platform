# AWOP-10-02-C0 旧Control Planeのローカル入口を撤去

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `spec`
- Updated At: 2026-12-09T00:44:41Z

## 実行結果

中央候補tree `dee7f9fe779a193b2fe2894613d0a5bf8bf22152` から、旧Control Plane専用のMakeターゲット `setup-legacy`、`db-test-legacy`、`dev-control-plane-legacy` を削除した。ローカルの資料もRustの起動・DB移行・専用DB試験にそろえた。DEMOの資料はRust作成コマンドと固定Demo試験を参照する。

## 変更Path

- `Makefile`、`README.md`、`docs/dev/local-postgresql.md`、`docs/dev/demo-project-reset.md`

## 検証

- `make -n` で `setup`、`dev-control-plane`、`db-migrate`、`db-test`、`verify` の展開結果が従来と同じであることを確認した。削除した3ターゲットは指定できなくなった。
- 基準 `68291e3` から `git diff --cached --check` が成功した。統合候補パッチのSHA-256は `64dc0833e2fea2bc8ff1d39f3fba0c7e26179cea23c0b22719a729d073df766a`。

## Findings

- 既存DBの変更や試験の再実行は行っていない。GitHubとStagingへの候補反映は未実施。

## Follow-up

- Control Plane・Runnerの旧実装を撤去した統合候補と一緒に確認する。
