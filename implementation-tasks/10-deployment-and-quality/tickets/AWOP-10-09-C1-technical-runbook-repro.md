# AWOP-10-09-C1: 技術Runbookと第三者再現確認

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[10](../../../requirements/10-deployment-and-quality.md) 18
- 対応AC：AC-17、20.1、Release Readiness
- 親チケット：AWOP-10-09
- 依存：AWOP-10-09-C0

## 第1フェーズの終了（2026-12-14）

第1フェーズでの追加対応は不要と判断し、技術手順書の作業を終了した。別担当者による実環境での再現は未確認のまま記録する。

## 目的

Deploy、Restore、Rollback、Alert対応を技術Runbookへまとめ、実装担当以外が同じ結果を再現できることを確認する。

## 文書先行作成（2026-09-25）

Rollback / Recoveryの入口判断を `docs/dev/rollback-recovery-decision.md`、Backup Restoreの具体手順を `docs/dev/control-plane-recovery.md` へC0実地試験より先に文章化する。これはC1の第三者再現確認を完了したことを意味しない。C0で得た実測値と不足手順を反映し、実装担当以外の再現確認が成功するまで本Ticketは`TODO`を維持する。

Runbookでは、入口側に停止継続／Application Rollback／Forward修正／Backup Restoreの4分岐を固定し、Backup Restore選択後はRecovery Runbookへ一意に接続する。Recovery Runbookでは次を固定する。

- Integrity検証 → Safety marker → DB復元 → 削除記録再適用 → Artifact復元 → Restore Generation更新／旧状態失効 → Health／Migration確認 → Browser再ログイン → Runner再認証 → Checkpoint／Worktree／Local Git／Remote照合 → 再開Gateの順序
- RTO開始点=`recovery_started_at`
- RTO終了点=`resume_ready_at`
- Process起動／Health成功だけではRTO終了にしない
- 途中失敗ではSafety boundaryを解除して成功扱いにしない
- Secret、Credential、Raw LogをEvidenceへ記録しない

## 対象

- [ ] 技術Runbookを作る
- [ ] 実装担当以外が手順を実行する
- [ ] 不足手順を修正し再確認する

## 受け入れ条件

- [ ] 実装担当以外が同じ結果を得られる
- [ ] Release展示説明をこのRunbookへ混ぜない
- [ ] 新しい試験Frameworkを追加しない

## 検証

- [ ] Rollback / Recovery入口判断とRecovery Runbookの接続をC0実測へ照合する
- [ ] Recovery Runbookの手順・RTO測定点をC0実測へ照合する
- [ ] Runbook再現確認
