# control-restart-native-errors-review-20261108 実行Summary

- Task: control-restart-native-errors-review-20261108
- Worker: slot-1
- Attempt: 262423c9-52da-46d5-85e3-911fdd59d306
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-08T01:29:35.756Z

## 実行結果

候補差分と指定範囲のコード、チケット、保存済み検証記録を照合した。具体的な回帰は確認されなかった。実DBおよび境界をまたぐ検証は候補に対して実行されていない。

## 変更Path

- なし

## 検証

- shasum -a 256 candidate.patch validation.json および対象3ファイルの現行・before・after: 候補パッチと検証記録は指定ハッシュに一致。現行3ファイルはbeforeに一致し、before・afterはmanifestのハッシュに一致。
- git apply --check candidate.patch: 成功。差分は適用していない。
- 保存済みvalidation.jsonの確認: 両バージョンで各46 unit tests、選択されたtypecheckとlintの成功を記録。実DB実行はfalse。今回テストは実行していない。

## Findings

- 報告（未検証）: 対象チケットD2は再起動後の照合完了まで外部書込みを停止することを、R7は未確定reservationの照合と失敗時の停止を要求する。候補のsrc/control-server/workflow/controller-restart-reconciliation.ts:654では起動時にフェンスを初期化し、入力・依存先の失敗時にFAILEDへ移す。照合時の失敗も同ファイル:774でBLOCKEDとなり、外部書込みを許可しない。
- 報告（未検証）: 候補の同ファイル:425、:701では、reservation lifecycleの欠落と不正なfenceを入力エラー、依存先の同期throwまたはPromise rejectionをpersistenceエラーに分類する。依存先が入力エラーと同じ文言を投げても文言比較をしないため、入力エラーとして誤認しない。既定DB読み取り失敗も同ファイル:675でpersistenceエラーとなる。
- 報告（未検証）: 候補のlifecycle呼出しは操作の結果をPromise.resolveで包み、同じ位置でawaitする。startとreconcileAllそれぞれのin-flight Promiseの共有・解放処理にも差分はなく、今回の変更による順序や重複実行の回帰は確認されなかった。
- 報告（未検証）: 削除されるError familyのcode、name、識別関数の利用は、指定された呼出し元とテストの範囲では同モジュール内部と削除対象のmetadataテストに限られる。worker-launch-gate.tsとworker-task-proposal-production-composition.tsはfenceの判定結果を使用する。指定範囲外の消費者は確認していないため、その不在までは断定できない。
- 報告（未検証）: tests/unit/awop-04-02-D2-worker-launch-restart-reconcile.test.ts:160の既存read-orderテストは候補でも維持される。追加テストはlifecycle欠落、同文言の依存先拒否、不正なreservation fence、readScan拒否について分類とFAILED fenceを確認する。ただし既定の実DB読み取り障害自体を実行するテストではない。
- 報告（未検証）: 保存済み検証記録は実DB実行を否定しており、候補に対する実DBおよび境界をまたぐ検証の実行を示す証拠はない。R7の専用DB Integrationと越境否定系の受入条件は、この候補について未検証である。

## Follow-up

- 候補を実装・統合する担当者は、専用テストDBを使う対象Integrationと境界をまたぐ否定系を実行し、R7の受入条件を確認する。
