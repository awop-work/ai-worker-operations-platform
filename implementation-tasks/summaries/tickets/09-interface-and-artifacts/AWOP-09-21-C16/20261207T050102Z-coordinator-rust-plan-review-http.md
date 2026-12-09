# AWOP-09-21-C16 実行Summary

- Task: AWOP-09-21-C16
- Worker: coordinator
- Attempt: WorkerのRust計画相談試験の実DB検証
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-07T05:08:49Z

## 実行結果

計画相談POSTに対し、同じ文面と冪等キーを再送して同じ操作IDが戻り、命令が1件に保たれることを確認した。古いPlan版、計画権限のないMember、Viewer、非参加者、別Projectの指定は拒否され、命令件数は変わらなかった。

## 変更Path

- `crates/awop-control-plane/tests/browser_auth_http.rs` の既存の計画相談試験。Workerの追加範囲を固定版で検証し、整形後の同じ変更を登録作業ツリーに反映した。

## 検証

- Control Plane `38a5020` の計画相談・計画読取ハンドラーは、登録作業ツリーでWorkerが参照したハンドラーと一致した。対象のテスト差分だけを固定版に移し、認証済みHTTPと81件のMigrationを適用した専用PostgreSQLを使う既存試験1件が成功した。使用したDBはC2と共用し、試験後に片付けた。
- 固定版の `cargo fmt --all -- --check` と、両作業ツリーの対象差分検査が成功した。
- 登録作業ツリーのWorker試験は、現行Finalizer処理とProtocol固定先 `37b6880` の関数定義の不一致でコンパイルが停止した。Workerの報告はpartialとして回収した。その後、登録作業ツリーのRustソースとfixtureの内容が一致する隔離コピーで、固定先を配布版と同じ `c0fc610` に変更し、対象試験のコンパイルを確認した。確認した固定先を登録作業ツリーの `crates/awop-control-plane/Cargo.toml` と `Cargo.lock` に反映した。
- 固定先の更新後、登録作業ツリーと同じRustソース・fixtureの隔離コピーで、既存の認証済みHTTP試験を実行した。80件のMigrationを適用した専用DBで1件成功、失敗・skipなし。初期Planの既存試験も同じDBで成功し、試験専用DBとロールを片付けた。

## Follow-up

- GitHub CIと配布環境での確認が残る。旧DBゲートはG1の受入後に切り替える。
