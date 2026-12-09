# AWOP-04-13 実行Summary

- Worker: Coordinator
- Attempt: 手動記録／影響レビューの再送比較
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-04T00:46:51Z

## 実行結果

影響レビューの既発行命令を照合する箇所は、従来どおりPostgreSQLのJSONBで比較する。既存のProject・Task・Execution・Sessionなどの一致を満たし、新しい命令から `replanContext` だけを外した値と一致する場合は、旧形式の命令を再利用できる。

## 変更Path

- `crates/awop-control-plane/src/runner_workflow_explore_continuation.rs`

## 検証

- Control Planeの既存 `serde_json` 設定では整数1と小数表記1.0の値比較が不一致になることを確認した。
- ローカルPostgreSQLの合成JSONを使うSELECTで、現行・旧形式それぞれの数値表記違いを受理し、結果内容の変更と `replanContext` の版違いを拒否する4条件を確認した。
- `git diff --check` は成功した。

## Findings

- [Workerの第1試行](./20261204T002841Z-slot-1-attempt-01.md)では、両ノードを含む命令と `replanContext` の局所修正を確認した。公開HTTPの試験が揃っていないため受入を保留した。
- 発行済み行の書換えは行わず、実DBでの比較式により入力表記の同値性を保つ。

## Follow-up

- 認証済みHTTPで評価結果を送信し、発行命令、現行版と旧版の再送、影響・検証スナップショットの保存まで隔離DBで確認する。
