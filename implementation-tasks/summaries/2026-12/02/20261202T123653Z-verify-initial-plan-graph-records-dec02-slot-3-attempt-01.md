# verify-initial-plan-graph-records-dec02 実行Summary

- Task: verify-initial-plan-graph-records-dec02
- Worker: slot-3
- Attempt: f2d8386e-1a8b-4ce9-b4f3-6a871ee1e04f
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T12:36:53.695Z

## 実行結果

指定コマンドを1回実行し、41組の集計と6条件の差を確認した。ただし、出力だけでは入力の欠落・重複、全保存欄の照合、表示名保存件数を確認できなかった。

## 変更Path

- なし

## 検証

- python3 [local path omitted] 終了コード0。41組の受付集計は旧版・Rustとも受理29、両方拒否9、旧版のみ受理1、Rustのみ受理2。グラフ15条件の集計はTrue 8、False 7。両版で再送が重複扱いになった条件は6。

## Findings

- 報告（未検証）: 差が出た全6条件は、保存したタイトルが異なるgoal-twoTabs、goal-threeTabs、goal-jp、受付が異なるgoal-goalNEL、title-tab、title-multiline。
- 報告（未検証）: 出力は41組と報告するが、各入力の識別子一覧を示さないため、欠落・重複なしとは確認できない。また、15グラフそれぞれの受付結果、全保存欄の照合結果、正常・拒否・再送・表示名の個別件数は出力されなかった。
- 報告（未検証）: 出力の受付集計は旧版のサービス例外とRustのHTTP応答の詳細を示さない。タイトル差はタスク自身の保存タイトルについての集計であり、タスクグループの表示名とは区別する。参照資料の単一例では表示名は旧版1件、Rust版0件だが、41組全体の件数ではない。

## Follow-up

- 固定済み結果の詳細を対象に、各入力ID、グラフ別受付、保存欄、例外・HTTP応答、表示名の件数を確認できる追加情報が必要。
