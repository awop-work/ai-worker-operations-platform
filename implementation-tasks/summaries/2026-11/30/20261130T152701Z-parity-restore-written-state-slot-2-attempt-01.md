# parity-restore-written-state 実行Summary

- Task: parity-restore-written-state
- Worker: slot-2
- Attempt: e801d95e-1c96-4813-9954-e43666913118
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T15:27:01.592Z

## 実行結果

復元経路と世代検証の一部を照合し、バックアップ後に削除されたArtifactが旧バックアップから復活する経路を確認した。指定旧版の識別情報が提示されておらず、配布物までの全呼出し経路と旧HTTP session・command・claimの全条件は照合を完了していない。

## 変更Path

- なし

## 検証

- 指定されたソース、テスト、要件の読み取りとキーワード検索: 実施。実DB、実S3、テスト実行は行っていない。Control Plane HEADは3dc0c73554354d78095da29ef63d72f339b6bad8、Runner HEADは1699715a3367d5f2b5e7314d115b98911a1da718。両作業ツリーに未コミット変更があり、調査対象にはそれらを含む。

## Findings

- 報告（未検証）: 重大: Artifactを含むバックアップ取得後にそのArtifactを削除し、削除前のバックアップを復元すると、削除済み本文が復元先volumeへ書き戻される。crates/awop-control-plane/src/backup_ledger.rs:27 の外部台帳はProject IDのみを保持し、crates/awop-control-plane/src/backup_projects.rs:55 はProject削除だけを反映する。crates/awop-control-plane/src/backup_local.rs:252 は復元したDBを選択したバックアップ内の削除記録と照合し、同:261では現在も存在するProjectのmanifestを残して本文を書き戻す。バックアップ後の個別Artifact削除を参照する経路はここにない。復元後のHTTP提供可否は未確認だが、本文と削除前のDB状態が復元先に再出現する。requirements/10-deployment-and-quality.md:75,136 は削除記録の再適用を求める。現行テストcrates/awop-control-plane/src/backup_local_test.rs:63 はバックアップ取得時点ですでに削除されたArtifactを用意しており、この時系列を検証していない。提案: バックアップ取得後のArtifact削除を復旧時に確認できる権威ある記録と照合し、DBと本文の復元前に適用する。
- 報告（未検証）: 観測: 旧TypeScript Control Planeはsrc/control-server/backup/backup-restore.ts:314で世代を更新し、同一transaction内でBrowser Session、Runner状態、Execution、Lease、Queue、未完了Commandの失効処理を呼ぶ。Rustのcrates/awop-control-plane/src/backup_local.rs:291は復元の最後にfinish_verified_restoreを呼び、crates/awop-control-plane/src/restore.rs:57でSerializable transaction内に対応する更新を実施する。
- 報告（未検証）: 観測: RustのBrowser Session読取はcrates/awop-control-plane/src/auth_store.rs:42で現在世代を取得し、同:57で状態・世代・期限を評価する。Claim作成はcrates/awop-control-plane/src/claim_reservation.rs:220で現在世代を照合し、同:236,284で接続中Runner SessionとQueue Entryの世代を条件にする。これらは代表経路の確認であり、すべてのHTTP入口や再送経路の検証ではない。
- 報告（未検証）: 観測: Rust Runnerのcrates/awop-runner/src/transport/session.rs:136は登録世代を取得して認証側へ照会し、crates/awop-runner/src/transport/initial_analysis.rs:84はCommand envelopeの世代とSession世代を照合する。Runner全体のrestore関連hookと配布バイナリへの接続は未完了。

## Follow-up

- 比較対象となる旧Control Planeと旧Runnerのcommitまたはタグ、および配布Rustの正確な版を指定する。
- 残るHTTP session・command・claimの入口からDB mutationまでと、Runnerの復旧hookから配布物までの呼出しを照合する。バックアップ後にArtifactを削除して旧バックアップを復元するケースを、専用DBとローカル台帳で検証する。
