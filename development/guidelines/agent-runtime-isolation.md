# 開発Agentの実行状態と過去の記録

現在の実行基盤は `~/dev-agent-platform` で管理する。起動は `cd ~ && make awop codex` または `cd ~ && make awop claude`、状態確認は `cd ~ && make awop status`、停止は `cd ~ && make awop stop` を使う。詳細は[Agent作業規約](../../AGENTS.md)を参照する。

仕様Repositoryの `implementation-tasks/runtime/` は旧実装のReport・Worktree・履歴を含む保存物であり、新しいSessionの状態を示さない。正式Ticket・要件・永続Summaryとともに過去の成果を確認するために保持し、初期化・削除しない。

使い捨て検証の後始末は検証自身が作成したDirectoryだけを対象にする。稼働中のSessionや既存のWorktreeを検証環境へ流用しない。状態を取得できないだけで停止済みとみなさず、実状態・権限・接続を確認する。

過去のSummaryや検証記録に残る旧Command・schemaは履歴として扱う。受入や復旧時は現在の実差分・AC・必要Evidenceを再確認し、実行状態の欠落を理由に成果を破棄しない。
