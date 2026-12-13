# 第2フェーズの要件レビュー④ Projectの削除保留中にできる操作

- Worker `coordinator`
- Attempt 手動記録（20261212T123555Z）
- Outcome `completed`（保留になる条件と未決事項の照合）
- Execution Repository `spec`
- Updated At 2026-12-12T12:35:55Z

## 実行結果

[初回レビュー](./20261212T115320Z-phase-2-system-requirements-review-coordinator.md)の④について、[ドラフトの未決事項](../../../../archive/requirements/requirements-phase-2-draft.md#L24)と[削除完了の条件](../../../../requirements/17-second-release.md#削除したprojectの復元防止)を照合した。

## 変更Path

- この記録のみ。要件本文と実装の変更なし。

## 検証

- [現行の削除条件](../../../../requirements/02-project-access.md#L129)、[AWOP-09-24-C2](../../../09-interface-and-artifacts/tickets/AWOP-09-24-C2-control-project-deletion.md#L28)、[復旧手順](../../../../operations/backup/control-plane-recovery.md#L81)と、Control Plane `82266bea` の `crates/awop-control-plane/src/project_deletion.rs` 328〜351行、`tests/project_deletion_http.rs` 261〜279行を確認した。文書と実装の照合に限り、DB操作、S3接続、試験の実行は行っていない。

## Findings

- 実行中のTaskや保持中の予約があれば削除を拒否する。台帳の記録に失敗して削除が保留になる場合と区別する。
- 台帳への処理中の記録に失敗してDBにProjectが残った場合、管理者が削除を再試行できる。DBから消えた後に台帳の確定に失敗した場合、運営が主DBの削除記録とProjectの不在を照合する。Projectの削除と台帳への記録を確認するまで削除完了を通知しない。台帳を取得できない間や削除が未確定の間は[復元を止める](../../../../requirements/17-second-release.md#削除したprojectの復元防止)。

## Follow-up

- DBにProjectが残る場合の通常利用の範囲が未決。新しいTaskを受領できると、削除の再試行時に実行中のTaskが残り、削除が拒否される可能性がある。[報告の収集](../../../../requirements/17-second-release.md#awopに報告)を続けると、保留中に受付が確定した分は[削除後もお問い合わせとして残る](../../../../requirements/17-second-release.md#お問い合わせの閲覧)。
- レビュー案は既存の閲覧権限を維持し、編集、Task作成・受領、報告の収集を止めること。保留理由の確認、管理者の削除再試行、運営への対応申請は維持する。利用者の決定は未記録。
