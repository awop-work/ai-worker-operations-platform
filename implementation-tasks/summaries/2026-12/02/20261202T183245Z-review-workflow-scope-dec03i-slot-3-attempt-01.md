# review-workflow-scope-dec03i 実行Summary

- Task: review-workflow-scope-dec03i
- Worker: slot-3
- Attempt: fc02b6e6-d716-4894-9357-84d57efb2576
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T18:32:45.783Z

## 実行結果

固定版 26d9455 と 81a55d6、および既存比較を照合した。範囲変更の承認待ち・再送は既存実測を再利用できる。子タスク提案と親の部分継続は旧版の構成条件を分けて判定する必要がある。スコープ包含の全入力、および承認後の保存値の再利用は同一入力での比較が不足している。

## 変更Path

- なし

## 検証

- git rev-parse 26d9455 81a55d6: 両固定版を確認。ソースは git show と git grep で読み取った。テストや実環境操作は実行していない。
- 既存比較記録の確認: workflow-result-shapes.md、workflow-scope-change-approval.tsv、closure.md、standalone-capabilities.md 等の記録を再利用した。新たな同一入力比較は実施していない。

## Findings

- 報告（未検証）: 事実・scope-inclusion.ts: 旧 evaluateScopeInclusion は Contract・Plan・Task の包含、禁止範囲、Project と Goal・constraints・nonGoals を検査し、理由を返す。製品では Plan 保存時に task-plan-repository-storage.ts:291,311、Explore／Implementation の命令・結果や評価入力でも使われる。Rust は runner_workflow_explore_result.rs:372 の followup_scope で Plan・Contract 内と禁止範囲を検査し、runner_workflow_explore_done.rs:196、runner_workflow_implementation.rs:246 などが呼ぶ。Explore の後続 Task では metadata も runner_workflow_explore_done.rs:150–166 で検査する。これは共通関数全体や Plan 保存境界の同等性を示すものではない。旧 tests/unit/awop-03-06-scope-inclusion.test.ts:371,430,456,496,525 の理由・正規化を含む入力と出力、Plan 保存状態の Rust 側対応が不足する。
- 報告（未検証）: 事実・scope-expansion-proposal.ts: 旧 createScopeExpansionProposal は要求範囲と既存範囲の重複、Contract 内外、変更された Contract 項目、停止・継続範囲を判定する（同ファイル:283,324）。旧製品 task-workflow-production-input.ts:120–144 は現在の Task 全範囲を dependent、continuable を空にして呼ぶ。Rust runner_workflow_task_proposal.rs:10–48 で入力を検査し、runner_workflow_scope_gate.rs:16–81 で現行データから分類、同:120–182 で WAITING、提案 Evidence、Gate、CHECKPOINT 命令を保存する。
- 報告（未検証）: 比較判定・範囲変更の初回と再送: 既存 workflow-scope-change-approval.tsv と workflow-result-shapes.md:129 の契約内・契約外の各初回／再送では、両版とも HTTP 204、適切な承認者と Gate、承認対象13項目、元範囲の予約、CHECKPOINT 1件が一致した。元 START 命令は旧 ACKNOWLEDGED、Rust SENT という差がある。同記録の scope-stop-checkpoint-storage.tsv では正式な CHECKPOINT 完了通知後、旧版にチェックポイントと確認済み Evidence が各1件残り、Rust には追加されない。これは承認待ちの一致とは別の保存差である。
- 報告（未検証）: 事実・child-task-proposal.ts: 旧 createChildTaskProposal は親のサーバー管理責務と Worktree、依存関係、Contract と親範囲を確認し、契約外は実行不可の REQUESTER_REAPPROVAL、契約内は CREATE_CHILD_TASK を返す（同ファイル:369,470–563）。既存 closure.md:77–87 によれば、旧 Supervisor に提案処理を組み込んだ構成では予約・子 Task・依存を保存できるが、旧の既定の依頼処理はその機能を注入しない。Rust runner_workflow_task_proposal.rs:51–138 は CHILD_TASK_REPLAN の形と範囲を検査し、runner_workflow_explore_continuation.rs:331–365 は結果・Evidence を保存して Supervisor に渡す。これだけでは旧の子 Task 作成候補の生成・適用と同等とはいえない。
- 報告（未検証）: 事実・parent-task-replan-waiting.ts: 旧 evaluateParentTaskReplanWaiting は永続化を行わず、依存グラフ、継続可能／依存範囲、親 WAITING 遷移、子作成と予約保持の計画を返す（同ファイル:728–825）。旧 tests/integration/awop-07-10-c1-parent-replan-waiting.test.ts:101–154 は部分継続と全範囲待機を直接検査する。限定した workflow／persistence の検索では旧製品からこの関数を直接呼ぶ箇所を確認できず、通常製品経路と断定できない。
- 報告（未検証）: 比較判定・子と親の再計画: 既存 closure.md:79–87 は、旧の提案機能を組み込んだ構成では子 READY、予約確定、親子と前提の依存保存、および部分継続が可能と記録する。Rust の Supervisor 再計画は提案を利用し、EXPLORE では親範囲の調査子と依存を作るが、同じ提案を適用して実装子を作り、独立範囲を継続する経路は確認されていない。これは旧既定構成に存在した機能の退行と同一視せず、組込み構成との差として扱う。
- 報告（未検証）: 未確定・保存値の再利用: Rust の範囲変更 Gate は proposalInput、proposal、approvalTarget を保存するが（runner_workflow_scope_gate.rs:141–173）、承認後にそれらを検証・再利用して拡張範囲を再開する対応は特定できていない。既存 standalone-capabilities.md:10 も旧 scope-expansion-resume.ts の通常入口と Rust の対応を未特定としている。verdict-details.md:70 の通常再開 API に関する拒否条件は、この未確定を解消しない。

## Follow-up

- スコープ包含の未比較分は、旧テストの Contract・Plan・Task、禁止範囲、Project、Goal・constraints・nonGoals の入力を対応する Rust 製品入口に与え、受理／拒否、理由または公開エラー、正規化値、Plan・Task の保存状態を同じ境界で照合する。
- 承認後の再利用は、保存済み Gate・提案 Evidence・承認対象、現在の Contract／Map／競合／Execution と承認判断を入力に、再開応答、新 Execution・範囲・予約・CHECKPOINT の保存状態を両版で比較する。旧単独関数と通常製品入口の区別を維持する。
- 子提案の追加比較では、旧の既定構成と提案処理を注入した構成を別々に用意し、同じ親責務・Worktree・範囲・依存・予約・Task version を入力として、候補分類、子 Task、依存、親状態、予約、および stale 時の保存有無を確認する。
