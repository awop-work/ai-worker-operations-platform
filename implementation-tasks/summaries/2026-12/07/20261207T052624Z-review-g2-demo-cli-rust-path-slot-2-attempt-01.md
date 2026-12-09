# review-g2-demo-cli-rust-path 実行Summary

- Task: review-g2-demo-cli-rust-path
- Worker: slot-2
- Attempt: 6c14f729-7eee-42b3-abb4-b6e40d5b0070
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-07T05:26:24.098Z

## 実行結果

旧CLIの入口、Rustの既存管理CLI、通常Project作成の試験、およびCI依存を照合した。指定されたRustのstoreファイル2件が存在せず、旧CLIが呼ぶ実装と正式追補も読取範囲外のため、既存Projectへの再実行契約、再利用可能なRust関数、完全な代替可否は確定できない。

## 変更Path

- なし

## 検証

- 指定された資料・ソースの読み取りと検索: 実施。契約上、テスト起動、DB接続、外部接続、ファイル変更は行っていない。

## Findings

- 報告（未検証）: 【観測】旧CLIはAWOP_DEMO_DATABASE_URL、AWOP_DEMO_OWNER_USER_ID、AWOP_DEMO_PROJECT_NAMEを必須とし、後者2つをtrimする。DB URLはPostgreSQL、localhost／127.0.0.1／::1、DB名awop_demoまたはawop_testに限定する。既存Userとcurrent restore generationがなければ失敗し、成功時はProject IDを標準出力に1行出す。[scripts/demo/create-demo-project.ts:16]([local path omitted] [scripts/demo/create-demo-project.ts:40]([local path omitted]
- 報告（未検証）: 【観測】CLIは既存監査appendとProject repositoryを組み立て、監査ID、generation、入力digestまたは代替SHA-256 digestを渡す。トランザクション内の実際の監査内容や、既存Projectに対するcreateの挙動は委譲先が範囲外のため確定できない。[scripts/demo/create-demo-project.ts:57]([local path omitted]
- 報告（未検証）: 【観測】旧統合フローはCLIの出力IDを使用し、DEMOの自動commit／push／draft PRをすべてON、別の通常ProjectをSTANDARDかつすべてOFFと検証する。管理者MembershipとMap Version 0、確認後の0→1、および別Projectへの非混入も検証する。[tests/integration/awop-11-02-c1/demo-initial-analysis-flow.ts:260]([local path omitted] [tests/integration/awop-11-02-c1/demo-initial-analysis-flow.ts:304]([local path omitted] [tests/integration/awop-11-02-c1/demo-initial-analysis-flow.ts:437]([local path omitted] [tests/integration/awop-11-02-c1/demo-initial-analysis-flow.ts:562]([local path omitted]
- 報告（未検証）: 【観測】RustのHTTP試験は通常Project作成でSTANDARD・自動化3設定OFF、管理者Membership、Map Version 0、監査2件を検証する。したがって通常作成はこれらの初期状態が目的なら候補だが、DEMO・3設定ONの同等性はこの試験からは成立しない。[crates/awop-control-plane/tests/browser_auth_http.rs:3962]([local path omitted]
- 報告（未検証）: 【観測】既存awop-dbの公開コマンド一覧にはProject作成がなく、移行、drain確認、バックアップ・復元等を扱う。現状の管理CLIを旧作成CLIの直接代替とは判断できない。[crates/awop-control-plane/src/bin/awop-db.rs:11]([local path omitted]
- 報告（未検証）: 【提案】DEMO作成契約を残す場合は、旧入口のローカルDB制限と入力・出力を維持し、Rustの通常Project作成処理を共通利用できるか確認した上で、DEMO設定を同じ原子的な作成処理へ接続する案を検討する。具体的な関数は指定storeが存在せず、代替ソースも範囲外のため特定できない。
- 報告（未検証）: 【提案】専用の隔離PostgreSQLで、新規作成・既存Projectへの再実行・監査失敗時のロールバック・current generationの欠落や競合・DB URL拒否・出力形式・DEMO設定を検証する。固定Sourceの正式受入と合成Source回帰は区別する。現行CIは旧demoツールのビルドと合成回帰に依存し、Rustのbrowser_auth_httpも隔離DBで実行する。[.github/workflows/ci.yml:180]([local path omitted] [.github/workflows/ci.yml:246]([local path omitted] [AWOP-11-02-C1-local-demo-initial-analysis.md:60]([local path omitted]

## Follow-up

- 既存Projectと再実行の契約を確定するため、旧実装のsrc/control-server/demo/demo-project-creation.ts、src/control-server/persistence/project-repository.tsと関連試験、および正式追補implementation-tasks/11-release-plan/tickets/AWOP-11-02-R2-demo-creation-and-acceptance.mdの読取範囲追加が必要。
- Rust側の具体的な再利用関数と通常API・設定変更の代替条件を確定するため、指定された不存在のcrates/awop-control-plane/src/project_store.rsおよびbrowser_admin_store.rsに代わり、少なくともcrates/awop-control-plane/src/browser_project_create.rsとbrowser_project_settings.rsの読取範囲追加が必要。
