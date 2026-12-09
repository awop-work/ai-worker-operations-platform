# review-g2-restore-coverage-staging-base 実行Summary

- Task: review-g2-restore-coverage-staging-base
- Worker: slot-2
- Attempt: 0eee4e17-8461-4462-9916-0a3673acc5df
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-07T15:37:55.133Z

## 実行結果

公開済み80a6048を基準にすると、復元拒否の必須CI接続は、製品ソースを変更せず、復元試験とCI設定の差分を移す方針で成立する。ecd2b5c7については、対象ファイルに差がないというCoordinatorのGit比較を前提とする。

## 変更Path

- なし

## 検証

- git diff 80a6048 -- crates/awop-control-plane/src/backup_local_test.rs: 作業ツリーとの差分を静的に確認。公開済み試験を共通fixtureに分け、拒否試験と条件付きfixtureを追加している。
- git show 80a6048:.github/workflows/ci.yml: 公開済みCIには専用復元DB、archive wrapper、正常復元試験、およびrust_contractを必須checkへ接続する構成がある。
- git diff --stat 80a6048 ecd2b5c7 -- 対象復元ファイル: ローカルにecd2b5c7のGitオブジェクトがなく失敗。Coordinatorの比較結果を独立に再確認できなかった。
- 試験再実行: 契約に従い未実行。Coordinator記録は3dc0c73上の作業ツリーで実DBステップ45件成功、失敗・skipなしと報告している。GitHub Actionsでの今回の差分の成功は確認していない。

## Findings

- 報告（未検証）: 観察: 別Projectは、backup_local_test.rs:206で別Project IDと既存Backup IDをrestore_databaseへ渡し、Error::Invalid、archive適用コールバックが呼ばれないこと、出力先が生成されないことを要求する。公開済みbackup_local.rs:200ではpayload_read::readの結果がない場合にInvalidを返してから後続処理へ進む。呼出し先内部の検索条件は指定読取範囲外のため、ここでは試験と呼出し側が保証する範囲に限る。
- 報告（未検証）: 観察: archive適用失敗はbackup_local_test.rs:220でData段階のコールバックが一度だけfalseを返す状況を作り、Error::RestoreFailed、対象Artifactがないこと、空の復元先にrestore_generations表がないことを確認する。公開済みbackup_local.rs:241ではstaging作成とData適用の失敗時に後続の検証・削除再適用・Artifact書込みへ進まない。stagingディレクトリ自体が作られないことは要求していない。
- 報告（未検証）: 観察: 削除台帳のケースはbackup_local_test.rs:259で削除済みProjectを含む状態を台帳に結び付け、Data archive適用後、Project削除を拒否するDB triggerを設ける。restore_candidateの呼出しはDatabaseエラーを返し、Artifact本文がなく、復元先の現行generationがarchive由来の値のままであることを確認する。公開済みbackup_local.rs:252ではDB検証後にprojects.replayを実行し、その失敗を伝播するため、Constraints適用、Artifact書込みと後続の世代更新に進まない。これは台帳の読取り自体の障害試験ではなく、削除記録のDB再適用失敗試験である。
- 報告（未検証）: 提案: 80a6048のbackup_local_test.rsに対する差分として、正常系を共有fixtureへ移し、拒否試験・別Project fixture・3つの拒否アサーションを追加する。公開済みCIの正常復元試験の直後に、専用の復元元と復元先を再作成し、別Artifact出力先を使ってignoredの拒否試験を選択する。対象は.github/workflows/ci.ymlとcrates/awop-control-plane/src/backup_local_test.rsの2ファイルに絞れる。既存のrust_contractからcheckへの依存を保つ。
- 報告（未検証）: 未確認: 45件の成功はCoordinatorの過去のローカル実行記録であり、移植後のecd2b5c7やGitHub Actionsの実行結果ではない。既存のCoordinator比較を前提にしても、移植後のCI実行と必須checkの成功確認は残る。

## Follow-up

- 試験とCIの限定差分をecd2b5c7側へ適用した後、必須CIで拒否試験が実際に選択され、成功することを確認する。
