# R2-W04のレビュー修正と再開の検証範囲

- Worker: `coordinator`
- Attempt: 手動記録／R2-W04-review 01
- Outcome: `completed`
- Execution Repository: `spec`
- Updated At: 2026-12-17T06:52:41Z

## 実行結果

[レビュー](https://github.com/awop-work/ai-worker-operations-platform/pull/291#pullrequestreview-6384697541)の3件について、修正前の挙動、受け入れ条件、修正と試験を照合した。いずれも元のPRを更新した。マージと配布は行っていない。

- [Control Plane #204](https://github.com/awop-work/awop-control-plane/pull/204) `99ff3171574d`。[削除処理](../../../17-phase-2/tickets/AWOP-17-03-C7.md)はDB確定後に添付の実体を消去する。処理が中断しても、再起動後に対象を照合できる。
- [Runner #84](https://github.com/awop-work/awop-runner/pull/84) `fb8f4372de15`。[自動修正](../../../17-phase-2/tickets/AWOP-17-10-C8.md)が上限で止まると、本人の再指示があっても同じ実行では続行しない。
- [Web #70](https://github.com/awop-work/awop-web/pull/70) `c1b7775e128d`。[問い合わせの詳細](../../../17-phase-2/tickets/AWOP-17-19-C11.md)を定期的に再取得し、削除済みのプロジェクト名を更新する。

## 変更Path

`implementation-tasks/` 内の `17-phase-2/README.md`、`17-phase-2/tickets/`、`EXECUTION_ORDER.md`、`PHASE_2.md`、`TRACEABILITY.md`、`summaries/`。3件の完了記録を更新し、製品間の引き継ぎを実機検証と分けた。

## 検証

- 専用PostgreSQL 16への移行と削除のHTTP試験6件、Runnerの修正処理3件と工程20件、模擬APIを使うWebの試験20件が成功。各コマンドと結果は上記チケットの実装記録に記載。3件とも修正後のCIが成功し、各作業ツリーに差分はなかった。
- `git diff --check`、`tsc --noEmit` と `node check118.mts` による状態、依存関係、見積もり、進捗表と変更した参照の照合に成功。172件中98件完了。残りは通常作業59件と実機検証15件。
- awop-ops の `check-traceability`、`check-decision-mapping`、`check-open-decisions` は失敗。検査が想定する登録件数、決定IDなどの指摘は変更前と同一。

## Findings

削除対象の照合中は共有ロックで書き込みが一時的に待たされる場合がある。実際のS3への接続と本番データの削除は実施していない。停止前と同じ実行IDの試験は、再開の成功を示す根拠から外した。

## Follow-up

[本人の再指示と新しい実行の確定](../../../17-phase-2/tickets/AWOP-17-10-C3.md)を先に実装する。[新しい実行への引き継ぎ](../../../17-phase-2/tickets/AWOP-17-10-C9.md)で追加3回の上限と旧実行の結果の拒否を製品間で確認した後、[別ブラウザでの実機検証](../../../17-phase-2/tickets/AWOP-17-10-C6.md)に進む。
