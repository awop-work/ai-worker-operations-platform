# review-g2-central-post-migration-coverage 実行Summary

- Task: review-g2-central-post-migration-coverage
- Worker: slot-1
- Attempt: 63abdb71-a446-4746-b398-4cb1af72150b
- Outcome: partial
- Execution Repository: spec
- Updated At: 2026-12-05T03:22:08.752Z

## 実行結果

静的比較では、旧テストの多くが残る一方、現行 Rust の migration probe と deploy 失敗経路を旧テストと同じ操作で検証していない箇所がある。対象は spec の基準 revision 5745daea と HEAD 1b4d7967a89e55a57ed8a07c58ef19822430d8a9 上の未コミット差分。実行結果や現行の実環境 deploy 成功は確認していない。

## 変更Path

- なし

## 検証

- 静的調査: git show 5745daea、git diff 5745daea、rg、対象ファイルの読取: 実施。テスト、Docker、外部サービス、DB は起動していない。

## Findings

- 報告（未検証）: 提案1 — migration／旧 Application compatibility probe のテスト対象を現行 CLI に合わせる。5745daea 由来の scripts/deployment/migration-verification.test.ts:8 は現在も run-local-migration-verification.ts と run-local-application-compatibility.ts の TypeScript 関数・CLIを直接検証する。一方、実際の npm run test:deployment:migrations／compatibility は package.json:21 から scripts/awop-ops の verify-migrations／verify-application に入り、tools/awop-ops/src/probe/mod.rs:225 と同 migration.rs、compatibility.rs が処理する。旧テストの専用 loopback DB・明示 opt-in・正確な確認・入力拒否・secret を含む出力抑制・append-only migration・途中失敗時の停止と cleanup・非 skip の prior Application 書込みは、旧実装への assertion では Rust CLI の証明にならない。probe ディレクトリ内には対応する Rust の #[test] が見当たらない。既存 synthetic fixture／ケースを再利用し、現行 CLI または Rust の適切な境界を検証するのが対象。実 DB の clean／upgrade と旧 Application の書込みは別途実行が必要であり、compatibility.rs:120 の fixed-commit prior TypeScript fixture はそのために意図的に残る consumer である。
- 報告（未検証）: 提案2 — 既存 Rust deploy fixture で、旧 Control Plane の安全停止・記録を同じ操作として確認する。scripts/deployment/clean-deploy.test.ts:476 の通常 fixture は Node artifact を作り、同 :1650、:1704、:1765、:1800、:1824 の rollback、前進 migration、migration 失敗、旧 service 停止失敗、事後確認失敗の詳細 assertion は旧 runtime 向け。現行 Rust fixture は同 :917 にあり、staging の stale plan、drain 拒否、apply 失敗、成功、production の drain 拒否・成功を検証するが、旧テストと同じ prior service 停止失敗、適用後 check 失敗、通常の health 失敗時の互換性別 rollback／停止と、その migration・成功記録の assertion を両環境の Rust artifact で示していない。既存 fixture の実行対象は deployment/staging/remote-deploy.sh と deployment/production/remote-deploy.sh。実行順・記録・切替抑止をこの fixture へ追加するのが最小の検証単位。fixture の ELF と host commands は模擬であり、実際の DB／service／公開 Health の成功を示さない。
- 報告（未検証）: 提案3 — recovery policy の旧 TypeScript テスト consumer を整理する。scripts/deployment/rollback-recovery-policy.test.ts:5 は rollback-recovery-policy.ts の decideRecovery／meetsIncompatibleMigrationBackupGate を直接 import する。現行 Rust の recovery-decision／backup-gate は tools/awop-ops/src/main.rs:24、実装と unit assertion は tools/awop-ops/src/recovery.rs:107、:129 にあり、migration 状態不明、互換性、rollback、forward fix、restore、backup 各要件を直接確認する。CI の .github/workflows/deployment-check.yml:41 は Cargo test を指定するが、既存 TypeScript assertion は Rust CLI の JSON 入出力を通らない。既存ケースを現行 CLI の consumer に移すか、旧 TypeScript を歴史的 fixture と明記して残す判断が必要。両環境の remote-deploy.sh は独自の recovery 処理を持ち、この CLI を呼び出す証拠は調査範囲にないため、CLI unit test を deployed rollback の証明とは扱えない。
- 報告（未検証）: 対応済み／対象外の整理: release configuration は tools/awop-ops/src/release.rs:152、resolver は同 :186 と scripts/deployment/production-workflow.test.ts:48 が両環境を検証する。release packager は scripts/deployment/clean-deploy.test.ts:917 の Rust artifact fixture が呼ぶ。これらは指定に従い既存 proof の列挙にとどめた。Web の Node 実装は意図的な残存であり、scripts/deployment/workflow-runtime-package.test.ts:26 は両環境の Web package を fixture で実行し、awop-runtime.test.ts:10 は両環境の systemd runtime 選択と legacy rollback を検証する。
- 報告（未検証）: workflow と受入の境界: scripts/deployment/production-workflow.test.ts:12、:30 と migration-verification.test.ts:380 以降には workflow や shell 文字列の assertion がある。production-workflow.test.ts:142、:187 は両環境の preflight／過去 release validator の抽出コードを実行する。これらは GitHub Actions 全体の実行や公開結果を示さない。.github/workflows/deployment-check.yml:39–45 は設定確認、Cargo test、deployment test を指定し、両 deploy workflow も設定確認と deployment test を指定するが、現行 snapshot の成否は静的調査だけでは不明。AWOP-10-02 の過去受入記録は PostgreSQL と Staging の当時の成功を記載するが、現行 Rust snapshot や Production の成功証拠ではない。

## Follow-up

- 提案1・2の追加検証後、対象の使い捨て PostgreSQL、明示 opt-in、確認入力、固定 commit とインストール済み Prisma 等の前提を満たす環境で、現行 probe の clean／upgrade／compatibility を実行する。必要な前提は tools/awop-ops/src/probe/migration.rs:7、:90 と compatibility.rs:193 に記載されている。
- 現行 snapshot の CI と実環境結果は今回の権限・静的調査範囲外のため、別途確認する。
