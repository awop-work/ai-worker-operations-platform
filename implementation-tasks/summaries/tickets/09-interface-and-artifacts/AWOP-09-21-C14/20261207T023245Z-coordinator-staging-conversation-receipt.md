# AWOP-09-21-C14 実行Summary

- Worker: `coordinator`
- Attempt: Stagingの既存会話依頼と署名Runner 0.2.3
- Outcome: `partial`
- Execution Repository: `control-plane`
- Updated At: 2026-12-07T02:32:45Z

## 実行結果

署名済みRust Runner 0.2.3を通常起動に戻し、既存登録でStagingのRust Control Plane `80a6048` に接続した。VPSは `awop-demo` の既存リポジトリへの受付通知を1件記録した。同じ再送キーで、実行指示がまだ作られていなかった既存の読み取り専用依頼を再開した。Runnerが指示を1件受領し、Control Planeが結果を1件適用した。結果は `SAFE_STOPPED`、理由は `RUNNER_UNAVAILABLE` だった。

## 変更Path

- なし。実機受入のため、通常起動に戻して既存依頼のみを処理した。

## 検証

- Runnerの登録状態、起動状態、接続、会話受付を公式CLIで確認した。更新直後は仕様どおり一時停止状態で、`awop-runner start` 後は接続と会話受付が有効になった。
- Stagingで既存依頼1件、接続中Runner1件、鮮度内の受付通知1件、指示受領1件、適用済み結果1件を確認した。
- 同じ依頼IDが返り、新規依頼と追加の実行指示は発生しなかった。TaskとLeaseは各0件。リポジトリへの書き込みは行っていない。
- Codexの現在の公式診断は `READY`、`AUTHENTICATED`。当該操作の段階を示す有効なローカル診断記録は見つからなかった。

## Findings

- 受付通知、依頼受領、安全停止結果の返送・保存は実機で成立した。個々の起動・実行失敗は上記理由コードでまとめられるため、当時の安全停止原因は特定できていない。
- 既存依頼の結果は確定済み。二重実行を避け、同じ操作を追加実行していない。
- AWOP-05-11の通常Runnerにおける一般Task実行は旧版の正式受入でも無効。今回の会話結果で一般Task成功、Lease照会、取消しを確認済みとは扱わない。G1の全体受入は保留する。

## Follow-up

- 追加の検証機会に備え、Providerの個別停止段階を記録できる最小の観測範囲を既存の方式から確認する。新たな依頼や同一操作の再実行は行わない。
