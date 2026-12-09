# AWOP-06-09-R4 切断済みCancelと配布前の排出

- Worker: `coordinator`
- Attempt: 手動記録 `g2-f9c1ecf-regression-batch-v8`
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-12-08T10:14:56Z

## 実行結果

専用PostgreSQLで、旧Sessionを閉じた後に同じRunnerを新しいSessionで接続した。Safety Workerの取得上限を1件にしても、先に保存された切断済みCancelは新しいSessionに配信されず、後から保存された別TaskのCancelがSTOPを1件発行した。

## 変更Path

- `crates/awop-control-plane/src/runner_safety_cancel_test.rs`
- `.github/workflows/ci.yml`

## 検証

- `offline_cancel_cannot_retarget_and_does_not_starve_a_connected_cancel` の指定実行は1件成功、失敗・スキップ0件。
- 同じ試験DBで `awop-db check-drain-local` を実行した。有効なExecutionとLeaseがともに0件でも、切断済みSessionのSafety行1件が `PENDING` の間は排出を拒否した。
- Rustフォーマット、Clippy、CIのYAMLとシェル構文、基準ツリーへのパッチ適用検査は成功。GitHub上のCIは未実行。

## Findings

- 旧 `control-plane@26d9455` の `queue-repository.ts` は、閉じたSessionへCancel用STOPを発行せず、そのSafety処理をACKする。移植版 `f9c1ecf` の `safety_outbox.rs` は、切断済みSessionの行を配信候補から外して保持する。今回の試験は保存済み `CANCELING` とQueueから開始した。
- 旧版の通常画面または公開APIから内部の取消し受付を呼ぶ経路は、固定版のソース照合で確認できなかった。今回の排出拒否はローカルの試験結果で、Stagingの稼働データは照合していない。 [旧受付経路の照合](../../../2026-12/08/20261208T100806Z-review-g2-cancel-ingress-reachability-f9c1ecf-slot-1-attempt-01.md)

## Follow-up

- 旧版のオフライン取消し完了時に保存される状態と、Rustの再接続時に揃えられる証拠を照合する。 [取消しと再接続の要件](../../../../../requirements/07-conflict-and-gates.md)
- 実DB試験をG2の最終候補に含め、対象PRの必須CIで検証する。
