# Rust移行PRのマージ後の作業ツリー整理

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `spec`
- Updated At: 2026-12-09T07:14:56Z

## 実行結果

中央、Control Plane、Runner、Web、Protocolの作業ツリーを、統合先を追跡する `local/rust-migration-synced-20261209` に揃えた。元ブランチと既存のSummary 910件を保持した。256件の追跡済み差分と24件の未追跡作業ファイルは各リポジトリの `refs/awop/recovery/rust-migration-sync-20261209` から復元できる。

## 変更Path

- `AGENTS.md`。PR作成後とマージ後の未コミット差分確認、必要な退避、他者差分と作業Summaryの保全を追加した。

## 検証

- 5リポジトリで復元参照、元ブランチ、取り込み先のCommit、ステージ済み差分と作業ツリーを照合した。
- `git diff --check -- AGENTS.md` は成功。中央にこの規約変更のみを残した。

## Findings

- 退避を戻す場合は、元ブランチと同じCommitから作った作業ツリーで `git stash apply --index refs/awop/recovery/rust-migration-sync-20261209` を使う。

## Follow-up

- なし。
