# AWOP-09-19-C11 実行Summary

- Worker: Coordinator
- Attempt: 手動確認
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-05T17:34:49Z

## 実行結果

READ・CONFIRMの検証フェンスと本番のルート登録を照合した。Control PlaneのRunnerルートに登録済みで、本番はHTTPSのRunner設定から組み込む。CONFIRMは現行セッションと旧割当を照合し、最新の承認済みContract、検証Snapshot、Impact Map、Worktreeを操作する権限を再確認して証拠を保存する。

## 変更Path

- なし。

## 検証

- 保存済みの専用PostgreSQL試験結果を確認した。同一観測の再送は同じ証拠IDで、旧割当は不変。試験は再実行していない。
- control-plane の `main.rs@aafd2669`、`http.rs@a7592ecf`、`runner_session.rs@8d2778f3`、`verification_fence.rs@f4a0d99d`、`runner_workflow_finalizer_recovery.rs@6bfc3291` を静的に確認した。委任レビュー2件は本番構成が範囲外で部分報告だったため、Coordinatorが構成を確認した。

## Findings

- 既存の継続処理は通常の配送で成功した `DELIVERED` を参照する。新しい照合証拠を利用する経路はなく、確認済みの段階を再開後に飛ばせる状態には達していない。
- control-plane の `runner_finalizer_queue.rs@7cba8953` は `REMOTE_STATE_UNKNOWN` を伴う既存の配送を `SAFE_STOPPED` として保存する。Recovery候補は結果のない `CLAIMED` だけを選ぶため、既に不明を報告済みの操作は取得できない。
- runner の `runtime/execution.rs@86309099` と `runtime/lease_stop.rs@da2f7687` では、通常Taskの停止Checkpointを所有TaskのLease喪失から作る。通常のFinalizerはTask所有者がなくLeaseを保持しない実行枠で動くため、Finalizerだけが切断した際に停止Checkpointを作る経路は確認できなかった。停止証明を持たない旧操作の再開は保留する。

## Follow-up

- Runnerの停止済みCheckpointから読み取り照合を接続する。Finalizerだけが切断した場合の停止証明と、検証済みの証拠を再開に使う経路は、それぞれ既存の所有権・状態遷移を守って検証する。
- Control Planeで、正規に保存済みの `REMOTE_STATE_UNKNOWN` だけを現在の認可下で読み取り照合できるようにする。旧割当と結果は保持する。
