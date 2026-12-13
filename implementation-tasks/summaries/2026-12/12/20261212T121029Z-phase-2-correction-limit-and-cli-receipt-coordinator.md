# 第2フェーズの自動修正の上限とCLI受領の確認

- Worker `coordinator`
- Attempt 手動記録（20261212T121029Z）
- Outcome `completed`（①の方針確認とCLIの現状調査）
- Execution Repository `spec`
- Updated At 2026-12-12T12:10:29Z

## 実行結果

[12月12日の照合レビュー](./20261212T115320Z-phase-2-system-requirements-review-coordinator.md)の①について利用者の判断を確認し、②の検討にあたりAI CLIとRunnerの受領経路を調べた。要件本文への反映は未実施。

### ① 自動修正の上限後に担当者が指示した場合

- 初回の実装後は自動で3回まで修正する。初回検証を含む最大4回の検証は、最初に担当者の判断を待つまでに適用する。
- 3回とも不合格なら待機する。担当者本人がWebのTask詳細で実行を明示的に指示し、必要な承認・再開条件がそろうと、同じTaskで新たに最大3回の修正を許可する。指示直後の修正を1回目に含める。
- 各回で再検証・再評価する。合格すれば次の工程に進み、3回とも不合格なら再び待機する。以降も新たな実行指示ごとに同じ条件を適用する。指摘の変更、閲覧、質問、訂正だけでは回数を戻さない。
- 例として、最初の検証と3回の修正後の検証がすべて不合格で、本人の指示後も3回とも不合格なら、通算7回の検証後に再び待機する。前回レビューで提案した「指示ごとに1回」は採用しない。

## 変更Path

- この作業記録のみ。

## 検証

- spec の `requirements/04-workflow.md` 158〜160行、`requirements/15-second-release.md` 81〜89行、`requirements-phase-2-draft.md` 22・163〜181行を照合した。修正回数と、AWOP-04-02-D1の実行失敗に対する再試行上限を区別した。
- Webの説明、Runnerのコマンドと送信内容、Control Planeの認可条件をローカルで確認した。OpenAIとAnthropicの公式資料で、両CLIのローカルコマンド実行機能を確認した。AWOPへの接続、タスク受領、実機での通し試験は行っていない。

## Findings

- 現行要件06の29・41行とAC-03は本人に割当済みのTaskの受領を扱う。Web `c2b946f` の `src/app/help/runner-commands.ts` 138〜148行では、タスクIDを指定してRunnerが受領する。
- Runner `9e82198` の `crates/awop-runner/src/runtime/task_cli.rs` 326・400〜415行と `crates/awop-runner/src/transport/cli_task_read.rs` 322〜334行では、常駐Runnerの接続情報を使って受領要求を送る。Control Plane `82266be` の `vendor/workflow/awop-workflow/src/runner_receipt.rs` 116〜134行では未割当と他人のTaskを拒否する。
- 第15章71行とドラフト396行は、AI CLIでの指示をRunnerが受けて未割当Taskの自己割当と受領を同時に確定する第2リリースの動作。Codex CLIやClaude Codeから許可されたローカルコマンドを呼び出すことは可能。現行の受領要求には本人の発話内容は含まれず、AWOPが発話から直接、本人の受領意思を判定する経路は確認できなかった。

## Follow-up

- ①を本文に反映するときは、最初の自動修正と待機後の本人の指示による修正に分け、ドラフトの未決一覧と検証例をそろえる。
- ②は確認中。AI CLIへの自然言語での指示、Runnerによる受領要求、Control Serverによる受領の確定を分け、06の41行が求める本人の明示操作をどう確認するかを整理する。
