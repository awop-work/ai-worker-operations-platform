# review-g2-repository-ownership-test-input-f9c1ecf 実行Summary

- Task: review-g2-repository-ownership-test-input-f9c1ecf
- Worker: slot-2
- Attempt: 7be2230b-8749-400e-9901-9175f0562887
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-08T09:10:10.135Z

## 実行結果

固定コピーの HEAD と tree が指定値に一致することを確認した。Rust の公開登録を外部 GitHub に接続せず成功経路まで試験するには、既存の concrete probe 注入だけでは足りない。最小案は cfg(test) 限定の probe 差し替えを追加し、ライブラリ内の DB テストから公開 Router を呼ぶ方法である。既存の TypeScript DB 試験を Rust の保証とみなさず、必要な条件を移植する。

## 変更Path

- なし

## 検証

- git rev-parse HEAD HEAD^{tree}: HEAD 3b8ce9681b0e376e10e9998071073d170d0bdc92、tree ce546746cb9762a0b8bcbb5063664283bc2466f5。テスト、実装、DB 接続、外部接続は行っていない。

## Findings

- 報告（未検証）: 【要件】requirements/02-project-access.md:42 では正規化 Identity のサービス全体での一意性、登録競争時の一件成功、競合先 Project 情報の非開示を要求する。同:46 は安全条件を満たした unregister 後の別 Project への register を要求する。対象 Ticket implementation-tasks/02-project-access/tickets/AWOP-02-09-service-wide-repository-ownership.md は Audit、履歴保持、失敗時の部分コミット防止も要求する。
- 報告（未検証）: 【観測・公開入口】固定コピーの crates/awop-control-plane/src/browser_runner_settings.rs:65 は /api/projects/{projectId}/settings の POST と DELETE をそれぞれ browser_repository_register.rs、browser_repository_disable.rs に接続する。両者は CSRF、Session、PROJECT_ADMIN と ProjectSettingsManage を確認する。登録は外部確認後、別 Transaction 内で Project をロックし認可を再確認する（browser_repository_register.rs:48、:139）。解除は直列化 Transaction 内で認可し、対象をロックして安全条件を確認する（browser_repository_disable.rs:57、:102）。
- 報告（未検証）: 【観測・所有権と Audit】browser_repository_register.rs:150 は Identity ごとの advisory lock、:169 は ACTIVE Identity の部分一意制約を使い、登録・競合拒否・同一 Project での再登録の Audit を同じ Transaction に書く。browser_repository_disable.rs:21 の安全判定は Task、Execution、Claim、Lease、Command Outbox、Reservation、Runner Binding を参照し、解除または拒否の Audit を同じ Transaction に書く。競合応答は現在 REPOSITORY_ALREADY_REGISTERED、解除の安全拒否は REPOSITORY_OWNERSHIP_SAFETY_REJECTED である。
- 報告（未検証）: 【観測・注入の限界】browser.rs:215 の with_github_repository_probe は concrete GithubRepositoryProbe だけを受け付ける。github_repository_probe.rs:31 の client は HTTPS 専用・proxy 無効、:82 の接続先は [URL omitted] に固定されている。したがって既存の注入点へ通常の loopback HTTP サーバーを渡す方法や、TypeScript の注入可能 fetch をそのまま Rust で使う方法はない。probe 未設定の POST は認証前に unavailable となるため、これだけでは認可の検証にもならない。
- 報告（未検証）: 【提案・最小の外部接続なし入口】github_repository_probe.rs に cfg(test) 限定で固定 BranchSnapshot または明示した ProbeError を返す構成を設け、BrowserState の既存 with_github_repository_probe 経由で渡す。公開 API や本番の環境変数・接続先設定は追加しない。Rust の統合テストからは依存ライブラリの cfg(test) を利用できないため、試験は crates/awop-control-plane/src 内の cfg(test) モジュールに置き、http::browser_router の tower::ServiceExt::oneshot で公開入口を通す。既存 crates/awop-control-plane/tests/browser_auth_http.rs:16 の request、:58 の Session／CSRF fixture と同:115 の専用 PostgreSQL パターンを参考にする。これは提案であり、実装や実行による確認はしていない。
- 報告（未検証）: 【提案・最小データと assertions】専用 DB に現行 restore generation、二つの Project と各 PROJECT_ADMIN、非管理者の Session／membership、整合する CSRF cookie・header を用意する。固定 probe は branch main と 40 桁の a の commit を返す。Project A の [URL omitted] と Project B の git@github.com:owner/repo.git を同時 POST し、201 と 409 が各一件、ACTIVE 行が一件、敗者応答と拒否 Audit に勝者情報がないことを確認する。認証なし・CSRF 不正・非管理者・別 Project を POST／DELETE で拒否し、行と成功 Audit が増えないことも確認する。
- 報告（未検証）: 【提案・移動と失敗】勝者 Repository にまず ALLOWED Runner Binding などの安全条件を一つ置き、DELETE の安全拒否・ACTIVE 維持・拒否 Audit を確認する。条件を解消して DELETE、敗者 Project への POST を行い、旧 DISABLED 行と新 ACTIVE 行、各 Project の解除・登録 Audit を検証する。元 Project への再登録は別ケースで REPOSITORY_REREGISTERED を確認する。Task、Claim、Lease、Reservation、未確認操作の各条件と Audit 書き込み失敗時の rollback、認可失効競合、異なる Identity の Fork も既存保証を置き換えるには追加する。固定 probe の失敗ケースでは登録行と成功 Audit がないことを確認する。
- 報告（未検証）: 【既存の試験範囲】github_repository_probe.rs:302 の Rust unit test は HTTPS／SSH などの正規化と応答の一部検証を持つが、公開登録・解除の DB 結合を保証しない。tests/integration/awop-02-09-repository-ownership/repository-ownership.test.ts:792 は旧実装での同時登録・非開示、:909 は安全拒否と履歴、:1215 と :1252 は旧 settings DELETE／POST と Audit を検証する。POST の旧試験は注入 fetch を使い、外部 GitHub を呼ばない。これらは Rust 入口の成功を示す証拠ではない。
- 報告（未検証）: 【旧 Identity の移行】同 TypeScript 試験:570、:1152 は旧形式 Identity の backfill と衝突時の失敗・部分書き込み防止を検証する。Rust の crates/awop-control-plane/tests/database_contract.rs:94 は一般的な Migration 実行・再試行を試験するが、所有権 Identity 固有の backfill／衝突試験ではない。旧 CI の代替として移行も対象にするなら、同ファイルの隔離 DB パターンを基に旧状態から Migration を適用し、両ケースと active index を検証する必要がある。対象 Migration の実ファイルは今回の指定 read scope 外のため、その再現手順は確定していない。
- 報告（未検証）: 【CI】.github/workflows/ci.yml:113 は通常 Rust テスト、:226 は ignored なライブラリ DB テスト、:309 は ignored な browser_auth_http／database_contract を実行し、:418 は旧 TypeScript ownership 試験を実行する。追加試験の配置に応じて専用 DB と非 skip 実行を確認し、Rust の代替条件が満たされるまで旧試験を撤去しない。

## Follow-up

- 旧 Identity Migration の Rust 代替手順まで確定する場合は、対象 Migration SQL とその直前の Schema／実行 fixture を read scope に追加する。
