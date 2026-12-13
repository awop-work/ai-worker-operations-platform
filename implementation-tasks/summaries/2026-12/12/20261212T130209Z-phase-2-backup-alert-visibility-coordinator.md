# 第2フェーズの要件レビュー⑥ 本番のバックアップ失敗通知

- Worker `coordinator`
- Attempt 手動記録（20261212T130209Z）
- Outcome `completed`（表示対象の確認）
- Execution Repository `spec`
- Updated At 2026-12-12T13:02:09Z

## 実行結果

[前回の確認事項⑥](./20261212T130003Z-phase-2-report-follow-up-and-backup-alerts-coordinator.md)について、本番の定期バックアップに失敗した場合、AWOP管理画面の通知は本番の運用担当者だけに表示すると利用者が決定した。運営宛てのメール通知も維持する。

現時点では利用者本人が一人でAWOPを開発・運用しており、管理画面でこの通知を見るのは本人だけになる。開発Projectの参加者や管理者であることだけでは表示対象に含めない。

## 変更Path

- この記録のみ。要件本文と実装は未変更。

## 検証

- [運用者の責務](../../../../requirements/02-project-access.md#L95)、[お問い合わせの閲覧条件](../../../../requirements/17-second-release.md#お問い合わせの閲覧)、[バックアップ失敗時の通知](../../../../requirements/17-second-release.md#s3への定期バックアップ)と照合した。実際のメール送信や設定変更は行っていない。

## Findings

- 開発と運用を兼任する現状を確認した。お問い合わせの閲覧権限は今回の決定で変更しない。

## Follow-up

- 要件統合時に管理画面の表示対象を明記し、[招待メールの送信項目](../../../../requirements/09-interface-and-artifacts.md#L166)と運用通知の記述を分ける。
