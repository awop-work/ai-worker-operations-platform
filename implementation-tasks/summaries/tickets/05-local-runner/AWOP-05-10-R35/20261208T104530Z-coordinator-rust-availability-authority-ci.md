# AWOP-05-10-R35 可用性の権限再確認と手動一時停止

- Worker: `coordinator`
- Attempt: 手動記録 `g2-f9c1ecf-regression-batch-v12`
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-12-08T10:45:30Z

## 実行結果

別Repositoryの追加、Browserサービスの再作成、Runnerの再接続の後も手動の一時停止が維持された。同じバージョンで同時に2回再開すると、1回が成功してもう1回は競合となった。再開の直後は `PAUSED`、現Sessionの接続照合後に `AVAILABLE`、次の再接続直後は再び `PAUSED` を確認した。

設定完了と接続照合の両入口で、Repository許可、Project紐付け、Repository、所属、操作権限、Runner、資格情報の失効・期限切れを拒否した。今の状態を保存した後に再評価しても拒否応答によるRunnerの更新は発生しなかった。登録解除と接続照合を並行させた場合も、解除後は再送を拒否した。

## 変更Path

- `crates/awop-control-plane/tests/runner_session_http.rs`

## 検証

- 新規の可用性3試験は同じ専用PostgreSQLで成功、失敗・スキップ0件。権限失効は8条件を確認した。
- Rustフォーマット、対象Clippy、候補のCI設定と基準ツリーへのパッチ適用検査が成功。

## Findings

- 旧 `control-plane@26d9455` の `runner-availability.test.ts:184-208,227-274` を対象に照合した。既存の旧セッション・旧世代・境界付近の実行証拠は前回までの試験結果を使った。 [旧ケースの照合](../../../2026-12/08/20261208T102357Z-review-g2-availability-transaction-f9c1ecf-slot-1-attempt-01.md)

## Follow-up

- G2統合候補の必須CIで実行を確認する。Heartbeatの30秒ちょうどのHTTP境界は、実行試験で時刻を固定していないためソース照合の証拠を使う。
