# R2-W01 実行Summary

- Worker: coordinator
- Attempt: 手動記録／実装と実機検証の分割・結合確認
- Outcome: partial
- Execution Repository: spec
- Updated At: 2026-12-14T14:17:06Z

## 実行結果

R2-W00の仕様 #287、Protocol #28、Project Access #1、Runner #80 はマージ後に取り込み、各作業ツリーに差分がないことを確認した。R2-W01の対象ブランチは各リポジトリの `phase-2/r2-w01`。実装のPRは次の8件で、マージと配布は行っていない。

- [control-plane #201](https://github.com/awop-work/awop-control-plane/pull/201)（`09914f1b5`）、[runner #81](https://github.com/awop-work/awop-runner/pull/81)（`cc751c4e7`）、[web #67](https://github.com/awop-work/awop-web/pull/67)（`2fb137482`）、[ops #6](https://github.com/awop-work/awop-ops/pull/6)（`61b155d17`）
- [repository-map #3](https://github.com/awop-work/awop-repository-map/pull/3)（`6eb1b85a4`）、[workflow #3](https://github.com/awop-work/awop-workflow/pull/3)（`084fbb4de`）、[project-access #2](https://github.com/awop-work/awop-project-access/pull/2)（`93e7b21a6`）、[protocol #29](https://github.com/awop-work/awop-protocol/pull/29)（`6ed3acdee`）

R2-W00の12件は実装と自動試験の範囲で完了した。R2-W01では実機検証を切り分け、機能間で受け渡すデータと失敗時の動作を確認した。実機を使わずに確かめられる通信断や受領処理の競合は実装側に残した。

## 変更Path

- `implementation-tasks/17-phase-2/tickets/`、`implementation-tasks/17-phase-2/README.md`、`implementation-tasks/PHASE_2.md`、`implementation-tasks/EXECUTION_ORDER.md`、`implementation-tasks/TRACEABILITY.md`
- `detailed-design/api/README.md`、`detailed-design/database/README.md`、`implementation-tasks/summaries/`

## 検証

- [タスク受領の試験記録](../../tickets/17-phase-2/AWOP-17-01/20261214T140849Z-coordinator-attempt-01.md)に専用DBとHTTP、WebとRunnerの組み合わせを記録した。
- Runnerの手動更新では受領が先行する場合と更新が先行する場合、配布情報入力中の受領、状態不明と切替失敗を合成試験で確認した。一時ソケットによる判定と子プロセスの終了後の登録・履歴保持を確認し、導入と更新のダイアログをコンパイルした。
- RunnerのMac上のRust試験は406件成功、7件スキップ。Debian Bookwormを基準にLinux GNU版を両CPUでビルドし、ELFのCPUを照合した。ARM64は隔離コンテナで信頼済みCAによるTLS接続の成功、未知・欠落CAの拒否、受領停止と終了を確認した。AMD64の動作は未確認で、Alpineは今回の保証対象外とした。
- 実行単位143件のID、状態、依存、着手順と工数を照合した。端末や配布物を必要とする6件に元の7人日を移し、親の工数と総計490人日を維持した。
- awop-opsのcheck:traceability、check:decision-mapping、check:open-decisionsは失敗。変更前の仕様 `7a77717ce` と同じ出力で、第1フェーズの工数集計、A-25、B-09などが含まれる。今回の作業で検査基準を変更していない。

## Findings

[実機検証一覧](../../../EXECUTION_ORDER.md#実機検証)に機材、承認と成果を分けた。実機用の合格記録は作成していない。Macの旧版が安全停止を確認できなければ手動更新を中止する。未導入Macの試験は既存アプリの入ったMacでの隔離試験で代替しない。

## Follow-up

署名・公証済みの承認済みDMGと隔離したMacでの起動、更新と登録引き継ぎは未実施。AIとテストの許可先ごとに通信を制限できる実行環境は未接続のため、後続の実装前に方式を確認する。 実機と配布物が必要な判定は各親チケットに残す。再解析の予約、改善提案の操作、運用通知はサーバー実装後に実際の呼び出し元から画面とDBまで照合する。
