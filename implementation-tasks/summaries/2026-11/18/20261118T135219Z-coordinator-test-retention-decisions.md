# A 以外のテストの保持・廃止判定

初回判定の記録。「残す289本」は撤回し、[再監査による訂正](./20261118T140553Z-coordinator-test-classification-correction.md)に実行条件と判定保留を記録した。

- 担当 `coordinator`（手動調査）
- 対象 5リポジトリのテスト分類 B〜F
- 調査日 2026年11月18日

## 実行結果

[分類台帳](../../../../docs/audits/2026-11-18/test-suite-classification.md)の294本を再確認し、元の分類、個別の判定、代表ケース、実行先と条件を[保持・廃止判定台帳](../../../../docs/audits/2026-11-18/test-retention-decisions.md)に記録した。

| リポジトリ | 保持 | 条件付き廃止 | 廃止可 |
| --- | ---: | ---: | ---: |
| Control Plane | 237 | 3 | 1 |
| Runner | 40 | 0 | 0 |
| Web | 3 | 1 | 0 |
| Protocol | 0 | 0 | 0 |
| 仕様・ツール | 9 | 0 | 0 |
| **合計** | **289** | **4** | **1** |

## Findings

- 廃止可は Control Plane の `tests/integration/awop-09-06-runner-gate-scope-revocation.test.ts`。廃止されたProvider二重許可を要求し、現行にない `src/local-runner` のモジュール10件を参照する。現在の権限、Binding、Project分離、再送のテストは保持する。
- 条件付き廃止の4本は Control Plane の参加者削除、Project削除、C8手動統合確認のラッパーと、Webの承認Scopeラッパー。子テストのコンパイル・直接実行とDB／loaderの条件を維持してから外せる。
- RunnerのHost／Normal Checkpointはリース時計の1ケースが重複する。それぞれ異なる復旧経路を観測するため両ファイルを残す。Webの実ブラウザSmokeも固有の操作を持つため、起動経路を見直して保持する。

## 検証

固定Git treeとテスト宣言、直接import、コンパイルおよびCIの実行入口を照合した。局所実行では、Control Planeの22件とWebの38件がラッパー経由・直接の両方で成功し、Runnerの時計ケース2件が成功した。C8の実DB、実機、実ブラウザと全体CIは未実行。テストコード・CI設定は未変更。
