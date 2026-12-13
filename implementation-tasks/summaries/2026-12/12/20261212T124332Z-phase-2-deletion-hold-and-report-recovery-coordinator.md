# 第2フェーズの要件レビュー④の合意と⑤の照合

- Worker `coordinator`
- Attempt 手動記録（20261212T124332Z）
- Outcome `completed`（④の方針確認と⑤の文書レビュー）
- Execution Repository `spec`
- Updated At 2026-12-12T12:43:32Z

## 実行結果

### ④ Projectの削除保留中にできる操作（利用者と合意）

[前回の記録](./20261212T123555Z-phase-2-pending-project-deletion-coordinator.md)の未決事項について、Projectのステータスを「削除保留」として機能を制限する方針で合意した。

- S3の削除台帳への記録を確認できず、DBにProjectが残っている間は、既存の閲覧権限で内容を確認できる。保留理由を表示し、Project Adminは削除を再試行できる。顧客は運営に対応を申請できる。
- 依頼・Taskの作成、Taskの受領・実行、Project設定の変更、改善解析、AWOPへの報告の収集を停止する。Webの表示と操作に反映し、Control ServerがRunner経由の操作や自動処理にも同じ制限を適用する。
- 実行中のTaskなどがあり削除要求を拒否した場合は、この保留に含めない。DBからProjectが消えた後に台帳の更新だけが未確定なら、運営が削除記録とProjectの不在を照合する。Projectの削除と台帳の記録を両方確認してから完了を知らせる。

## 変更Path

- この記録のみ。要件本文と実装は未変更。

## 検証

- [操作ごとの権限判定](../../../../requirements/02-project-access.md#L107)、[削除の拒否条件](../../../../requirements/02-project-access.md#L129)、[削除保留と復元](../../../../requirements/17-second-release.md#削除したprojectの復元防止)、[台帳とDBの照合](../../../../operations/backup/control-plane-recovery.md#L81)を確認した。DB操作、外部接続、実機での復元試験は行っていない。

## Findings

### ⑤ 収集待ちの報告を含むバックアップの復元（レビュー結果）

[取消し後の収集禁止](../../../../requirements/17-second-release.md#awopに報告)と[同じチケットからの受付は1回](../../../../requirements/17-second-release.md#awopに報告)は既決。[復元の規定](../../../../requirements/17-second-release.md#削除したprojectの復元防止)は削除済みのProjectを扱う。存続中のProjectで、バックアップ取得後に確定した取消しや受付を復元後にどう確認するかは記載がない。

## Follow-up

- ④を要件に統合するときは、[ドラフトの未決一覧](../../../../archive/requirements/requirements-phase-2-draft.md#L24)と[報告収集の条件](../../../../requirements/17-second-release.md#awopに報告)にも反映する。
- ⑤の受け入れ例として、[取消しと訂正後の再報告](../../../../archive/requirements/requirements-phase-2-draft.md#L658)に古い世代からの復元を加える。取消し前の内容を収集せず、訂正後の報告を重複して受け付けないことを確かめる。最新の状態を確認できない報告は照合が済むまで収集を保留する案。
