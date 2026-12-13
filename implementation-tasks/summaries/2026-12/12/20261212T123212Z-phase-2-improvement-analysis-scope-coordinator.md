# 第2フェーズの要件レビュー③ 改善解析とTask実行の権限

- Worker `coordinator`
- Attempt 手動記録（20261212T123212Z）
- Outcome `completed`（文書の照合）
- Execution Repository `spec`
- Updated At 2026-12-12T12:32:12Z

## 実行結果

[初回レビュー](./20261212T115320Z-phase-2-system-requirements-review-coordinator.md)の「単一のTaskに紐づかないAI利用」を再確認した。第2リリースでは、管理者が複数のTaskの記録を調べて改善を提案できる。要件統合時に、通常のTaskの実行条件と、提案を作るための操作ごとの条件を区別する。以下はレビュー結果であり、送信範囲を変更する決定はしていない。

## 変更Path

- この記録のみ。要件本文と実装は未変更。

## 検証

- [Taskの定義](../../../../requirements/03-request-contract.md#L31)、[初期計画](../../../../requirements/03-request-contract.md#L197)、[Runnerの実行境界](../../../../requirements/05-local-runner.md#L151)、[起動条件](../../../../requirements/09-interface-and-artifacts.md#L154)、[AC-21](../../../../requirements/12-acceptance-scenarios.md#L279)、[A-22](../../../../requirements/13-decisions.md#L38)を第2リリースの手順に照らした。実機での検証と外部送信は行っていない。

## Findings

- 起動条件を全処理に一律に適用すると、改善Taskがまだ存在しない時点でその実行権限が必要になる。現行の初期計画にも、Task作成前にRunnerが操作に必要な権限を確認し、読み取り専用で提案する例がある。
- [顧客の手動解析](../../../../requirements/17-second-release.md#手動の改善解析)では、対象Projectの管理者本人が選んだ自分のRunnerで、必要な全リポジトリへの接続と実行許可を確認する。元の担当者がオフラインでも、差し戻し当時の共有記録を使える。改善案の採用、契約承認、計画の検証を経て[別の改善Task](../../../../requirements/17-second-release.md#aiからの提案ページ)を受領した担当者が変更と検証を行う。
- [AWOP本体の改善](../../../../requirements/17-second-release.md#お問い合わせから改善提案を作る手順)では、開発Projectの管理者本人のRunnerが手順名・症状・改善案をもとに確認方法を提案する。製品のTaskは作らない。

## Follow-up

- 統合時の受け入れ例として、[完了済みTaskの差し戻し記録](../../../../archive/requirements/requirements-phase-2-draft.md#L606)から、元のTaskを再開せず改善提案を保存できること、[必要なリポジトリの一つで許可がないとき](../../../../requirements/17-second-release.md#手動の改善解析)は解析全体が止まること、提案だけではファイルが変更されないことを確認する。
