# Stagingの配布成功後に未使用の旧版を整理する処理の検証

- Worker: coordinator
- Attempt: 手動記録 01
- Outcome: completed
- Execution Repository: ops
- Updated At: 2026-12-15T07:35:54Z

## 実行結果

[ローカル実装と隔離試験](./20261215T073504Z-R2-W03-staging-retention-slot-1-attempt-01.md)を確認した。Webは導入の成功後、Control Planeは配布元で受領証を照合・保存した後に、今回配布したサービスの旧版を再判定する。整理が失敗しても、警告を表示して配布成功の記録を維持する。実環境への反映や削除は行っていない。

## 変更Path

`awop-ops` の `phase-2/r2-w03`、基点 `f536315e`、確認した差分 `45e4faa4676b`。`deployment/staging/` の `deploy.sh`、`remote-deploy.sh`、`cleanup-releases.sh`、`validate-release.sh`、`README.md` と `tools/awop-ops/tests/staging_retention.rs`。本番、共通検証、GitHub Actionsの設定は変更していない。

## 検証

- `npm run check:deployment` と `npm run test:deployment` が成功し、配布関連の45件が通った。隔離したファイルと模擬SSH・systemdでヘルスチェックから成功記録の確定、受領証、整理の順序を確認した。失敗、切り戻し、受領証不一致、保留、差し替え、マウントや参照不明時の保護を検査した。
- 一時領域でRustの隔離試験を拡張し、サーバーとWebで旧版2件の削除と、2件目の削除失敗を試した。4件すべてで稼働版、直前の成功版、別サービス、配布記録と模擬DBを維持した。途中失敗後の次回は残り1件、その次は0件だった。
- `cleanup-releases.sh` の履歴抽出を7種類の合成記録で確認した。照合できない旧版と失敗・未完了の参照先は残り、日時が不正な場合や処理中の記録がある場合は整理が止まった。
- 通信とホスト共有を切ったLinux amd64コンテナで `flock` と参照確認を試した。競合するロックを取得できず、未使用の状態、開いたファイル、作業場所、リンクを区別できた。サービス一覧は模擬した。イメージに `jq` がないため、履歴照合と削除を含む一連の処理はMacの隔離試験で確認した。
- `bash -n`、`rustfmt --check`、`git diff --check` と新規2ファイルの空白検査で問題はなかった。

## Findings

[調査時点の候補43版](./20261215T071837Z-R2-W02-staging-inventory-coordinator-attempt-01.md)を固定の削除リストには使わない。成功した配布・試行・検証記録と実体、権限、稼働リンクと利用中の参照を照合できない場合は保持する。直前の成功版を保持しても、DBとの互換性や復旧成功を保証するものではない。

## Follow-up

[配布先と専用Runnerの準備](./20261215T072549Z-R2-W02-staging-deployment-coordinator-attempt-01.md)が完了するまで配布を保留する。実際のStagingの権限やsystemdでの動作、削除対象件数は未確認。今回の変更はローカルにとどめた。
