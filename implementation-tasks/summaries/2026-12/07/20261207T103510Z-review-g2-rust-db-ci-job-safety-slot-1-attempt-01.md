# review-g2-rust-db-ci-job-safety 実行Summary

- Task: review-g2-rust-db-ci-job-safety
- Worker: slot-1
- Attempt: ff359e35-ba63-453d-9c89-2cb7138ebe4a
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-07T10:35:10.902Z

## 実行結果

HEAD 3dc0c73554354d78095da29ef63d72f339b6bad8 上の未コミット変更を含む作業ツリーを静的に確認した。CIで選択されない既存のDB試験と、追加実行に必要なfixture分離を確認した。試験実行は禁止されているため、CI全体の成功・失敗は未検証。

## 変更Path

- なし

## 検証

- git rev-parse HEAD; git status --short -- <指定範囲>: 対象のCI、Rustソース、テストに未コミット変更があり、finalizer_ci.sqlとinitial_analysis_demo_http.rsは未追跡。
- 指定されたworkflow、action、Rustソース・テストの静的照合: 読み取りのみ。テスト、DB、Docker、外部サービスへの接続は行っていない。

## Findings

- 報告（未検証）: 【選択漏れ】.github/workflows/ci.yml:158と:183はバックアップの正常系を選択するが、crates/awop-control-plane/src/backup_local_test.rs:48のpostgres_restore_stops_on_archive_or_project_deletion_failureは選択しない。この試験はarchive失敗と削除済みProjectの再生失敗を確認する。実行対象に含める場合、同ファイル:53の共通fixtureは固定IDを投入し、空の復元先と専用artifact directoryを使うため、正常系とは別のsource・target・directoryが必要。
- 報告（未検証）: 【選択漏れと分離】.github/workflows/ci.yml:123のFinalizer選択には、crates/awop-control-plane/src/runner_finalizer_queue_test.rs:21、:479、:624、:752のresume・recovery試験4件が含まれない。いずれもdatabase-finalizer-reclaimを使い、一部はsessionやexecutionをコミットする。選択を追加する場合は、現在のreclaim用DBを直列共有するだけではなく、各ケースを新しいC6 fixtureから分離する必要がある。
- 報告（未検証）: 【選択漏れ】crates/awop-control-plane/src/runner_conversation_delivery.rs:440のinitial_plan_last_slot_wait_releases_generation_shareはignoredのDB試験だが、.github/workflows/ci.yml:195の選択に含まれない。世代ロックを保持したpeerのcommitとrollbackの両方を試す。C1のローカル確認済みケースに未確定のRunner固定入力を仮定する必要はない。
- 報告（未検証）: 【選択範囲と前提】未追跡のcrates/awop-control-plane/tests/initial_analysis_demo_http.rs:79にはfixed_demoとsynthetic_demoがあるが、CIのintegration test選択には含まれない。双方が個別の空のawop_demo DBと新規fixture directoryを要求し、同ファイル:323ではRunner実行ファイルとbundle、fixed側ではcheckoutも要求する。これらを現在のCIに追加することが要件かは未確認であり、Runner入力の値は推定していない。
- 報告（未検証）: 【共有fixtureの依存】.github/workflows/ci.yml:185のbrowser_auth_httpがcrates/awop-control-plane/tests/browser_auth_http.rs:57以降で共通のユーザー、Project、Task等を投入し、同workflow:207でそのDBをrestore・retention・stop用に複製する。crates/awop-control-plane/tests/restore_database.rs:24やsrc/artifact_retention.rs:1049はその状態に依存する。テストの選択や順序を変える場合、migration済みDBだけではこれらのfixtureは成立しない。
- 報告（未検証）: 【観察した入出力】setup-database-integration/action.yml:53はloopback公開のPostgreSQL 16コンテナを作り、workflowはmigration元、credential directory、空DB、backup用作業directoryと同majorのarchive tool wrapperを用意する。OAuth試験はcrates/awop-control-plane/tests/oauth_http.rs:54で外部ネットワークを使わないと明記し、project deletionとbackup試験はローカルartifact volumeやローカルledger socketも使う。固定Runner試験は別途ローカル実行ファイルを起動する。
- 報告（未検証）: 【版の注意】crates/awop-control-plane/tests/fixtures/finalizer_ci.sqlは現在未追跡で、.github/workflows/ci.yml:117が読み込む。CIにこの作業ツリー相当を持ち込む際、ファイルが対象revisionに含まれなければFinalizer試験の前に停止する。

## Follow-up

- 挙げたignored試験をこのCIゲートの必須対象にするか、対象要件・受入条件を確認する。提示された契約には個別の要件文書が指定されていない。
- 選択とfixtureを修正した後、許可された環境で各テストの実行件数、失敗系、専用DB・ディレクトリの分離を検証する。
