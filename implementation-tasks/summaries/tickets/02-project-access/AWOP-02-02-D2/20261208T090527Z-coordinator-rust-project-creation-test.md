# AWOP-02-02-D2 Project作成直後のRepository

- Task: AWOP-02-02-D2
- Worker: Coordinator
- Attempt: G2の旧Project作成試験の照合
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-08T09:05:27Z

## 実行結果

旧通常Project作成試験が確認していたRepository 0件のアサーションを、`f9c1ecf` の既存 `check_project_creation` に追加した。公開HTTPで作成したProjectのRepositoryは0件だった。初期設定・Role・所属・Map・Auditを検証する既存の条件はそのまま使用する。

## 変更Path

- `crates/awop-control-plane/tests/browser_auth_http.rs`

## 検証

- 同じ試験関数を隔離PostgreSQLで直接実行し、1件成功。関連RustテストのClippyが成功。

## Findings

- 既存Rust試験はMap監査が失敗した場合にProjectが残らないことを確認する。初期行にはProjectへの外部キーがある。固定版の旧公開POSTと旧DEMO作成CLIは、いずれもProjectの作成にRepositoryを渡さない。旧内部トランザクションの条件はRepository所有権の残る検査と分けて扱う。[旧試験とRust試験の照合](../../../2026-12/08/20261208T085255Z-review-g2-project-ownership-and-creation-f9c1ecf-slot-2-attempt-01.md)

## Follow-up

- 追加条件はローカル候補で確認済み。旧Repository所有権ゲートで検証している競合・履歴・移行・監査の条件は引き続き確認する。
