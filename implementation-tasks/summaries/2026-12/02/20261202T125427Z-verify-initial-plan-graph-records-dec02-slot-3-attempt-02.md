# verify-initial-plan-graph-records-dec02 実行Summary

- Task: verify-initial-plan-graph-records-dec02
- Worker: slot-3
- Attempt: 293027fd-e1e3-432c-9f43-2ce7ce47ef13
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-02T12:54:27.773Z

## 実行結果

固定出力の41組を照合した。旧版・Rustともにキーは41件で、欠落・重複はなく、キー集合は一致した。受付結果は双方正常29件、双方拒否9件、旧版のみ正常1件、Rustのみ正常2件。15種類のグラフは双方正常8件、双方拒否7件だった。

## 変更Path

- なし

## 検証

- python3 [local path omitted] 指定どおり1回実行し、終了コード0。41組のキー、受付結果、保存欄、再送および表示名の照合結果を取得した。

## Findings

- 報告（未検証）: グラフ受付8件: graph-two-independent、graph-two-chain、graph-forward、graph-diamond、graph-fan-in、graph-omitted、graph-mixed-ids、graph-no-dependencies。拒否7件: graph-same-dependency、graph-unknown、graph-self、graph-cycle、graph-cycle-three、graph-same-task-id、graph-empty。
- 報告（未検証）: 照合対象の保存欄は edges、groups、impacts、plans、queued、repos、tasks、およびタスクの goal、groupMatches、id、kind、scope、state、title。差として出力されたのは受付3条件と保存したタイトル3条件。
- 報告（未検証）: 保存したタイトルの差3件: goal-twoTabs、goal-threeTabs、goal-jp。いずれも旧版・Rustとも受付。これはグループの表示名とは別の、タスク自身のタイトルの差。
- 報告（未検証）: 受付の差3件: goal-goalNELは旧版サービスが受付、RustはHTTP 409 REQUEST_CONVERSATION_TRANSPORT_RESULT_MISMATCH。title-tabとtitle-multilineは旧版サービスが入力またはサービス例外を送出し、RustはHTTP 200で受付。
- 報告（未検証）: 再送時に双方でduplicateとなったのは6件: reference、goal-twoTabs、graph-two-chain、graph-forward、graph-mixed-ids、reference-repeat。
- 報告（未検証）: グループレコードは旧版30件、Rust 31件。このうち表示名が保存された件数は旧版30件、Rust 0件。

## Follow-up

- なし
