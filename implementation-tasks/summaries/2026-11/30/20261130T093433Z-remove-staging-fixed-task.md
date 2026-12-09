# Stagingの固定タスク専用処理の撤去

2026-11-30、移植対象に含まれない固定タスクの配信と、特定のプロジェクト・リポジトリ・コミットに依存する初回解析の処理を撤去した。

## 反映範囲

- `awop-demo` の `main` から `.awop-c6-r8-worktree` と `task-command-r9.sh` を削除した。GitHubとローカルチェックアウトのツリーは、追加前の `504a6944` と同じ `835363fd`。[awop-demo PR #2](https://github.com/awop-work/awop-demo/pull/2)
- Control Planeの `develop` に `81a55d66` をマージした。固定コマンドの受領・配信・Lease照会、初回解析でデモのコミットを更新する処理、専用設定とテスト、CIの専用ステップと手順書を撤去した。マージ後の全ファイルは追加前の `f72d5ef1` と同じツリー `37f6439d`。開発用チェックアウトに残っていた同じ変更も照合して取り除いた。[Control Plane PR #176](https://github.com/awop-work/awop-control-plane/pull/176)
- 初回解析でRunnerの実行権限を調べる移植元を確認した。`createRunnerProjectScopeAuthorization` は役割ごとの固定権限を参照する。デモ対応で足した旧権限行の `enabled` 条件も取り消し、元のロール・登録・セッション確認に戻した。[移植元の認可処理](https://github.com/awop-work/awop-control-plane/blob/f72d5ef1bf27b66fd9cfae6cb18040c389ea9503/src/control-server/authorization/project-scope-runner.ts#L498-L514)

## 検証

`cargo fmt --all -- --check` と差分の空白検査に合格した。隔離PostgreSQL 16に移行80件を適用し、既存の自動初回解析、Runner登録失効、HTTP経由のタスク状態と結果保存の3試験が成功した。対象3件のスキップは0件。検証後に一時コンテナを削除した。

撤去PRの通常検査、Rust契約検証、実DBの必須検証が成功した。Stagingの自動配布は11月30日10時08分（UTC）に完了した。VPSの稼働プロセスが撤去版 `81a55d66` の実行ファイルを使用していることを照合し、配布ファイル85件のハッシュとHTTP操作97件の定義が一致した。実行ファイルにデモ用設定名、固定スクリプト名、固定コミットの3つの識別子は含まれていなかった。Macの配布用コンテナの削除も確認した。[配布記録](https://github.com/awop-work/ai-worker-operations-platform/actions/runs/46391865468)・[撤去PRのCI](https://github.com/awop-work/awop-control-plane/actions/runs/46390960747)

Stagingと署名済みRunnerを使った通常タスクの受領・実行・結果返送は引き続き未確認。
