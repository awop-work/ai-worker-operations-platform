# R2-W00-legacy-registration 実行Summary

- Task: R2-W00-legacy-registration
- Worker: slot-1
- Attempt: 756eb837-8e0a-4494-a403-2753bdf13bf9
- Outcome: completed
- Execution Repository: project-access
- Updated At: 2026-12-14T07:50:59.163Z

## 実行結果

数値IDがない旧登録について、GitHubの既定ポート22・443・9418と所有者名・リポジトリ名が一致すれば、新規作成と既存Projectへの追加をOwnershipConflictで保留するよう修正しました。先行Projectの情報は開示せず、一般のURL正規化と既存の認可・移動条件を維持しました。

## 変更Path

- src/authorization.rs
- src/github_identity.rs
- src/repositories.rs

## 検証

- cargo test --locked --offline: 修正前は追加した回帰試験で443/owner/repoが許可される不具合を再現。既存12件は合格しました。修正後は全13件が合格しました。
- cargo fmt --check: 合格。整形違反なし。
- git diff --check: 合格。差分の空白エラーなし。

## Findings

- 報告（未検証）: 公開判定関数で指定の旧キーによる保留、曖昧な新規入力の拒否、別ID・別名Fork・無関係な3区画・非既定ポート2222の許可を確認しました。
- 報告（未検証）: 監査済み解除後は利用がなければ許可し、Leaseが残れば拒否することを確認しました。同一IDと明白な正規名一致の拒否も維持しています。
- 報告（未検証）: 既存の登録名関連の差分と未追跡ファイルを保全しました。コミット、外部通信、実DB検証は行っていません。
- 報告（未検証）: Control Planeの登録処理は引き続きrepositories::registerを直接呼び出しています。今回の変更は共通ライブラリの判定と試験に限定しています。

## Follow-up

- 後続のAWOP-17-02-C4で、数値IDのない旧キーを含む登録候補を判定関数へ渡し、保留時に登録と初期解析予約が発生しないことを専用DBで検証してください。
