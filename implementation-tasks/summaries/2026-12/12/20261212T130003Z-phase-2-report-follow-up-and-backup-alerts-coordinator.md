# 第2フェーズの要件レビュー⑤の判断時期と⑥のバックアップ失敗通知

- Worker `coordinator`
- Attempt 手動記録（20261212T130003Z）
- Outcome `completed`（判断時期の記録と文書の照合）
- Execution Repository `spec`
- Updated At 2026-12-12T13:00:03Z

## 実行結果

[前回のレビュー](./20261212T124332Z-phase-2-deletion-hold-and-report-recovery-coordinator.md)の⑤について、利用者は報告文に顧客情報がどの程度混入するか実際に動かして確認し、その結果を見て追加対応を判断する。[ドラフトの取消し例](../../../../archive/requirements/requirements-phase-2-draft.md#L658)は想定例であり、実際の発生を確認したものではない。

[顧客情報を含めない条件](../../../../requirements/17-second-release.md#awopに報告)、[取り消した報告の収集禁止](../../../../requirements/17-second-release.md#awopに報告)、[同じチケットからの受付は1回](../../../../requirements/17-second-release.md#awopに報告)は維持する。前回の復元後の収集保留案は未確定。

## 変更Path

- この記録のみ。要件本文と実装は未変更。

## 検証

- [メール配信](../../../../requirements/09-interface-and-artifacts.md#L166)、[AC-21](../../../../requirements/12-acceptance-scenarios.md#L281)、[ADR 0005の運用通知](../../../../decisions/0005-auth-session-boundary.md#L339)と[本番の定期バックアップ](../../../../requirements/17-second-release.md#s3への定期バックアップ)を照合した。製品の起動、外部接続、メール送信は行っていない。

## Findings

- ⑥の本番定期バックアップ失敗時は、運営宛てメールとAWOP管理画面の両方で通知する。第9章の送信項目は招待に限られる。ADR 0005には監視などの運用メールの先例があるが、対象にバックアップ失敗は含まれていない。招待と運用通知を分け、運用メールには顧客情報や内部ログを含めない形で整理できる。
- [運用者](../../../../requirements/02-project-access.md#L95)の責務はProjectのRoleとは別に定められている。[管理画面のお問い合わせ](../../../../requirements/17-second-release.md#お問い合わせの閲覧)はAWOP開発ProjectのProject Admin全員が閲覧できる。バックアップ失敗の表示対象は明記されていない。

## Follow-up

- ⑤は実際の動作を確認後に再検討する。⑥は管理画面で本番のバックアップ失敗を閲覧できる人を確認する。
