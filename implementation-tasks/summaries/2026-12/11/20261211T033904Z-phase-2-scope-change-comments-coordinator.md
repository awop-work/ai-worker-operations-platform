# 追加修正の承認依頼と実行者へのWeb通知

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-11T03:39:04Z

## 実行結果

AIが個別Taskの書き込み範囲を広げる必要を検出したときの手順を第15章に記載した。追加変更に着手する前に、現状、理由、ファイルごとのリポジトリと相対パス、必要な修正をTaskのコメントに残し、承認を求める。初回はAWOPのWebで、対象Taskとコメント本文を、そのTaskをRunnerで実行している本人に通知する。

## 変更Path

- `requirements-phase-2-draft.md`
- `requirements/15-second-release.md`
- `requirements-draft.md`

## 検証

正式要件、依頼者と実行者が別人の検証例、目次で対象者と通知経路の整合を確認した。目次の `git diff --check` と3文書の空白検査は通過した。

## Findings

契約内の範囲拡張は担当者がHuman Gateで判断する。契約の許可範囲を広げる場合は、実行者への通知に加えて依頼者による契約の再承認が必要になる。

## Follow-up

実装後は実行者本人のWebで対象Taskとコメント本文を確認する。通知の配信と再承認後の実Taskの再開は未検証。
