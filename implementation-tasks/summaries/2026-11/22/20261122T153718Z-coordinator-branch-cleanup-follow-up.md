# ローカルと GitHub の作業ブランチの整理

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `spec`
- Updated At: 2026-11-22T15:37:18Z

## 実行結果

登録済み5リポジトリで、GitHub に存在しないブランチの追跡参照42件をローカルから削除した。追加承認を受け、Control Plane の検証用ブランチと、PR #147・#150 で使用した旧ブランチを GitHub から削除し、対応するローカルの追跡参照3件も削除した。PR #147・#150 の目的に当たる変更は #152 で取り込み済みで、検証用ブランチの変更は現行 `develop` と照合済みだった。

中央、Protocol、Control Plane の worktree 3件は、同じコミットで detached HEAD に切り替え、対応するローカルの作業ブランチ名を削除した。切り替え前後で、ステージの内容、追跡済みファイルの差分、未追跡ファイルの内容を照合した。中央21件、Protocol 2件、Control Plane 2件の作業ファイルを保持した。

## 変更Path

- 製品ファイルの変更なし。

## 検証

- GitHub のブランチと PR の状態を照合した。Control Plane の削除は先端コミットが一致する場合に限る指定で一括実行した。
- 削除後の Control Plane は GitHub 上で `main` と `develop` のみで、両方の先端コミットが削除前と一致した。
- 5リポジトリのローカルブランチと GitHub のブランチは、いずれも `main` と、運用上存在する `develop` に整理された。

## Findings

- 中央の差分に残っていた旧PRトリガーは `d2314a6f` で専用の検証へ移管済み。Protocol の現行テストは型検査を含む。Control Plane の未追跡ファイル2件は配布物と依存へのシンボリックリンクだった。

## Follow-up

- なし。
