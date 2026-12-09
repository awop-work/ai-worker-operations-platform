# 配布・RunnerテストのTypeScript整理

- Worker: `coordinator` と共通CLIで割り当てたWorker
- Attempt: Worker報告の確認とCoordinatorによる追加対応
- Outcome: `partial`
- Execution Repository: `spec`, `runner`
- Updated At: 2026-12-09T16:14:51Z

## 実行結果

- `spec` の配布テスト5ファイルを `tools/awop-ops/tests/deployment_contracts.rs` に移した。起動、配布先の決定、Migration設定、Webの成果物と復旧記録を検証し、`npm run test:deployment` から実行する。Staging・Production・PRのCIもこの入口を使う。
- `runner` の画面・アプリ削除テスト8ファイルとTypeScriptフィクスチャ2ファイルを `tests/native/` に移した。`npm test` とCIでSwiftテストを実行する。署名済みの使い捨てAppを使う検証は `npm run test:native -- signed-app-removal` で指定して実行する。

## 検証

- `spec` の `npm run test:deployment` でRust 33件と模擬ホスト73件が成功。Control Planeの既存SQLを使った照合も実行した。`npm run check:deployment` は両環境で成功。
- `runner` の `npm run test:native` は8件、`npm run test:unit:compiled` は解析5件が成功。`npm run typecheck` も成功。境界統合テストはサンドボックス内で53件成功し、AppKitの終了待ちで失敗した1件はサンドボックス外で再実行して成功した。署名済みAppの追加検証はSwiftのコンパイルまで確認した。
- 両Repositoryで `git diff --check` と更新したCIのYAML構文検査が成功。差分は未コミット。

## 残る作業

解析以外のTypeScriptは、配布の模擬ホスト検証1ファイルと、RunnerのmacOS資格情報・実行・VM境界を検証する11ファイルに残る。RustのSQLマニフェスト検査だけでは、配布切替・ヘルス失敗・復旧の動作を検証できない。現行のCIでこれらを引き続き実行する。`deployment-typescript-host-tests` の再試行は評価の確信度が閾値を下回り保留中。実機の資格情報、VM、署名済みAppを使う検証は今回実施していない。
