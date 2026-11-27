# AWOP-09-19-C5 Rust移植の引継ぎ

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-25T17:47:46Z

## 実行結果

Project 設定の GET と自動化設定の PATCH を移した。GET の旧 HTTP シリアライザを正本とし、内部 Provider 集計を公開応答から除いた。設定行がない場合は旧応答どおり自動化セクションを unavailable とする。PATCH は CSRF、Project 権限、版を照合し、単一項目と監査を同じ取引で確定する。

## 変更Path

- `crates/awop-control-plane/src/browser_project_settings.rs`
- `crates/awop-control-plane/src/browser_runner_settings.rs`

## 検証

- オフラインの Clippy と Rust ライブラリテストが成功。

## Follow-up

Worker 報告は changes requested。Coordinator が公開契約の差異を修正した。実 PostgreSQL での GET と PATCH の認可・版競合、Repository 登録・解除は未実施。
