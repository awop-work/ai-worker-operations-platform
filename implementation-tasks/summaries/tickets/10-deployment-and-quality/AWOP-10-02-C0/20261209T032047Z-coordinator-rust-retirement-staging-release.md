# AWOP-10-02-C0 旧TypeScript撤去とRust版のStaging反映

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `spec`
- Updated At: 2026-12-09T03:20:47Z

## 実行結果

| リポジトリ | 取り込み先 | 取り込みコミット |
| --- | --- | --- |
| Protocol | `main` | `5c16a584620ab925389f423c0543a968c4233fac` [PR #25](https://github.com/awop-work/awop-protocol/pull/25) |
| 中央 | `main` | `03311bdb2e9ff1448bf21797e6f99ffef0d361a4` [PR #269](https://github.com/awop-work/ai-worker-operations-platform/pull/269) |
| Runner | `main` | `9493804fc218cf3b1e61a86e9d2beb75ddbb7c95` [PR #76](https://github.com/awop-work/awop-runner/pull/76) |
| Control Plane | `develop` | `746520c3c33217c98f1af234e45312ec38c6ba12` [PR #184](https://github.com/awop-work/awop-control-plane/pull/184) |

4件の必須CIが成功し、取り込み後のGit treeがそれぞれ成功時の入力と一致した。中央の自動配布は実行Runner待ちだったため、承認済みのMacからのSSH手順でRust Control PlaneをStagingに配布した。公証済みRunner 0.2.8は切替後も既存登録でStagingに接続している。[自動配布の実行状態](https://github.com/awop-work/ai-worker-operations-platform/actions/runs/48219284133) [Runnerの公証と導入](../../05-local-runner/AWOP-05-10-C0/20261209T030837Z-coordinator-runner-028-staging-release.md)

## 変更Path

- 中央の `deployment/staging/`、`deployment/production/`、`scripts/local/`、`scripts/deployment/`、`tools/awop-ops/`
- Control Plane PR #184の `crates/awop-control-plane/tests/browser_auth_http.rs`、`.github/workflows/ci.yml`、旧TypeScript Runtime・DB試験・CIジョブ
- Protocol PR #25の旧TypeScript比較器、Runner PR #76の旧常駐実装・配布ツール

## 検証

- 中央の配布試験では、旧Node版の切戻し用検査を探していたアサーションを現行Rustの検査入口に合わせた。最終のDeployment Checkが成功した。[中央のCI](https://github.com/awop-work/ai-worker-operations-platform/actions/runs/48209922837)
- Control PlaneのScope停止試験は、先の試験で残ったコマンドの再送期限が過ぎると、そちらを先に受領した。隔離PostgreSQLで同じ失敗を再現し、対象Executionの先行試験コマンドだけを無効化した。再現条件でScope停止試験が成功し、最終の必須CIで実DB・合成初期解析・Scope停止が成功した。[Control PlaneのCI](https://github.com/awop-work/awop-control-plane/actions/runs/48214605851)
- Stagingで事前検査、稼働中の実行とLeaseの排出、配布、受付再開を確認した。稼働版は `746520c3c332` で、直前は `f9c1ecf18dc5`。配布記録は `release-success`、保留・適用Migrationは各0件、サービスは `active`、HTTPSヘルスチェックはHTTP 200だった。
- Protocolの契約CIとRunnerの必須CIが成功した。[ProtocolのCI](https://github.com/awop-work/awop-protocol/actions/runs/48209153575) [RunnerのCI](https://github.com/awop-work/awop-runner/actions/runs/48212637445)

## Findings

- Control Plane #184の成功したCI全体は35分38秒。旧版のCIとは実行条件と試験構成が異なるため、同条件の速度比較は未測定。
- 配布前と配布時の移行計画が一致した。今回の更新は既存のStaging DBを利用した。

## Follow-up

- 同条件のCI所要時間比較はG1の計測項目として記録に残す。
