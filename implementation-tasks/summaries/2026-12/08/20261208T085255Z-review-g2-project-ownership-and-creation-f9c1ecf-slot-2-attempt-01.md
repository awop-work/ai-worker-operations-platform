# review-g2-project-ownership-and-creation-f9c1ecf 実行Summary

- Task: review-g2-project-ownership-and-creation-f9c1ecf
- Worker: slot-2
- Attempt: e8e14515-21d4-4e6f-8d11-9aebfcb1a65e
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-08T08:52:55.107Z

## 実行結果

指定された固定コピーの HEAD 3b8ce9681b0e376e10e9998071073d170d0bdc92 と tree ce546746cb9762a0b8bcbb5063664283bc2466f5 を確認した。旧所有権8テストとProject作成1テストを照合した結果、Project作成の主要な初期値はRustの必須DBテストで検証されている。一方、所有権の競合、無効化後の履歴、Migration、Repository Audit失敗時の原子性には、旧テストと同じ失敗を検出するRust回帰試験が不足しており、2ファイルをそのまま撤去できる根拠は揃っていない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD HEAD^{tree}: 固定コピーのHEADおよびtreeが指定値と一致。
- 静的照合: 旧2テスト、Rust実装・テスト、CI、対象要件・Ticket: 読み取りのみ。指示に従いテスト・CIの再実行、DB・外部接続は行っていない。

## Findings

