# AWOP-17-05-C4 実行Summary

- Worker: `coordinator`
- Attempt: 手動記録／01
- Outcome: `completed`
- Execution Repository: `workflow`、`control-plane`
- Updated At: 2026-12-18T06:04:19Z

## 実行結果

[Workflow #9](https://github.com/awop-work/awop-workflow/pull/9) をサーバーに固定し、調査結果を受け取った時点で元の実装チケットを再判定する処理をつないだ。担当、受領状態、チケットIDを維持する。実装は自動開始しない。

## 変更Path

- awop-workflow の `src/execution_result.rs`、`src/execution_result/done/reflection.rs`、`src/runner_receipt.rs` と対応試験。
- awop-control-plane の `crates/awop-control-plane/src/runner_task_liveness.rs`、`crates/awop-control-plane/src/runner_task_workflow_replay.rs`、`crates/awop-control-plane/src/runner_task_receipt.rs` の試験、Workflowの固定版と同梱コード。

## 検証

- 専用PostgreSQL 16で調査結果の到着と中止の競合、担当者の有無、古い計画、変更不要、追加調査、判断待ち、依頼範囲を超える更新の拒否を確認した。
- WebとCLIの受領処理をそれぞれ呼び出し、サーバーのHTTP処理へ調査と監督の結果を再送した。元の実装ID、担当、待ち行列と受領状態を照合した。
- 受領を解除した操作の再送は失効扱いとなり、実行が復活しない。実行だけが先に無効になった場合も専用DBで確認した。

## Findings

- Web受領時の期待版を保存済みの指示から読み出し、結果処理にサーバーの実行枠の設定を渡した。反映記録と調査の版が合わない場合は受領できない。
- Workflow `35fd951057e7` で同一操作の判定と実行の失効を分けた。検証には合成した結果を使用した。

## Follow-up

- 実際のAIと端末を使った受領から結果返送までの確認は実機検証で行う。
