# Finalizer 結果配送から保留処理を再開

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-11-26T12:23:22Z

## 実行結果

Finalizer の成功結果を保存した後、初回受理と同一結果の再送の両方から、同じ Project・Restore Generation・Snapshot の保留処理を再開する。継続処理が成功しない場合も保存済み結果を返し、既存の定期復旧に残す。旧形式の継続用チェックサムは、保存済みの内容と現在の証跡から組み立てた全内容が一致した場合に補正する。

## 変更Path

- `crates/awop-control-plane/src/runner_finalizer_queue.rs`
- `crates/awop-control-plane/src/runner_workflow_finalizer_{queue,recovery}.rs` と呼び出しに必要なモジュール

## 検証

- 定期復旧を停止した隔離環境で、初回配送からの受理と保存済み結果の配送を別々に検証した。継続済みの結果も再送して、同じ Push が一件だけ保存されることを確認した。
- 別のキー順で計算した旧形式のチェックサムを入力し、元の Commit と次の Push に同じ正規チェックサムが保存された。回帰試験では Actor を変更した継続内容が拒否された。

## Findings

先行 Worker の報告は差戻し。変更と検証は Coordinator が実施した。[配送・再送の静的比較](../../../2026-11/26/20261126T114725Z-cp-parity-finalizer-local-slot-3-attempt-01.md) は受け入れた。Jev の修正要否は再評価後も閾値未満であり、Coordinator が旧版コードと隔離 DB の結果に基づいて判断した。

## Follow-up

この記録の受入は結果受理から保留操作を再開する範囲に限る。実 Runner を介した Git 操作とサービス間の組み合わせは移植計画 G1 の対象。
