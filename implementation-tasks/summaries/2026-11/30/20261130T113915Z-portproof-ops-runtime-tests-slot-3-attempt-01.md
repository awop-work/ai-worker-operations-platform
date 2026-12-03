# portproof-ops-runtime-tests 実行Summary

- Task: portproof-ops-runtime-tests
- Worker: slot-3
- Attempt: c3da03b3-17e4-4f19-9227-a9720313dddc
- Outcome: partial
- Execution Repository: spec
- Updated At: 2026-11-30T11:39:15.762Z

## 実行結果

指定範囲の静的調査で、中央ツールの主要な操作とRust分岐、残存するTypeScript処理を対応付けた。凍結5745daeaのpackage.jsonとawop-ops入口自体は既にRustを呼んでいる。一方、旧トレーサビリティCLIのソース、配布シェル・workflow、配布済みバイナリは指定読取範囲に含まれないため、旧操作の網羅性、実際の配布caller、配布バイナリの内容を確認できず、調査完了とは判定できない。

## 変更Path

- なし

## 検証

- git show 5745daea:package.json および tools/awop-ops/src/main.rs の静的確認: 凍結時のnpm入口とRustの10サブコマンドを確認。Gitは一時キャッシュ作成の警告を出したが、対象内容は取得できた。
- 指定範囲の scripts、tools、docs/migrations/rust、package.json の静的確認: 実行やテストは行っていない。現行ソースが配布済みバイナリと一致するかは未検証。

## Findings

- 報告（未検証）: 共通入口: 凍結版と現行のpackage.jsonは、local:configure、local:https、local:web、3つのcheck、2つの配布検証をscripts/awop-opsへ渡す。scripts/awop-ops:3-7はcargo runを使い、tools/awop-ops/cargo:4-12はRust 1.99.1を要求する。npm入口だけから配布済みバイナリの直接実行は確認できない。
- 報告（未検証）: 旧ローカル環境設定 scripts/local/setup-local-environment.ts:955 → npm run local:configure → local-configure → tools/awop-ops/src/local/mod.rs:40-49でsetup::configure。旧TSは残存する。利用者はRustツールチェーンを要し、Rust側は設定・HTTPSの協調書き込みにworkspace lockを使う。
- 報告（未検証）: 旧HTTPS設定 scripts/local/configure-local-https.ts:191 → npm run local:https → local-https → local/mod.rs:45-46、local/https.rs:180。旧TSは残存し、Rust版は証明書と鍵の検査にopensslを起動する（local/https.rs:52-53、75-93）。OpenSSLが新たな実行時前提となる。
- 報告（未検証）: 旧Web起動 scripts/local/start-local-web.ts:78 → npm run local:web → local-web → local/mod.rs:37-39、local/https.rs:136-163。Rust分岐は存在し、実際のNext.js起動には引き続きNodeとインストール済みNext.jsを使う。Node依存を理由に未実装とは判定できない。
- 報告（未検証）: 旧decision mapping、open decisions、traceabilityチェック → package.json:16-18の各check → check-decision-mapping、check-open-decisions、check-traceability → tools/awop-ops/src/traceability/mod.rs:107-117のmapping、open、registry各分岐。scripts/awop-ops:4-5はこれらをリポジトリrootで実行する。旧CLI本体は指定範囲外のため、入力・診断・終了コードの差は未確認。
- 報告（未検証）: 旧migration検証 scripts/deployment/run-local-migration-verification.ts:605 → npm run test:deployment:migrations → verify-migrations → probe/mod.rs:225-229、probe/migration.rs:91-134。Rustは専用ローカルDBと確認を扱い、Node上のPrisma CLIを呼ぶ（probe/mod.rs:28-40、82-96、132-139、migration.rs:35-39、66-77）。Node/Prismaを使用する実装であり、未実装ではない。旧版との全失敗分岐の同等性は未照合。
- 報告（未検証）: 旧アプリ互換検証 scripts/deployment/run-local-application-compatibility.ts → npm run test:deployment:compatibility → verify-application → probe/mod.rs:225-229、probe/compatibility.rs:127-181。Rustが旧ソースを用意しNode、コンパイル済みテスト等を起動する。比較に旧Node資産が必要という利用者への前提が残る。
- 報告（未検証）: 切戻し・Backup判定 scripts/deployment/rollback-recovery-policy.ts → recovery-decision／backup-gate → main.rs:22-25、recovery.rs:31-48、69-101。Rust CLIは引数なしでstdinのJSONを読み、前者はaction/reason、後者は真偽値を返す。対象外の配布callerを確認できず、実際の利用経路と旧TSとの全入力差は未確認。
- 報告（未検証）: Control Plane配布物の組立 scripts/deployment/control-plane-rust-release.ts:165-168 → control-plane-rust-release → main.rs:21、release.rs:230-245。RustはStaging／Productionと引数を分岐し、アーカイブの内容・モード・checksum等を検査する（release.rs:69-100）。旧TSも残存するが、対象外の配布workflowから実際にどちらが呼ばれるかは未確認。
- 報告（未検証）: 通知元から配布対象を選択する scripts/deployment/resolve-notified-target.ts:3-22 はTypeScriptで残存し、repository・40桁SHA・指定targetを検査してtargetsを出力する。main.rs:13-32に対応名のRust分岐はない。docs/migrations/rust/2026-11-30-parity/findings.md:55は両配布workflowが直接呼ぶと記録するが、workflow実体は読取範囲外なので独立確認していない。
- 報告（未検証）: local:testはRustテストの後にTSコンパイルとNodeテストを実行し、test:deploymentもTSとNodeを使う（package.json:13、20）。これらは検証用の残存であり、Rustサブコマンドが存在しないことの証拠ではない。
- 報告（未検証）: 現行main.rs:18にはlocal-control-plane、local-db-migrate、local-db-testもあるが、凍結5745daeaのmain.rsには存在しない。これらを凍結時の操作として数えていない。

## Follow-up

- 完全な操作一覧とcallerの検証には、凍結版のimplementation-tasks/13-decisions、deployment/staging、deployment/production、.github/workflows/deploy-staging.ymlおよびdeploy-production.ymlの読取範囲追加が必要。
- 「配布済みRustバイナリ」の実分岐を断定するには、対象配布物の識別情報と、対応する配布物またはそのビルド元を確認できる範囲が必要。
