# AWOP-05-10-R35 Runner可用性の読み取り試験

- Worker: `coordinator`
- Attempt: 手動記録 `g2-f9c1ecf-regression-batch-v10`
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-12-08T10:28:08Z

## 実行結果

Runnerの受領意思の初期値を確認し、3種類の意思それぞれについて可用性を並行して取得した。現在の接続でHeartbeatが新鮮なときは `PAUSED` を表示した。Heartbeatが古い、未来である、世代が異なる、Sessionがオフライン・終了済み・欠落という条件では `OFFLINE` を表示した。読み取りによりRunnerやSessionは変わらなかった。

## 変更Path

- `crates/awop-control-plane/tests/runner_session_http.rs`
- `.github/workflows/ci.yml`

## 検証

- `runner_availability_reads_require_a_live_current_session_and_preserve_state` は専用PostgreSQLで1件成功、失敗・スキップ0件。Heartbeatは29秒前と31秒前で確認した。
- Rustフォーマット、対象Clippy、CIのYAMLとシェル構文、基準ツリーへのパッチ適用検査が成功。

## Findings

- 30秒ちょうどを含む条件は固定基準版の `browser_availability.rs` の `BETWEEN` を確認した。この時刻のHTTP試験は未実施。 [旧ゲートの照合](../../../2026-12/08/20261208T102357Z-review-g2-availability-transaction-f9c1ecf-slot-1-attempt-01.md)

## Follow-up

- 受領とPAUSEの両順序、HeartbeatとRECONCILEの競合、設定後の権限失効を、旧ケースの受入条件にそろえて確認する。
