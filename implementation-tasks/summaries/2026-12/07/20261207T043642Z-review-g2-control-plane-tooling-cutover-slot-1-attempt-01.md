# review-g2-control-plane-tooling-cutover 実行Summary

- Task: review-g2-control-plane-tooling-cutover
- Worker: slot-1
- Attempt: 5f0b9a69-73a7-43bc-8d55-16534888ec11
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-07T04:36:42.403Z

## 実行結果

4用途の現行入口と副作用を照合した。指定されたRustバイナリの範囲では、4用途と同等と確認できる置換入口は見つからなかった。既存のTypeScript利用は維持すべきだが、G1条件の正本とCIの複合Action・テスト本体は読み取り範囲外のため、保持期限と利用経路の全体は確定できない。

## 変更Path

- なし

## 検証

- 指定範囲のソース、package.json、CI workflow、関連要件を静的に照合: 実施。DB接続・リセット、デモ作成、負荷試験、外部接続、テスト実行は行っていない。
- crates/awop-control-plane/src/database の確認: 指定パスは存在しない。別ディレクトリへの探索は読み取り範囲に含まれないため行っていない。

## Findings

- 報告（未検証）: 専用テストDBリセット：現行入口は package.json:29-30 の db:test:reset。scripts/database/reset-test-database.ts:72-90 は loopback の awop_test を要求し、DATABASE_URL と同一のDBを拒否する。同:102-120 は Prisma migrate reset --force --skip-seed を実行し、対象DBのスキーマを破棄して migration を適用する。Rust候補 awop-db の apply-local／apply-dev は migration 適用であり、リセットではない（crates/awop-control-plane/src/bin/awop-db.rs:11-14, 46-63, 93-104）。同等の差し替えは確認できない。
- 報告（未検証）: リセットの既存利用：.github/workflows/ci.yml:246-260 はPR向け critical database gate 用にリセットツールをビルドし、複合Actionに reset-database: true を渡す。同:285-292 の別ゲートも同じ設定を使う。scripts/quality/build-database-gate-tests.ts:42 もリセットスクリプトをビルド対象に含める。Action本体は範囲外のため、実際の呼出しと他の利用経路は未確認。
- 報告（未検証）: デモ作成：package.json:31 の demo:project:create が scripts/demo/create-demo-project.ts をコンパイルして実行する。同スクリプト:16-30, 40-55 は loopback の awop_demo または awop_test、既存オーナー、現行 restore generation を要求する。同:57-87 は監査ポートと Project repository を介してデモProjectを作成し、IDを出力する。要件上、デモProjectの自動Commit・Push・Draft PR設定は全てON（requirements/04-workflow.md:172）。指定RustバイナリのCLI一覧に同等のデモ作成入口はなく、設定・監査を含む同等性は確認できない。
- 報告（未検証）: デモの既存利用：package.json:32-33 にデモ受入テスト入口があり、.github/workflows/ci.yml:246-250 はcritical gate用デモツールをビルド、同:283 はデモfixture回帰テストを列挙する。テスト本体は読み取り範囲外のため、CLIを直接起動するか、検証内容がRustと同等かは未確認。
- 報告（未検証）: DB計測：scripts/load/run-staging-database-measurement.ts:1-5 が入口。scripts/load/staging-database-measurement.ts:29-69, 83-115, 156-197 は awop_test のDB・schema identityを検査し、所有する一意なschemaを作成、子テストを実行後にDROP CASCADEして残存を検査する。計測対象は fair-dispatch、Safety Queue、永続化の3テスト（scripts/load/staging-database-measurement-contract.ts:25-34）。実行時にはDB書込みとschema削除が発生する。同等のRust計測入口は指定バイナリ内で確認できない。
- 報告（未検証）: 負荷計測：scripts/load/run-synthetic-load.ts:38-47, 158-179 はローカルprofileによる合成計測と、任意のローカルまたは固定Staging health GETを提供する。scripts/load/README.md:3-25, 35-44 によれば合成計測はDBを書き換えず、Stagingオプションは実通信を発生させる。ローカルDBを使うopt-in計測テストも同README:98-99, 172-188に列挙される。これらは本番容量の実測と同義ではない。同等のRust負荷計測CLIは指定バイナリ内で確認できない。
- 報告（未検証）: CIと保持判断：.github/workflows/ci.yml:29-68, 83-88 はRustのworkspace検査と専用PostgreSQL契約テストを実行するが、これだけでは上記4入口の機能同等性は示されない。確認したworkflow内に scripts/load の直接参照は見つからなかったが、読み取り範囲外のActionやテストからの間接利用は未確認。現時点で既存のreset・demoビルド、DBゲート、計測テスト入口の撤去やG1条件の変更を根拠づける証拠はない。

## Follow-up

- G1条件の正本と、.github/actions の該当Action、tests/integration・tests/load の対象テスト、およびRust側のDB・テスト実装を読み取り範囲に追加し、保持対象と機能差を確定する。
