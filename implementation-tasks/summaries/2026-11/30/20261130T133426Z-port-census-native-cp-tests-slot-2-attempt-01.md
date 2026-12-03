# port-census-native-cp-tests 実行Summary

- Task: port-census-native-cp-tests
- Worker: slot-2
- Attempt: 4b1d2821-8cbb-42c9-ba08-f9144860dd18
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T13:34:26.807Z

## 実行結果

固定コミット81a55d6と26d9455をローカルで静的に比較した。RustのCI入口、DB付きHTTPシナリオ、配布バイナリの検査、旧TSテストの入口と既存fixtureの利用箇所を確認した。一方、全テストの一対一対応と全入口の完全性は確認できていないため、未移植の全件一覧としては扱えない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD 81a55d6^{commit} 26d9455^{commit}: 両固定コミットを確認。現在のHEADは3dc0c735であり、以下の根拠はワークツリーではなく81a55d6のGitオブジェクトを参照した。
- git ls-tree、git show、git grep、git diff --name-status: 指定されたローカル読取範囲を静的調査。テスト、DB操作、外部接続は実行していない。

## Findings

- 報告（未検証）: 【観測・Rustの通常入口】81a55d6の.github/workflows/ci.yml:77-80はcargo fmt、cargo clippy --workspace --all-targets --locked --offline、cargo test --workspace --locked --offline、release buildを実行する。通常のcargo testはignore付きケースを実行しない。crates/awop-control-plane/tests/http_contract.rs:32-178はAxum routerへのoneshotでhealth、OPTIONS、conversation error、97操作のinventoryを検査し、project_creation_http.rs:13はDB到達前のCSRF拒否を検査する。これらはHTTPサーバープロセスへの通信ではない。
- 報告（未検証）: 【観測・DB付きRust入口】.github/workflows/ci.yml:100-173は隔離PostgreSQLに既存migrationをawop-db apply-localで適用し、cargo test --workspace --locked --offline --test database_contract --test browser_auth_http --test oauth_http --test runner_session_http --test liveness_database --test project_deletion_http -- --ignored --test-threads=1、およびrestore_databaseと選択したignored lib testを実行する構成である。backup CLIケースには同一majorのpg_dump／pg_restore wrapperと専用DBを用意する。これはCI定義の確認であり、今回の実行成功を意味しない。
- 報告（未検証）: 【観測・同梱シナリオ】crates/awop-control-plane/tests/browser_auth_http.rs:55-232の単一ignored testは、多数のcheck_*関数を順に呼ぶ。Project／receipt、comments、assignment、requests、outbox、map、human gate、lease、invites、conversation、membership、baseline、approval、artifactなどが含まれる。さらにleaseの下でRunner setup、availability、remote cancel、integrated revertなどを呼ぶ（同ファイル:1637、1819-1823）。#[test]の個数だけではこの範囲を把握できない。
- 報告（未検証）: 【観測・テスト属性以外の実行入口】crates/awop-control-plane/src/bin/awop-package-release.rs:36-50はrelease serverを--routesで起動し、出力をpackagerのoperation_inventoryと比較する。CIはpackagerを2回実行しアーカイブを比較する（.github/workflows/ci.yml:82-94）。同packager:72-128の配布内容はserver、awop-db、README、migration、operations.json、manifestであり、テスト用JSONやシナリオはアーカイブにコピーされない。awop-dbのstatus-local／check-local／plan-local等はDB検査・運用コマンドだが、自動テストスイートではない（src/bin/awop-db.rs:11-14、48-90）。
- 報告（未検証）: 【観測・既存fixture】Rustはtests/fixtures/lease_command_variants.jsonをrunner_lease_command.rs:530-531とbrowser_auth_http.rs:1743で、request_conversation_v3.jsonをbrowser_auth_http.rs:2268で、baseline_draft_v1.jsonをbaseline_draft_content.rs:619とbrowser_auth_http.rs:2660、5096、5518で読み込む。既存fixtureはこの範囲で実際に再利用されるが、配布アーカイブ同梱を意味しない。
- 報告（未検証）: 【観測・旧TS入口】26d9455から81a55d6へのtestsとscriptsの差分は、tests/integration/prisma-baseline.test.tsの変更とtests/unit/runner-task-lease-check.test.tsの追加のみ。CIのcritical_database_gatesや手動database_gatesは引き続きTSテストを指定する（.github/workflows/ci.yml:184以降）。例えばtests/integration/awop-06-06-waiting-lease-release.test.ts:1-20はPrismaと旧TSのclaim／queue実装を直接importする。scripts/quality/run-compiled-tests.ts:132はNodeの--testを起動する。調査した入口には、26d9455のTSテストをそのままRustへ向ける共通アダプタは見当たらない。
- 報告（未検証）: 【観測・Rust側で通常CIから漏れる入口】crates/awop-control-plane/tests/artifact_volume_compat.rs:11-16は旧TS実装が用意したprivate artifact volumeを必要とするignored互換テストだが、81a55d6のCIのignored integration test指定には含まれない。lib内のignore付き21ケースのうち、CIの名前指定にないものにはbackup_generation.rs:384、backup_local_test.rs:42、runner_finalizer_automatic_test.rs:93、431、runner_finalizer_queue_test.rs:73、167、358がある。これらはRust側にテストが存在するが、このCI入口では実行されないという意味であり、製品機能が未実装という結論ではない。
- 報告（未検証）: 【提案】旧TSテストをRustの受入証拠に数える前に、各テストのimport対象とRust側のHTTP／DBシナリオを対応付ける。JSON fixtureは上記の実際の読み込み箇所を起点に再利用し、artifact互換ケースは旧実装で生成された専用volumeを別途用意して検証する。
- 報告（未検証）: 【未解決】旧TS全ケースとRustの各assertionの対応、指定範囲にあるすべての補助スクリプト・シナリオの実行経路、配布物実体の内容およびCIの実行結果は未検証。よって個別テストの未移植を網羅的には断定できない。

## Follow-up

- 全件の未移植一覧が必要なら、26d9455のTSテストをケース単位で列挙し、81a55d6のRust assertion・実行条件との対応表を作成する。
- 実行結果が必要なら、隔離された専用PostgreSQL、migration、artifact volumeと必要なローカル依存を用意したうえで、通常・ignored・互換ケースをそれぞれ実行し、成功・失敗・skipを記録する。
