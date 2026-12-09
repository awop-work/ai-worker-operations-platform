# AWOP-05-04-C0 旧CLI登録試験を削除

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `runner`
- Updated At: 2026-12-09T00:12:10Z

## 実行結果

候補 `9ada257cbd6edebc37a8c64ac5ab80bbe26a3517` から旧CLI登録試験を削除した。前回の試行で、zshからの起動、リンクの拒否、利用者の後続編集と置換CLIを保持する解除をRustへ移している。

旧 `installRunnerDistribution` は初回導入でCLIを登録してからサービスを起動し、起動失敗時に登録を取り消す。Rustの `activate_fresh` はサービスの起動確認後に登録し、登録エラー時は対象リンクを戻す。旧試験の取り消し関数に対応する別の入口は不要と判断した。また、初回LaunchAgent起動に失敗し、未起動を確認できた場合に新しいplistを削除する検査を追加した。

## 変更Path

- `tests/unit/runner-command-registration.test.ts`
- `crates/awop-runner/src/installation/mod.rs`

## 検証

- 前回のインストール関連Rust試験31件の結果を使用。今回変更した `bootstrap_failure_restores_previous_plist_only_when_unloaded` を実行して成功した。[前回の試行](./20261208T182812Z-slot-1-attempt-01.md)
- Rustの整形検査、TypeScriptコンパイル対象の読取と `git diff --cached --check 5375901` が成功。統合候補パッチのSHA-256は `e79bdd9ddb35a489dfd1b840b0015c718085ca88b5b18d1f38214f6d7ea8cb32`。

## Findings

- 旧LaunchAgent試験ファイルの残る条件と、実機インストールの旧試験は今回の撤去対象外。GitHub Actionsと配布は未実施。

## Follow-up

- 他の旧インストール試験をRustの導入・解除経路へ対応づけてから、共用の旧インストール実装を削除する。
