# review-g2-control-plane-legacy-scope 実行Summary

- Task: review-g2-control-plane-legacy-scope
- Worker: slot-1
- Attempt: 6716ab3a-e29a-4110-a880-17b9a187add5
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-07T01:54:28.395Z

## 実行結果

読み取り専用で主要な入口と撤去候補を特定した。旧TS検証とRust検証のケース単位の対応は未完了のため、撤去可能な検証の確定には追加照合が必要。旧版の物理撤去はG1受入後に行う。

## 変更Path

- なし

## 検証

- git status --short; git rev-parse HEAD; git diff --name-only; git diff --cached --name-only: HEADは3dc0c73554354d78095da29ef63d72f339b6bad8。多数の未コミット変更と未追跡Rustファイルを確認。Gitは一時キャッシュを作れない警告を出したが、状態とHEADは取得できた。
- 対象ファイルの静的調査: package.json、README、CI、配布設定、Rust migration参照、要件を確認。テスト実行、外部接続、サービス操作は行っていない。

## Findings

- 報告（未検証）: 観測・状態: 以下の現行記述は作業ツリーの観測であり、HEADに確定済みの状態ではない。特にpackage.json、README.md、.github/workflows/ci.yml、.github/workflows/task-workflow-continuity.yml、.github/actions/setup-database-integration/action.yml、および多数のRust実装・テストに進行中の変更がある。
- 報告（未検証）: 観測・配布: deployment/staging/systemd/awop-control-plane.service:20は現在もnodeからNext.jsを起動する旧入口。README.md:139とcrates/awop-control-plane/src/bin/awop-package-release.rs:36はRustサーバー、awop-db、migrationを含む新配布物を記述・生成する。配布設定と新アーカイブの切替は別途照合が必要。awop-web.serviceは別製品のWeb入口であり、Control Planeの旧TS撤去対象と決めつけない。
- 報告（未検証）: 観測・ローカル: 作業ツリーのpackage.jsonのdev、start、build、check、test、lint、typecheckはRustを指す。一方HEADのpackage.jsonではdev/startがNext.js、build/check/testがTS処理。作業ツリーでもREADME.md:76-78にPrisma生成・migrationとNext devの直接起動が残る。package.jsonのbuild:web、build:repository系、typecheck:run系、test:run系、demo:project:create、test:demo:acceptance、db:test:reset、品質チェックおよびbuild:database-gatesは旧TSビルド・検証・補助処理への有効な明示入口。
- 報告（未検証）: 観測・旧業務処理: README.md:11-15に示すsrc/app/api、src/auth、src/control-server、src/instrumentation.ts、src/sharedは旧Next.js API、認証、Workflow／Queue／Artifact／Audit、compositionと内部共通処理の候補。scripts/demo/create-demo-project.tsは旧Prisma repositoryとdemo業務処理を直接importする。scripts/database/reset-test-database.ts、scripts/quality配下は旧検証やビルドを支えるため参照元と合わせて扱う。scripts/loadは測定用途であり、一括削除を前提にせず個別の利用と置換を確認する。
- 報告（未検証）: 観測・CI: .github/workflows/ci.ymlの作業ツリーではcheckがRust contract成功に依存するが、PR時のcritical_database_gatesは旧TS統合テストとPrisma初期化を実行する。workflow_dispatch時にはrequest_intake_database_gateおよびfoundation/workflow/productのdatabase_gatesも旧TSを実行する。対象一覧は同workflowと.github/actions/run-foundation-database-gates/action.yml、run-workflow-database-gates/action.yml、run-product-database-gates/action.ymlにある。HEADのcheckはnpm run checkによる旧TS検証だった。
- 報告（未検証）: 観測・独立CI: .github/workflows/task-workflow-continuity.ymlは対象パス変更時のPRでtests/integration/awop-04-13-human-gate-done-fence.test.tsをPrismaと実DBで実行する。共通の.github/actions/run-database-gate/action.ymlとsetup-database-integration/action.ymlは旧ゲートの実行・初期化を支えるが、後者はRust CIのPostgreSQL起動にも使われるため丸ごとの撤去対象ではない。
- 報告（未検証）: 維持対象: prisma/migrations内のSQLとmigration_lock.tomlは旧TS業務コードではない。crates/awop-control-plane/src/main.rs:178、src/bin/awop-db.rs、src/bin/awop-package-release.rs:87、およびtests/database_contract.rsが既存履歴・checksum照合、適用、配布に使用する。要件requirements/10-deployment-and-quality.md:91も公開APIと既存永続形式の維持を求める。prisma/schema.prismaやPrisma CLIについては旧CIと運用文書に現行参照があるため、SQLとは分けて移行・撤去条件を確認する。
- 報告（未検証）: 維持対象: .github/workflows/ci.ymlのRust format、Clippy、通常テスト、release build、再現可能な配布物検査、隔離PostgreSQL上の明示的なignored DBテストを保持する。特にdatabase_contract、browser_auth_http、oauth_http、runner_session_http、liveness_database、project_deletion_http、restore_databaseおよび明示指定されたFinalizer、Map、backup、receipt、replay、retention等は旧TSテストではない。通常のcargo testだけではignoredケースの実行を証明しない。
- 報告（未検証）: 提案・旧検証を外す前の優先照合: PR critical gateのRunner認証・失効・登録、Project ownership／作成・招待、Task lifecycle／admission／lease、Human Gate認可競合、cancel競合、restore世代失効、Result continuationと、独立Human Gate DONE fenceをRustの実DB／HTTPケースに対応付ける。次に手動CIのRequest intakeとRunner連携、workflowのstale／duplicate・fault・再開、foundationの権限／契約版、productのArtifact／Finalizer／projectionを照合する。テスト名の類似だけで置換済みとは判断しない。
- 報告（未検証）: 未解決: 上記は主要入口とケース群の整理であり、全TSファイルの依存グラフ、各CIケースとRustケースの一対一対応、必須Gate設定、配布先での実際の起動経路は確認していない。docs/dev/migration-recovery.mdにもPrismaおよび旧テストコマンドが残る。検証文書の過去の記録と現在の運用手順は区別して更新対象を判断する。

## Follow-up

- Coordinatorは進行中差分を保護し、特にpackage.json、README.md、deployment/staging/systemd/awop-control-plane.service、.github/workflows/ci.yml、.github/workflows/task-workflow-continuity.yml、共通DB actionと変更中のRustテストを統合時点で再確認する。
- G1受入証跡と、旧CIケース群に対応するRust実DB・HTTP検証のケース単位の対応表を確認してから、G2の物理撤去範囲を確定する。
