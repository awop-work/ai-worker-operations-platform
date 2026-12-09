# 通常接続が埋まった状態で連続Heartbeatを検証

- Task: AWOP-06-09-R4
- Worker: coordinator
- Attempt: 手動記録 `g2-f9c1ecf-regression-batch-v24`
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-08T15:51:45Z

## 実行結果

既存の予約接続の試験に、同じ認証済みRunner Sessionから異なる操作IDで送るHeartbeat 2件を追加した。同じSessionの版と最終Heartbeat時刻は2回進み、後続の停止結果・Lease解放の試験も成功した。

## 変更Path

- `crates/awop-control-plane/src/runner_result_safety.rs`

## 検証

- `queued_safe_stop_survives_restarts_and_releases_the_lease_once` を専用PostgreSQLで指定実行。初回はWeb受領の試験用所有者IDの不一致で失敗。既存Web試験のIDに揃え、影響した1件だけを再実行して成功1件、失敗・スキップ0件。先に通った取消しの試験は再実行しなかった。
- Rustのフォーマット、テストビルド、Clippy、パッチ適用検査が成功。

## Findings

- 旧TypeScriptの公開Heartbeatの実装もSessionを直接更新する。旧内部Queueが合成する固定IDを外部契約として扱う必要はない。既存の専用DB試験で、Lease失効、通常Result、Git操作監査、RunnerへのSafety行非露出、容量を占有した状態での受付、Cancelの生成からACKまでを確認済み。 [Worker報告](./20261208T154608Z-slot-2-attempt-01.md)

## Follow-up

- R4の旧DB試験は条件付き撤去候補。最終候補で必須Rust DB CIを実行する。
