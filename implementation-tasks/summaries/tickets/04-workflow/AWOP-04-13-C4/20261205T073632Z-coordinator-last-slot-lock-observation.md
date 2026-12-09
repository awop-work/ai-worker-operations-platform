# AWOP-04-13-C4 初期計画のキュー競合試験

- Worker: coordinator
- Attempt: 改訂6の照合と隔離DBの検証
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-05T07:36:32Z

## 実行結果

改訂6のWorker報告には公開HTTPの競合試験がなく、対象のテストは0件だった。再試行に必要な試験データの後処理と、PostgreSQLでロック待ちに到達したことを観測する方法を確認した。 [Worker報告](20261205T071721Z-slot-1-attempt-05.md) [調査報告](../../../2026-12/05/20261205T072136Z-review-c4-existing-fixture-cleanup-slot-1-attempt-01.md)

## 変更Path

なし。

## 検証

- 既存の隔離PostgreSQLで `psql` の3接続を使った。現行世代の行に2接続が共有ロックを取り、後続の `FOR UPDATE NOWAIT` が拒否された。その取引をロールバックした後の `FOR UPDATE` が待機し、3接続目の `pg_stat_activity` と `pg_blocking_pids` は先行接続を待機元として特定した。先行取引をロールバックすると待機側が同じ世代のロックを取得した。すべてロールバックし、行の書き換えは行っていない。
- `request_initial_plan_store.rs`（`2ef2467b`）に対象試験が追加されていないことを確認した。既存の直接保存試験に含まれる処理中の受領記録を公開HTTPの試験に流用すると、容量判定の前に拒否される。受領記録は公開経路で作る。
- `git diff --check` は成功した。公開HTTPを通した容量競合と再送の試験は未実行。

## Findings

再試行のJev判定は `VALIDATION_GAP` 0.62。確認先の助言 `VERIFICATION` も閾値未満だった。Coordinatorは実DBで競合待機の観測まで確認した。残るのは、公開HTTPで最後の枠を争い、先行取引の確定と取消しがそれぞれキューと関連データにどう反映されるかを検証する試験。

| 調査の指摘 | Jevと次の確認先 | Coordinatorの判断 |
|---|---|---|
| 1. 削除一覧の参照 | UNRESOLVED 0.37、要件 | `browser_deletion.rs` の再公開を確認した。同じcrate内の試験で使える。 |
| 2. 削除順 | UNRESOLVED 0.33、実装 | `project_deletion.rs` の順は対象行に適用する。別の機能の行は試験で作らない。 |
| 3. 異常時の後処理 | UNRESOLVED 0.36、実装 | 子タスク終了後に、作成したIDの行だけを親テストから後処理する。実装は未確認。 |
| 4. 試験の識別子 | REQUIRED_FIX 0.36、実装 | `runner_session_http.rs` の既存方式で、実行ごとに異なるIDを割り当てる。 |
| 5. 監査 | REQUIRED_FIX 0.48、実装 | 削除一覧に監査は含まれない。初期計画で監査が作られないことを試験の対象に含める。 |
| 6. 受領記録 | REQUIRED_FIX 0.47、実装 | 処理中の受領記録を事前に入れず、公開HTTPから保存する。 |
| 7. 公開入口 | UNRESOLVED 0.33、実装 | `runner_session.rs` の既存ルートで認証と保存を確認する。 |
| 8. 共有ロック | REQUIRED_FIX 0.52、実装 | 先行側が `FOR SHARE` を保持しても後続側が同じ共有ロックを取得できることを実DBで確認した。 |
| 9. 待機の観測 | UNRESOLVED 0.45、検証 | 実DBでNOWAIT後の別取引とブロック元を確認した。公開HTTPに結び付ける試験が残る。 |
| 10. 枠を使う先行取引 | UNRESOLVED 0.72、助言なし | 別Projectの先行取引に枠を持たせる。検証対象のキューは公開HTTPで作る必要がある。 |
| 11. 実行可能な試験 | UNRESOLVED 0.35、検証 | 公開HTTPの対象試験が0件であり、受け入れ条件は未達。 |

調査指摘の次の確認先の助言は、回答がないものを除き全件で閾値未満だった。

## Follow-up

確定と取消しを一つの試験で検証する。応答とキューだけでなく、関連する計画、影響、結果の部分書き込みと再送時の重複も確認する。
