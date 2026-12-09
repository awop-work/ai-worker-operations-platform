# AWOP-08-04-R11 Rust基準解析とMap確定の互換性

- Worker `coordinator`
- Attempt 手動実行
- Outcome `completed`
- Execution Repository `control-plane`
- Updated At 2026-12-04T15:39:37Z

## 実行結果

MapVersionだけが残っている旧データでも、Project管理者は基準解析の設定を開ける。初期解析情報は未設定として返し、解析開始と権限のない閲覧は拒否する。別リポジトリの現行Code Graphを次の版へ持ち越すときは、親・統合先・両方を組み合わせた循環を公開APIからの草案確定時に拒否する。循環がなければ現行版を持ち越せる。

## 変更Path

- `crates/awop-control-plane/src/browser_baseline_analysis.rs`
- `crates/awop-control-plane/src/map_read.rs`
- `crates/awop-control-plane/src/baseline_map_publish.rs`
- `crates/awop-control-plane/tests/browser_auth_http.rs`

## 検証

- 既存ローカルPostgreSQLに隔離DBを作り、`awop-db apply-local` と `awop-db check-local` で80件のMigrationを適用・照合した。試験後に隔離DBを削除した。
- `cargo test --locked --offline -p awop-control-plane --test browser_auth_http session_http_matches_cookie_csrf_and_persisted_transition -- --ignored --test-threads=1` は1件成功。認可、MapRootなしの表示、解析開始の拒否、循環3種での状態維持と正常な版の持ち越しを通した。
- 最初の試験ではBrowser単独の試験ルーターに対象ルートがなかった。BrowserとRunnerを組み合わせる通常の構成に変えて再実行した。`git diff --check` は成功した。

## Findings

- 旧版 `control-plane@26d9455` の `src/app/api/projects/[projectId]/baseline-analysis/setup-read.ts` はMapRootがない場合に初期解析を未設定として扱う。Rustの解析開始と、他のMap読み取りの検査は維持した。
- 同じ旧版の `src/control-server/persistence/baseline-draft-map-snapshot.ts` は、持ち越すRepository Code Graphの親・統合先参照をたどり循環を拒否する。Rustで同じ範囲を確定前に検証する。Jevは循環の欠落を修正対象と判定し、Coordinatorは公開HTTPの検証で修正を確認した。[調査記録](../../../2026-12/04/20261204T032805Z-review-baseline-published-map-cycles-slot-1-attempt-01.md)

## Follow-up

- 旧Supervisorが保存した一部草案の増分適用は照合を継続する。署名済み配布物とStagingでの確認は未実施。
