# review-g2-control-plane-retained-ts-entrypoints-f9c1ecf 実行Summary

- Task: review-g2-control-plane-retained-ts-entrypoints-f9c1ecf
- Worker: slot-2
- Attempt: 0e6c7b6c-590d-4779-a6f6-0d05e31cc893
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-08T17:14:10.296Z

## 実行結果

Control Planeの固定コミット f9c1ecf18dc500fe23b7123113f079dfacf6d70c を読み取り、旧TypeScript本体とPrismaの運用・試験・開発上の起動元を特定した。旧必須DBゲートの差し替えだけでは、手動CI、負荷計測、管理コマンド、旧配布経路が残るため、一括撤去は条件付きである。テスト本体とルートの旧設定ファイルは指定された読取範囲外のため、依存の閉包と削除可能なファイルの完全な一覧は確定できない。

## 変更Path

- なし

## 検証

- git rev-parse --verify 'f9c1ecf^{commit}': f9c1ecf18dc500fe23b7123113f079dfacf6d70c に解決した。Control Planeの調査には git show、git grep、git ls-tree でこのコミットを指定した。
- 指定範囲の静的調査: CI、npm scripts、運用設定と指定された中央文書・運用入口を読み取った。テスト実行、編集、DB・外部サービスへの接続は行っていない。中央リポジトリは固定コミットの指定がないため、提供されたローカル文書の内容として扱った。

## Findings

- 報告（未検証）: 観測・運用: 固定版の package.json の dev、start、build、check はRustを起動・検証する。一方、同版の deployment/staging/systemd/awop-control-plane.service:20 はNodeからNextを直接起動する旧unitとして残る。中央の deployment/staging/systemd/awop-control-plane.service:21 はRustバイナリを優先しつつ、旧Node配布物の起動分岐も持つ。中央の deployment/staging/remote-deploy.sh:579 以降にも旧runtimeや切戻しの分岐があり、旧unitを単独で削除可能と断定できない。中央 docs/migrations/rust/compatibility-matrix.md:183 はG1受入後に旧Control Planeのビルド・配布・切戻し経路を撤去し、WebのTypeScript配布は維持する方針を記録している。
- 報告（未検証）: 観測・PR試験: 固定版 .github/workflows/ci.yml:378 の critical_database_gates は旧21ファイルに加え、結果継続の別ゲートを呼ぶ。.github/workflows/task-workflow-continuity.yml:20 もHuman Gateの旧TS試験を実行する。中央 compatibility-matrix.md:311-315 は21ファイル、結果継続11ケース、Human Gateの対応確認を記録し、G1受入、統合候補の必須Rust DB CI成功、旧チェック名のブランチ保護確認を残条件としている。この報告では同等性を再検証していない。
- 報告（未検証）: 観測・手動試験: .github/workflows/ci.yml:449 の request_intake_database_gate は workflow_dispatch で build:repository と旧TS試験のbootstrapを実行する。同:495 の database_gates は foundation、workflow、product の各手動ジョブで build:database-gates と .github/actions/run-{foundation,workflow,product}-database-gates/action.yml を使う。21ファイルのPRゲート差し替えだけでは、これら手動経路の旧TS本体・Prisma依存は消えない。
- 報告（未検証）: 観測・Prisma: .github/actions/setup-database-integration/action.yml:5,144-165 は既定で prisma migrate deploy と schema diff を実行する。Rust CIは同actionに initialize-with-prisma=false を渡し、awop-db と prisma/migrations を使う。一方、旧CIは既定値を使う。.github/actions/run-database-gate/action.yml:66-67 は scripts/database/reset-test-database.ts のコンパイル結果を起動し、同スクリプトは専用 awop_test と開発DBとの分離を確認して Prisma migrate reset を呼ぶ。
- 報告（未検証）: 観測・開発と管理: package.json:14-33 には旧Next build、Prisma validate/generate、旧DB reset、demo:project:create が残る。scripts/demo/create-demo-project.ts:3-14 はPrisma Clientと src/control-server/demo および persistence を直接使う。中央 docs/dev/release-operations.md:90 はRust版 awop-db create-demo-project-local と旧TS版の両方を対象Release別に案内し、docs/dev/local-postgresql.md:95 と docs/dev/test-database-concurrency.md:10 は旧resetを参照する。旧CLI撤去には、その利用者と文書の移行、および専用テストDBの安全な準備手段が必要である。
- 報告（未検証）: 観測・計測: scripts/load/synthetic-load.ts と synthetic-load-data.ts は旧 src/control-server のAdmission、Scheduler、Artifact契約等を直接importし、database-queue-dispatch-measurement.ts、database-artifact-measurement.ts、authenticated-command-result-measurement.ts なども旧実装を参照する。scripts/load/README.md は任意のローカル・Staging計測と専用DB試験を案内する。中央 compatibility-matrix.md:321 は確認済みCIからの直接呼出しがない一方、G1比較指標による同等計測の確認が残ると記録している。CIで呼ばれないことだけを根拠に計測入口を削除できない。
- 報告（未検証）: 提案・一括候補: 上記利用経路の移行後、package.json の build:web系、build:repository系、旧TS typecheck・test:run・test:demo:acceptance系、build:database-gates、db:validate／db:generate、旧 db:test:reset、demo:project:create と、それら専用の scripts/database、scripts/demo、scripts/quality、旧CI actions、Next・TypeScript・Prisma設定・依存を同じ撤去候補として整理する。各quality scriptは他用途の利用有無を確認してから対象を確定する。旧 src/app/api、src/auth、src/control-server、src/instrumentation.ts と共有コードも、残存利用者の依存閉包を確認した後に対象化する。
- 報告（未検証）: 提案・維持条件: prisma/migrations のSQLとmigration_lock.tomlは撤去対象から除く。固定版 package.json の db:migrate と db:migrate:dev、Rust CI、中央 deployment/staging/remote-deploy.sh:907-1116、tools/awop-ops/src/release.rs:1083-1098 が移行履歴とSQLを利用する。Backup、Restore、削除台帳、Demo作成など必要な管理機能は中央 docs/dev/control-plane-recovery.md と release-operations.md に記載されたRust awop-db経路を維持する。
- 報告（未検証）: 未解決: 指定read_scopeには tests/ およびルートの tsconfig・Next設定の中身が含まれない。したがって手動CI・負荷試験から旧業務コードへの全依存、テスト独自のreset／Demo呼出し、各設定ファイルの他用途参照を確認できず、ファイル単位の安全な一括削除一覧は確定していない。中央の旧Node分岐にもWeb共用部分があるため、Control Plane専用部分の切り分けが必要である。

## Follow-up

- 一括撤去対象を確定するには、固定コミットの tests/ とルートの tsconfig・Next・ESLint設定を読取範囲に追加し、手動CIと負荷試験の依存閉包を確認する。
- G1受入、統合候補の必須Rust DB CI、旧チェック名のブランチ保護、残す手動試験・計測・管理機能の移行結果を確認する。
