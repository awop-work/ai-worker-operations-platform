# AWOP-04-13-C4 競合相手のキュー行とロールバック

- Worker: coordinator
- Attempt: 改訂6の再試行根拠
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-05T08:29:47Z

## 検証

既存の隔離PostgreSQLで、現行の復元世代に共有ロックを取り、合成プロジェクトに属するTaskとキューの `QUEUED` 行を同一取引に保存した。現在世代のキュー行は開始前0件、取引中1件だった。取引をロールバックし、キュー行と合成プロジェクトが各0件に戻ることを確認した。スキーマは `prisma/migrations`、挿入順は既存の `browser_auth_http.rs`（`9102fdef`）に基づく。

## Findings

前回はキューに空きがある状態でロック待ちを確認した。今回は外部キーを満たす実際のキュー行で、競合相手が最後の枠を占める試験データを作れることを確認した。`runner_conversation_delivery.rs`（`a57cf4ef`）では、グラフの保存、容量照合、受領結果の保存は同一取引に属する。

改訂6のWorker報告には公開HTTPの競合試験が0件だった。再試行理由のJev判定は `VALIDATION_GAP` で閾値未満。確認先の助言 `IMPLEMENTATION` も閾値未満だった。Coordinatorは競合相手の行とロックの根拠を確認したが、公開HTTPの結果と関連行を照合する試験は未実施。 [Worker報告](20261205T071721Z-slot-1-attempt-05.md) [前回のロック確認](20261205T073632Z-coordinator-last-slot-lock-observation.md)

## Follow-up

同じ隔離DBで公開HTTPを通し、先行取引の確定後に部分保存がないことと、取消し後に再送しても1件だけ登録されることを確認する。