- 報告（未検証）: 旧テスト一覧: repository-ownership.test.ts:570 Migrationの正規化とindex、:664 Repository付きProject作成とAudit失敗のrollback、:792 同時登録とalias、:909 安全条件と再登録履歴、:1036 stale generation、:1152 Migration衝突時のrollback、:1215 settings DELETE、:1252 settings POSTのremote branch検証。project-creation-production.test.ts:35 はHTTP経由の初期Project作成。
- 報告（未検証）: CI選択: .github/workflows/ci.yml:418,422 は旧2ファイルをCritical DBゲートに指定。Rustは同:113 のworkspace通常テストと、同:309-310 の既存Migration適用DB上での --test browser_auth_http --ignored を選択する。後者は browser_auth_http.rs:115-116 のテストから同:206 の check_project_creation を呼ぶ。project_creation_http.rs はCSRF拒否の非DBテストで、作成成功やrollbackの証拠ではない。
- 報告（未検証）: 対応済み — Project作成成功: 旧 project-creation-production.test.ts:105-158 の201、応答名・ID、作成者、ACTIVEのPROJECT_ADMIN、STANDARD設定と自動commit/push/draft PRがfalse、CURRENT MapRoot version 0、3 Role、Audit 2件は、Rust tests/browser_auth_http.rs:4743-4849 のHTTP応答およびDBアサーションに対応する。RoleごとのpermissionとAudit内容も追加検証している。
- 報告（未検証）: 回帰試験不足 — 作成時Repository 0件: 旧 project-creation-production.test.ts:131-158 はRepository数0をDBで明示する。Rustの上記作成成功テストには同等の件数アサーションがない。候補は crates/awop-control-plane/tests/browser_auth_http.rs。
- 報告（未検証）: 回帰試験不足 — Project原子性: 旧 repository-ownership.test.ts:664-790 はRepository付き作成の成功時にProject・Membership・MapRoot・Repository各1件と登録Auditを検証し、Repository Audit失敗時にそれらとAuditが全て0件であることを検証する。Rust browser_auth_http.rs:4852-4887 はMAP Audit失敗を注入し、HTTP失敗とProject行0件を検証するが、各子行やRepository Audit失敗を検証しない。現行 browser_project_create.rs:19,22-28,153-191 のHTTP作成はnameのみを受け、Repositoryなしで初期行を同一transactionに書くため、旧内部Repository付き作成と同一入口ではない。現行入口での全初期行rollbackと、旧内部経路の移行要否を分けて確認する必要がある。候補は tests/browser_auth_http.rs。
- 報告（未検証）: 回帰試験不足 — 同一Canonical Identityの同時競合: 旧 repository-ownership.test.ts:792-907 は別Projectから短縮名とSSH aliasを同時登録し、成功1・拒否1、ACTIVE行1、競合拒否Auditの件数・subject・安全なmetadata、別identityのForkが各Projectに登録できること、ACTIVE部分unique indexを確認する。Rust src/github_repository_probe.rs:301-321 はalias正規化を単体で確認し、src/browser_repository_register.rs:134-186 はserializable transaction、identity lock、部分unique conflict処理とAuditを実装するが、これらを並行HTTP・DB操作で検証する対応アサーションは見当たらない。候補は tests/browser_auth_http.rs と src/browser_repository_register.rs。
- 報告（未検証）: 回帰試験不足 — 安全なunregisterと履歴: 旧 repository-ownership.test.ts:909-1034 はactive TaskとRunner Bindingがある間の拒否と元行不変、解除後のDISABLED・version 1、同一Projectへの再登録による旧disabled行と新active行の2行、disabledAt、旧index不在、登録・拒否・unregister・再登録のAudit順序を確認する。Rust src/browser_repository_disable.rs:20-36,98-150 と src/browser_repository_register.rs:155-186 に対応処理はあるが、これらのDB状態とAudit順序を結合検証する対応試験は見当たらない。候補は tests/browser_auth_http.rs。
- 報告（未検証）: 回帰試験不足 — 別Projectへの移行: requirements/02-project-access.md:42-46 および implementation-tasks/02-project-access/tickets/AWOP-02-09-service-wide-repository-ownership.md:44-49 は、競合中の二重所有防止と安全なunregister後の別Projectへのregisterを要求する。旧テストは同一Projectでの再登録を検証しており、別Projectへの移行成功自体は明示していない。Rust側でも移行前後の2 Projectと履歴を通したDBアサーションは見当たらない。候補は tests/browser_auth_http.rs。
- 報告（未検証）: 回帰試験不足 — stale generation: 旧 repository-ownership.test.ts:1036-1150 はregister・unregisterの両方を拒否し、既存行をACTIVE/version 0のまま保ち、新規ACTIVE行がなく、各Projectにgeneration 0の拒否Auditが1件ずつ残ることを確認する。Rustの認証・認可経由で同じDB状態とAuditを検証する所有権試験は見当たらない。候補は tests/browser_auth_http.rs、必要に応じ src/browser_repository_register.rs と src/browser_repository_disable.rs。認証境界が異なるためAuditの挙動差は静的証拠だけでは断定しない。
- 報告（未検証）: 回帰試験不足 — Migration: 旧 repository-ownership.test.ts:570-662 はHTTPS・SSH・git+ssh・gitの既定／非既定portを含む9件のbackfill、正規化後の競合拒否、ACTIVE indexの存在を検証する。同:1152-1210 は正規化衝突時の失敗、2行の元値保持、index保持を検証する。Rust tests/database_contract.rs:94-176 は一般的なMigration適用・失敗履歴を検証するが、この既存データ・衝突条件を再現しない。候補は tests/database_contract.rs。Migrationの継続利用・撤去条件は別途判断が必要。
- 報告（未検証）: 回帰試験不足 — settings DELETE: 旧 repository-ownership.test.ts:1215-1249 は他Repositoryの404、対象の200、DISABLED・version 1・disabledAt・accepted Audit、再DELETEの404、再登録後2行を検証する。Rust src/browser_repository_disable.rs:98-150 に処理はあるが、現行HTTP入口から同じDB・Audit結果を検証する試験は見当たらない。候補は tests/browser_auth_http.rs。
- 報告（未検証）: 回帰試験不足 — settings POSTとremote branch: 旧 repository-ownership.test.ts:1252-1301 はbranch欠落・アクセス不可・障害時のHTTP失敗とRepository／登録Audit 0件、成功時の201、既定branch・commit SHA・ACTIVE・accepted Auditを検証する。Rust src/github_repository_probe.rs:324-343 は応答解析を単体検証するが、probeからHTTP・DB・Auditまでの結合アサーションではない。候補は tests/browser_auth_http.rs と src/github_repository_probe.rs。

## Follow-up

- 旧2ファイルの撤去前に、上記不足条件を現行Rust入口のDB回帰として追加し、必須CIで選択されることを確認する。
- Repository付きProject作成の旧内部経路と過去Migrationの検証を今後も保持する必要があるか、移行の所有者が判断する。
