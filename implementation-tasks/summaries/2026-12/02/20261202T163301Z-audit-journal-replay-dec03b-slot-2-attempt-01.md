# audit-journal-replay-dec03b 実行Summary

- Task: audit-journal-replay-dec03b
- Worker: slot-2
- Attempt: cc04aa52-81c8-40aa-bf63-9e80af2314cf
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-02T16:33:01.510Z

## 実行結果

TS版とRust版の両方にWorkflow結果の保存・再読込・照合の実装がある。ただし、実装の存在と通常起動からの到達性は別である。既存の移植調査は、固定Rust版の通常構成では命令取得・結果返送ループが動かないと報告している。本調査の読取範囲には通常起動の実装本体が含まれないため、その到達性をコードから独立に再確認する部分は未完了。

## 変更Path

- なし

## 検証

- git rev-parse --verify 84ab9b8; git rev-parse --verify f25d5bc; git showによる指定範囲の固定版確認: 両固定コミットを確認。一部の対象ファイルと既存試験を固定版で照合した。Gitは一時キャッシュを作れない警告を出したが、参照コマンドは結果を返した。
- 既存の比較資料と試験コードの読み取り: 新たな試験は実行していない。以下の件数や試験結果は既存資料・アサーションに基づく。

## Findings

- 報告（未検証）: 【通常起動の到達性】[findings.md]([local path omitted] は、TSでは通常起動から受領・再開を要求する一方、固定Rust版は実行ホストが渡されず受領要求をHTTP送信前に停止し、通常の命令取得・結果返送ループも動かないと報告する。[runner-workflow-command-handover.md]([local path omitted] はRustの実行ホスト呼出しを試験内の4か所とし、通常起動での結果配送・再接続後の永続状態を未確定としている。これは保存処理自体が存在しないという意味ではない。
- 報告（未検証）: 【TSの保存・再読込】固定版84ab9b8の[runner-task-ingress-durable.ts]([local path omitted] はtaskExecutionResultToJsonでWorkflowを結果に含め、durableResultInputでNOT_NOTIFIEDとして保存入力を作る。parseDurableTaskExecutionResultは保存結果のkindと命令を照合し、Workflowを元の命令で再検証する。Workflow命令のCOMPLETED結果に証跡がなければ拒否する。同版の[operation-journal.ts]([local path omitted] は受領時のpayloadDigest・taskId・context照合、結果記録、再読込、通知済み更新を実装する。
- 報告（未検証）: 【TSのidentityと試験】[runner-task-ingress-parsing.ts]([local path omitted] は命令のWorkflow traceをproject、repository、task、execution、operation、session、restore generation、runner、commandに照合する。[task-workflow-results.ts]([local path omitted] はoperationIdから安定したresultIdを作り、stage・全traceおよび該当する結果IDを検証する。[unit試験]([local path omitted] は保存形式の往復と古いcontractの拒否を、同157行以降は受領時のidentity不一致を確認する。[integration試験]([local path omitted] は注入されたホスト・OS境界と模擬HTTPでclaim、503後の同一結果再送、Journal replayを確認する。これは製品の通常起動や実サービスへの配送を実証する試験ではない。
- 報告（未検証）: 【Rustの独立実装と試験】固定版f25d5bcの[state/journal.rs]([local path omitted] はread_result、replay_result、record_resultを持ち、replay時にdigestとcontext、受領時にtaskIdを照合する。[transport/task_result.rs]([local path omitted] のbuild_resultは現在のsession・runner・generationと、発行Workflow・保存Workflow・ResultEvidenceの一致を検証する。operationId由来のresultId生成も独立にある。同固定版transport/message.rsのtask_result_requires_exact_durable_replay_and_current_session試験は再送本文、通知状態、scopeとsessionの拒否を、task_workflow_cannot_complete_or_notify_without_the_same_durable_evidence試験は不一致証跡の拒否と保存結果の再読込を確認する。ただし後者は注入したEvidenceと合成結果を使う。
- 報告（未検証）: 【既存の比較結果】[runner-journal-transitions.tsv]([local path omitted] と[functional-audit.md]([local path omitted] は、30種類の旧保存状態からのJournal操作1,530条件で戻り値と再読込した保存内容が一致したと記録する。これはJournal部品の比較であり、Workflow結果が通常起動からそこへ到達する証拠ではない。
- 報告（未検証）: 【保存直前200条件】[runner-workflow-result-before-journal.tsv]([local path omitted] と[説明]([local path omitted] では、5段階の合成プロセス結果200条件中165条件で保存状態とWorkflow結果の有無が一致。差の35条件は開始前なのに完了とした25条件と、開始済みの完了・失敗にRELEASE_BLOCKERを添えた10条件。後者でRustはWorkflowを除去し、完了を失敗にする。これらの組合せの通常実行での発生や実配送は未実証。

## Follow-up

- 通常起動からの到達性を独立に確定するには、固定版の起動・実行・結果送信実装と、その経路を通る試験を読取範囲に追加して確認する。
- 通常起動での保存後再接続・再送を確定するには、実際の起動構成を使った局所試験の証拠が必要。今回の依頼は読み取り専用のため実施していない。
