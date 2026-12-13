# cp-single-task-read 実行Summary

- Task: cp-single-task-read
- Worker: slot-3
- Attempt: 1c7643f6-7f0d-4614-ad5f-94cee9d60158
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-13T04:20:22.693Z

## 実行結果

詳細GETのTask、直接依存、最新競合、Queueの読取を対象チケットに限定しました。一覧との投影一致を確認する実DB回帰テストを追加し、オフラインの検証は成功しました。専用PostgreSQLへの接続に失敗したため、実DB検証は未完了です。

## 変更Path

- crates/awop-control-plane/src/browser_dashboard.rs
- crates/awop-control-plane/src/browser_dashboard_conflict.rs
- crates/awop-control-plane/tests/browser_auth/dashboard_reads.rs
- crates/awop-control-plane/tests/browser_auth_http.rs

## 検証

- cargo test --locked --offline --lib browser_dashboard: 11件成功、0件失敗。PostgreSQL必須の既存2件はignoredで未実行。
- cargo check --workspace --locked --offline --all-targets: 成功。
- cargo clippy --locked --offline --workspace --all-targets -- -D warnings: 成功。
- cargo fmt --all -- --check: 成功。
- git diff --check: 成功。新規テストファイルも別途空白エラーなしと確認。
- cargo test --workspace --locked --offline --test browser_auth_http -- --ignored --exact task_detail_matches_dashboard_in_large_project --list: コンパイル成功。CIのignored対象として新規テスト1件を検出。テスト本体は未実行。
- cargo run --locked --offline --bin awop-db -- apply-local prisma/migrations: 指定された専用DB用の環境変数を設定して実行。移行に失敗し、適用完了を確認できませんでした。
- target/debug/awop-db check-local prisma/migrations: 専用DBへの接続失敗。サンドボックス外での読み取り確認は自動承認で申請が拒否されたため、迂回していません。

## Findings

- 報告（未検証）: 詳細GETは既存のProjectView認可とREPEATABLE READを維持し、対象Taskの取得結果で不在を判定します。直接依存には一覧と同じTaskRow検証を適用し、競合は現世代の更新日時とIDの降順で最新1件を選び、参照先を同一Project内で照合します。
- 報告（未検証）: 追加fixtureのdash-50では、変更対象のSQLは5本から4本に減ります。旧経路の返却行数は存在確認1、Task 100、依存97、現世代競合99、現世代待機98の計395行です。新経路は対象Task 1、直接依存2、最新競合1、Queue 1の計5行です。競合参照先IDは最新競合の同一行に含めます。
- 報告（未検証）: 同fixtureで認証・認可内部とトランザクション制御を除く詳細投影全体のSELECTは15本から14本になります。行数とSQL本数は実装とfixtureからの算出値です。DB内部の走査行数や応答時間は未計測です。Queueは現世代のProject全体をDBで順位付けしてから対象行を返します。
- 報告（未検証）: 新規HTTP回帰テストは100件のTask、依存順、先頭と途中のQueue順位、別世代、別Project、不在、未認証、不正な依存先と競合参照、統合確認を検査します。実DB上のSQL実行と投影一致は未確認です。
- 報告（未検証）: 指定ブランチと開始Headを確認し、担当4ファイルだけを変更しました。ステージ、コミット、pushは行っていません。

## Follow-up

- 指定の専用awop_cp_fixtureへ接続できる環境で、指定済みのCREDENTIALS_DIRECTORYとAWOP_DATABASE_URL_CREDENTIALを設定し、cargo run --locked --offline --bin awop-db -- apply-local prisma/migrations の成功後に cargo test --workspace --locked --offline --test browser_auth_http -- --ignored --exact task_detail_matches_dashboard_in_large_project --test-threads=1 を実行してください。
