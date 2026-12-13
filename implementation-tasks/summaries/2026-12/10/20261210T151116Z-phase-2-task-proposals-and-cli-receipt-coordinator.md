# 第2リリースのチケット提案順とCLIでの自己割当・受領

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: partial
- Execution Repository: spec
- Updated At: 2026-12-10T15:11:16Z

## 実行結果

[前回の記録](./20261210T150001Z-phase-2-runner-and-task-selection-coordinator.md)で未決だった提案順が決まった。WebとAI CLIは、同じProjectで着手できるTaskを、本人の担当、担当者未設定の順で提案する。同じ区分で優先度に差がなければ、ほかの担当者のTaskが完了を待っているものを先に勧める。

未割当TaskはWebでもCLIでも引き受けられる。CLIで本人が対象を指定して引き受けた場合は、本人への割当と受領を同時に確定し、操作中のRunnerで実行する。提案の閲覧、他人との同時受領、同じ受領の再送を検討稿の確認例に含めた。

## 変更Path

- `requirements/15-second-release.md`
- `requirements-phase-2-draft.md`

## 検証

第1リリースの手動受領・依存関係・Project Adminの優先順位決定権と照合した。相対リンクと見出し、各変更文書の行末空白、`git diff --check` を確認した。今回は要件定義のため製品の動作試験は未実施。

## Findings

`awop-control-plane` の `82266be`、`vendor/workflow/awop-workflow/src/runner_task_read.rs` は、CLI向け一覧を本人に割り当て済みのTaskに絞り、Projectの待ち行列の先頭だけを受領可能性の判定に通す。未割当を含む提案を実装する際はこの制約を考慮する。受領時には依存・競合・待ち順と操作中のRunnerの条件を再確認する。

## Follow-up

後続Taskとその担当者を先行Taskの詳細から確認する表示案、およびProject単位で運営への改善要約の共有を停止する案は検討稿に記録した。
