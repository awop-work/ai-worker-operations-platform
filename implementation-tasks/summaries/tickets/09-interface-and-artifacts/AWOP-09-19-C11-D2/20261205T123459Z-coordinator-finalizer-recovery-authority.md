# AWOP-09-19-C11-D2 再接続後のFinalizer結果

- Worker: Coordinator
- Attempt: 再開、定期復旧、画面への状態反映を確認
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-05T12:34:59Z

## 実行結果

認証済みの再開要求は、Runnerの現セッション、端末認証、Project Bindingを照合したうえで、新しいExecutionを作ってコミットする。旧Finalizer行は変更しない。有効と記録された旧Snapshotも、新しいExecutionの処理には利用できない。定期復旧は、成功結果を保存済みのFinalizerから後続処理を再開する。未取得、期限切れ、結果未保存の旧割当はこの対象に入らない。

旧Finalizer行を参照する画面では、割当が `CLAIMED` のままなら「実行中」として扱う。旧版が `SAFE_STOPPED` を保存した場合には安全停止として扱える。2026-12-05の専用DB比較で、この保存状態の差を確認した。[実DB比較](20261205T121837Z-coordinator-finalizer-reclaim-comparison.md)

## 変更Path

- 製品コードの変更なし。

## 検証

- `runner_task_receipt.rs@90d823e9:302–363` から `runner_task_resume.rs@10b203f9:177–231` まで、認証済み要求とコミット範囲を確認した。
- `verification_fence.rs@cebd3d58:3–46`、`runner_workflow_finalizer_recovery.rs@6bfc3291:122–151,581–608`、`browser_finalizer_read.rs@202eb0eb:250–270,381–389` を照合した。レビューの読み取り範囲外だった再開の入口と定期復旧もCoordinatorが補った。[レビュー報告](../../../2026-12/05/20261205T122918Z-review-r1-finalizer-resume-authoritative-transition-slot-1-attempt-01.md)

## Findings

- 切断前のExecutionからの更新とGit操作報告を拒否することは、Runner要件8.6と受入AC-08の条件である。旧割当の再発行や、旧Executionの結果を新セッションから受理する方法ではこの条件を満たさない。
- 期限切れだけでは実行や停止の有無は確定しない。Finalizer行を `SAFE_STOPPED` にするには結果本文、ID、ダイジェスト、配送日時も必要である。現行Sessionが正当な権限のもとで確認した復旧結果を扱う経路が残る。
- Jevの修正要否は9件とも `UNRESOLVED`。観察に含まれる実装や要件の一部はCoordinatorが上記のソースで確認した。次の照合対象は、現在のExecutionを使った復旧で、旧操作を再実行せずどこまで結果を確定できるか。

## Follow-up

- 受入AC-08を維持し、現Sessionの権限に束ねた実際の観察結果と旧割当を照合する条件を確定する。旧Executionの付け替えや、期限切れを根拠にした結果の確定はしない。
