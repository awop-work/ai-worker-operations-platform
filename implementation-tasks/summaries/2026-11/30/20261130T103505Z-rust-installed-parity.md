# 通常起動したRust Runnerの移植差分

- 担当 Coordinator
- 記録時刻 2026-11-30 10:35 UTC
- 対象 Runner、Control Plane、Protocol
- 状態 G1・G2は部分検証。全機能の移植受入は未完了。

## 比較した配布版

旧Runnerの `84ab9b8` とRust版の `f25d5bc` で、インストール後の常駐サービスから実際に呼ばれる処理を照合した。Mac上の署名済み0.2.1は後者にCLI利用可否の報告を追加した版で、その差分は通常タスクの実行処理を接続していない。StagingのControl Planeは `81a55d6`。署名済みRunnerによる認証付きの通常一覧は成功し、`awop-demo` は0件だった。VPSでは接続が有効で、受付意思はENABLED、実効状態はPAUSED、実行中は0件だった。

## ソースで確認した差分

| 操作 | 旧TypeScript版 | 署名済みRust版 |
| --- | --- | --- |
| 通常タスクの受領・再開 | [CLIの受領要求と受理後の保存](https://github.com/awop-work/awop-runner/blob/84ab9b8/src/runtime/main.ts#L1142)を、登録済みセッションから実行できる。サーバーが受理するかは別途判定する。 | [通常起動時の構成](https://github.com/awop-work/awop-runner/blob/f25d5bc/crates/awop-runner/src/runtime.rs#L666)はタスク実行ホストを渡さず、[受領と再開の分岐](https://github.com/awop-work/awop-runner/blob/f25d5bc/crates/awop-runner/src/runtime.rs#L1103)でHTTP送信前に停止する。通常命令の取得と結果返送のループもこの構成で起動しない。 |
| 判断待ちへの回答 | [CLIの回答処理](https://github.com/awop-work/awop-runner/blob/84ab9b8/src/runtime/cli-task-coordinator.ts#L821)は、保存済みの受領記録、本人、現在のセッション、対象の判断依頼を確認して回答を送る。 | [回答の分岐](https://github.com/awop-work/awop-runner/blob/f25d5bc/crates/awop-runner/src/runtime.rs#L1019)は選択肢の送信時に実行ホストの準備を要求する。選択肢を閲覧する経路とは条件が異なる。 |
| Finalizerの手動開始・新規割当の取得 | [常駐サービス](https://github.com/awop-work/awop-runner/blob/84ab9b8/src/runtime/remote-cancel-production-host.ts#L1559)がFinalizerと取得ループを組み立て、CLIからの開始も接続する。 | [手動開始](https://github.com/awop-work/awop-runner/blob/f25d5bc/crates/awop-runner/src/runtime.rs#L983)と[新規割当の取得](https://github.com/awop-work/awop-runner/blob/f25d5bc/crates/awop-runner/src/runtime.rs#L1147)は通常起動で供給されない実行ホストを必要とする。 |
| 再接続後の未通知Finalizer結果 | [保存した結果](https://github.com/awop-work/awop-runner/blob/84ab9b8/src/execution/runner-finalizer-ingress.ts#L208)は、復元世代が一致する現在のセッションで再送し、受理されたら通知済みにする。 | [再送対象の選別](https://github.com/awop-work/awop-runner/blob/f25d5bc/crates/awop-runner/src/runtime/installed_finalizer.rs#L45)で保存時のセッションIDまで照合する。同じ世代でも接続IDが変わると、その確定結果は自動再送から外れる。 |
| 初回解析でAIが作る影響範囲の提案 | Runnerの所有者がAI CLIを設定すると、[提案を生成して草案に追加](https://github.com/awop-work/awop-runner/blob/84ab9b8/src/initial-analysis/runner.ts#L795)する。 | 静的解析の草案は作成するが、[通常の草案生成と送信](https://github.com/awop-work/awop-runner/blob/f25d5bc/crates/awop-runner/src/analysis/handler.rs#L230)に提案の生成処理がない。[配信用の変換](https://github.com/awop-work/awop-runner/blob/f25d5bc/crates/awop-runner/src/analysis/draft.rs#L219)も提案付きの草案を拒否する。 |

通常のAI CLIによる作業成功は旧版の実行結果としても確認できていない。受領要求を送る処理と、OSの実行制限を満たして作業を開始する処理には別々の前提がある。[Runnerの実行要件](../../../../requirements/05-local-runner.md#87-local-runnerの実行境界)

## 配布版に残る差分とローカル検証

- 会話の計画リビジョン `1` と `1.0` を異なる再送とみなす配布版の差分について、RunnerとControl Planeの作業ツリーでRust依存と配布メタデータをProtocol `37b6880` に更新した。旧TS比較用の依存は保持した。RustのHTTP契約試験3件が成功した。[修正前後の再送照合](20261130T064900Z-g1-first-analysis-g2-route-inventory.md#protocolの配布差分)
- 署名版が未知のトップレベル引数で存在しない旧JSを呼ぶ差分を、Runnerの作業ツリーで修正した。未知の引数と引数なし直接起動を、バイナリを起動する2件のRustテストで確認した。ワークスペースの通常試験は成功し、既定の除外4件はこの実行の対象外。今回の修正は未配布。
- Runner登録解除の旧DB試験3件をRustへ移植した。テストデータの片付けで自動生成されたプロジェクト設定の削除順を修正し、使い捨てPostgreSQL 16に80件の移行を適用した。途中失敗のロールバック、セッション接続との競合、資格情報更新との競合は各1件成功、スキップ0件。
- Explore完了後の `NO_ACTION` では、判断前のIN_PROGRESS、同じ結果と内容が異なる再送、関連行数を実DBで確認した。ほかの3分岐まで同等のRust試験がそろったとは判定していない。

## 未確認

Control Planeは配布版でHTTPメソッドとパス97件の一致を確認済み。認可、DBの更新、再送、再起動後の復旧について97件すべての同等性は未確認。結果受領後の処理には旧TSの専用DBテスト11ケースがあり、Rustでの対応範囲はケースごとに異なる。今回のソース照合は全機能の監査完了を意味しない。[結果返送後のテスト照合](./20261130T082900Z-g2-result-continuation-parity-slot-1-attempt-01.md)
