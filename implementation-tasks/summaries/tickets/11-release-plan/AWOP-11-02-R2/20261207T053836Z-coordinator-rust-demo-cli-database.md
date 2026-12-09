# AWOP-11-02-R2 実行Summary

- Task: AWOP-11-02-R2
- Worker: coordinator
- Attempt: ローカル用DEMO Project作成コマンドのRust移植と実DB検証
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-07T05:38:36Z

## 実行結果

`awop-db create-demo-project-local` を追加した。既存の3つの入力を使い、loopbackの `awop_demo` または `awop_test` のpublic schemaで、既存Ownerと現行のRestore Generationを確認して新しいDEMO Projectを作成する。成功時はProject IDだけを出力する。

WebのProject作成と、管理者Membership、Map Version 0、Project設定、監査2件を保存するトランザクションを共用した。DEMOは自動Commit・Push・Draft PRが作成時からONとなり、通常のWeb作成はSTANDARDで3設定ともOFF。旧コマンドの入力検証と同じく、名前の長さはUTF-16の単位で数え、制御文字を拒否する。

## 変更Path

- `crates/awop-control-plane/src/bin/awop-db.rs`
- `crates/awop-control-plane/src/browser_project_create.rs`
- `crates/awop-control-plane/tests/project_creation_http.rs`
- `docs/dev/demo-project-creation.md`

## 検証

- `cargo test -p awop-control-plane --bin awop-db --test project_creation_http --locked --offline` で入力とCSRFの3件成功。実DBが必要な1件は別途実行した。
- `cargo test -p awop-control-plane --test project_creation_http --locked --offline demo_cli_creates_independent_projects_and_rolls_back_on_audit_failure -- --exact --ignored` は1件成功。Ownerが存在しない場合は失敗し、同じ名前での2回の呼出しでは異なる2件を作成した。各Projectの自動化設定、管理者、Map、現行世代の監査を照合し、監査保存失敗時は新規Projectが残らなかった。
- `cargo test -p awop-control-plane --test browser_auth_http --locked --offline session_http_matches_cookie_csrf_and_persisted_transition -- --exact --ignored` は1件成功。最初は統合試験が要求するDB名と異なったため、指定の試験専用DBで再実行した。2件の実DB試験は同じローカルPostgreSQLを使い、それぞれ80件のMigrationを適用した。専用DBと試験用資格情報を片付けた。
- 変更したRust 3ファイルの整形と差分を確認した。登録作業ツリーの4ファイルが、Protocol `c0fc610` で検証した作業コピーと一致することを確認した。

## Findings

- [Workerの報告](./20261207T053224Z-slot-1-attempt-01.md)で残っていた実DB検証をCoordinatorが実施した。併せて名前の旧入力制限、テスト用DBの空状態の確認と、通常Web作成を含む回帰を確認した。
- 旧TypeScript版の固定Source受入と合成CI回帰は、Prismaの専用schemaを使う既存コマンドを引き続き呼ぶ。今回のRust CLIはpublic schemaの専用DBで検証した。

## Follow-up

- 固定Demo Sourceからの初期解析受入とCI回帰をRustへ引き継いだ後、旧コマンドの利用箇所と旧CIから外せるかを判断する。GitHub・Stagingは今回変更していない。
