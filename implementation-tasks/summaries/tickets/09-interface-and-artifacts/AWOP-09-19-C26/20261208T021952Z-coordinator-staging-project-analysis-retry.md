# AWOP-09-19-C26 Stagingの初期解析を再検証

- Worker: Coordinator
- Attempt: 手動記録／公証済みRunner 0.2.7で固定Demoを再解析
- Outcome: `completed`
- Execution Repository: `runner`、`control-plane`、`spec`
- Updated At: 2026-12-08T02:19:52Z

## 実行結果

Runner 0.2.7をこのMacに導入し、Staging版Control Plane `ecd2b5c7` の `awop-demo` で初期解析を再実行した。Runnerが新しい割当を1件受領し、対象コミット `504a6944` の下書き1件をStagingに保存した。下書きは18ノード、import 9件、call 7件、未解決呼び出し19件。作成監査1件、確定済みMap 0件。前回の `ANALYSIS_FAILED` は履歴に残り、作業用の予約は消費済み。

0.2.7の取り込み先 `5375901` のGit treeは、Runner PR #75で成功したCIの入力と一致する。GitHubの公証ジョブは署名設定不足で停止した。このMacの既存Developer IDと公証設定を使い、検証済みビルドのAppを署名・Apple公証した。 [Runner PR #75](https://github.com/awop-work/awop-runner/pull/75) · [リンク先のCI](https://github.com/awop-work/awop-runner/actions/runs/47963948106) · [GitHubの公証ジョブ](https://github.com/awop-work/awop-runner/actions/runs/47966040973)

## 変更Path

- runner: `crates/awop-runner/src/analysis/handler.rs`、`crates/awop-runner/src/runtime/initial_analysis.rs`、`crates/awop-runner/Cargo.toml`、`Cargo.lock`、`package.json`、`package-lock.json`。
- spec: `docs/migrations/rust/compatibility-matrix.md`。

## 検証

- Runner PR #75のRust、既存Unit・Integration、配布物検証が成功。局所の再現と実Demo入力の検証結果を再利用した。 [ローカル検証](./20261208T013038Z-coordinator-project-analysis-static-draft.md)
- 0.2.7のDMGチェックサム、同梱AppのDeveloper ID署名と公証チケットを確認した。既存登録を使って更新し、導入済みのRust実行ファイルが同梱Appの実行ファイルと一致すること、Stagingへ再接続したことを確認した。
- 最初の再予約時は、接続済みだったが現セッションのCodex利用可否が未通知で、割当は0件だった。再予約の一時変更を戻し、標準CLIでCodexの認証済みを確認した後、Stagingに利用可否が届いたことを確認した。
- 旧割当が失敗で確定し、有効なLease・Task・下書きが存在しないことと、現在のRunnerの認可・受付準備を照合した。対象1件の予約状態を一時的に戻し、通常のControl Planeが作った新規割当1件を確認して旧状態を復元した。別の読み取り専用照合で保存結果、作成監査、旧失敗履歴、予約の消費を確認した。

## Findings

Runnerの一般Task向け状態は `PAUSED`、受領意図は `ENABLED`。初期解析は、同じセッションのCLI利用可否とRepositoryへの有効な受付準備を確認したうえで、この構成でも発行・保存できた。

失敗済み初回解析の通常画面に再実行操作はない。新しい画面要件は第2フェーズで扱う。レビューのJev結果ではUIと管理APIの判断は低い確信度の `NO_FIX`、発行条件と自動予約は `UNRESOLVED`。前者の要件確認・検証の助言は閾値未満、発行条件の助言は未生成。実配布ソースの認可を確認し、不足していた現セッションのCodex利用可否をStagingで観測して今回の実行を確認した。要件文書間の明示開始と自動予約の表記差は、後発の要件09の変更 `a86d5402c` を加えて再評価し、`FOLLOW_UP`。要件確認の助言は閾値未満だった。Coordinatorは今回の初期解析復旧と、再実行ボタンの設計を別の作業と判断した。 [再実行経路のレビュー](../../../2026-12/08/20261208T014702Z-review-g1-demo-failed-analysis-retry-slot-1-attempt-01.md)

## Follow-up

保存済み下書きの画面確認は未実施。確定操作は実施していない。固定Demoでは意味提案を起動しないため、実行中のCodexの停止・再接続には、意味提案の開始条件を満たす対象が必要。
