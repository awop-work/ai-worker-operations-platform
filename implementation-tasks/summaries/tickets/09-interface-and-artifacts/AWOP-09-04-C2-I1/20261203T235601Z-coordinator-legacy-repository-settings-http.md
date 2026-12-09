# AWOP-09-04-C2-I1 実行Summary

- Worker: Coordinator
- Attempt: 手動記録／旧リポジトリ識別子の設定HTTP検証
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-03T23:56:01Z

## 実行結果

認証済みのProject設定GETで、通常形式と旧形式の保存済みリポジトリ識別子を表示名として返すことを確認した。CoordinatorはWorkerの報告と実差分を受け入れた。[Workerの実行記録](./20261203T235239Z-slot-1-attempt-01.md)

## 変更Path

- `crates/awop-control-plane/src/browser_project_settings.rs`（読み取り用の判定と単体試験）
- `crates/awop-control-plane/tests/browser_auth_http.rs`（設定の公開HTTP試験）

## 検証

- 旧Control Plane `26d9455` の正規識別子判定をNode 24.22.3で実行し、9条件で期待結果と一致した。
- Workerの `cargo test --locked --offline -j 2 -p awop-control-plane --lib stored_repository_names` は2件成功。最初のモジュール名によるフィルターは対象0件だった。
- Control Plane `3dc0c73` を基点とする作業ツリーで `session_http_matches_cookie_csrf_and_persisted_transition` が1件成功。最初の実行は他の試験データとの衝突で対象GETに未到達。同じコンパイル済み試験を他のデータがない隔離PostgreSQLに対して実行し、Migration 80件を適用・照合した。試験後に隔離DBを削除した。
- Rust整形確認と `git diff --check` は成功。

## Findings

- 通常形式、旧ホスト付き、複数階層の識別子を保存した値のまま返した。他Projectを403、保存値が生のClone URLの場合を503とした。
- 登録・無効化は従来の判定を呼ぶ。新規登録時のGitHub照合は今回の試験では未実行。

## Follow-up

- 修正を含む配布版で旧形式のリポジトリがあるProjectの設定を取得する。
