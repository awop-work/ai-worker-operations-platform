# merged-library-pins 実行Summary

- Worker `Coordinator`
- Attempt 手動記録 merged-library-pins / control-plane-200
- Outcome `partial`
- Execution Repository `repository-map`、`workflow`、`control-plane`
- Updated At 2026-12-13T18:52:26Z

## 実行結果

Repository Map #1（bdbda36）とWorkflow #1（09de478）を順にmainにマージした。Control Planeのdevelop（d20887b）を基に、両ライブラリとProtocol（d069a96）の参照をマージ済みの版に揃え、PR #200（3383236）を作成した。記録時点で#200は未マージ。

## 変更Path

- repository-map、workflow の `Cargo.toml`、`Cargo.lock`。
- control-plane の `Cargo.toml`、`Cargo.lock`、`.cargo/config.toml`、`crates/awop-control-plane/Cargo.toml`、`crates/awop-control-plane/contracts/operations.json`、`vendor/repository-map/` と `vendor/workflow/` 配下のCargo設定、ロックファイルとチェックサム。

## 検証

- 両ライブラリのPRとマージ後のmainのCIが成功。ローカルmainは各マージ結果と一致。
- Control Planeでは `git diff --check`、Cargoの依存解決、fmt、check、Clippy、http_contractの3件に成功。同梱ファイルのチェックサム145件を照合。PR #200のCI（49148505378）はリリースビルド、合成データの連携試験、PostgreSQLの統合試験を含め成功。未解決のレビューは0件。
- `git status --short --untracked-files=all` で開始時は3件とも差分なし。Control Planeの再開時にあった11ファイルは全て#200に含めた。各PRの作成または更新後、両ライブラリのマージと同期後、#200のCI完了後は差分なし。

## Findings

Control Planeのmain（c0fe0bb）は `crates/awop-control-plane/src/browser_requests.rs` で公開依頼を常に読む。新しいProtocolの `scope=private` で公開依頼を空にする処理と試験はdevelopの#199にある。依存設定だけをmainへ移すと契約と実装が一致しない。

## Follow-up

Control Planeのマージで自動配布が起動する。配布の承認範囲を確認して進める。mainへ反映する場合は#199の実装と試験を含め、ブランチ固有の配布設定2件を維持する。
