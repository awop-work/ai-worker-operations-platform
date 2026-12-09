# review-legacy-ai-workflow-recovery 実行Summary

- Task: review-legacy-ai-workflow-recovery
- Worker: slot-1
- Attempt: c4dbb8fc-0828-42d5-b249-ef7b4041a036
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-04T16:43:42.671Z

## 実行結果

旧AI CLIコマンドの実発行経路と承認形状を特定した。既存のdirty Worktreeを安全に再取得する経路を提案するが、現行コードでは旧checkoutの完全性を証明する手段を確認できず、実装可能性は未検証。

## 変更Path

- なし

## 検証

- 指定されたソース範囲とGit履歴の読み取り: 実施。Runner HEADは1699715a3367d5f2b5e7314d115b98911a1da718、対象Rustファイルには未コミット差分がある。Control Plane HEADは3dc0c73554354d78095da29ef63d72f339b6bad8。テストや実装は実行していない。

## Findings

- 報告（未検証）: 観測: Control Planeの実際のSTART発行は src/control-server/workflow/task-workflow-production-input.ts:186 で有効なClaim、Lease、Runner Session、Repository許可と plan.approvedContractVersionId == execution.contractVersionId を確認する。同:226で taskContractVersion を {projectId, contractVersionId, versionNumber, contentDigest, contract} として構築し、同:237-287で taskPlan、execution と共に schemaVersion 1 の workflow.input に入れる。同:295-296で {repositoryId, taskKind:'AI_CLI', command:'codex'|'claude', workflow} を発行する。対象ファイルの直近変更コミットは e093d39b45979b5e05303a6bb7f6600b8e4b0c6f。
- 報告（未検証）: 観測: 承認は taskContractVersion.approved または status の存在を前提としない。src/control-server/workflow/implementation-worker-command/implementation-worker-command-contract.ts:465-488 はそれらが存在する場合に限り検証し、正規化結果から除く。同:643-645はplanとexecutionのContract ID一致を要求する。同:752-758でこれらを出力する。
- 報告（未検証）: 観測: Runnerの実行経路は src/execution/runner-task-ingress.ts:271-294,415-443 が認証済みコマンドを受け、実行前にjournalへ渡す。src/execution/runner-task-ingress-durable.ts:163-190 は intent を {action:'EXECUTE', commandId, kind:'AI_CLI', command, args, workflow} とし、operationId、payloadDigest、taskId、executionId、sessionId、restoreGeneration、operationKind:'COMMAND' を保存する。src/runtime/task-workflow-dispatch.ts:24-47 は実際にCLIを起動する。journal writerの直近変更コミットは 8b19f239580201c5b686fb65d7850c9439cbde6f。
- 報告（未検証）: 観測: 現在の crates/awop-runner/src/recovery/local.rs:108-163 は旧EXECUTE行からworkflow traceとCLI名を選び、matching_workflowおよびapproved_contractの結果が保存済みtaskContractと一致することを要求する。crates/awop-runner/src/runtime/lease_checkpoint.rs:52-135 はtrace全体をjournal identityに結び、Contract ID・番号・digestと契約本文を照合する。旧STARTのplanとexecutionの承認フェンスが揃えば、approved/statusがなくても受け入れる。既存のREPOSITORY_COMMAND checkpoint fixtureは保存形式の証拠であり、旧AI CLIの発行証拠としては扱わない。
- 報告（未検証）: 観測: crates/awop-runner/src/repository/system_worktree.rs:283-323,349-365 ではready markerがない旧checkoutはindexがHEADと一致し、作業ファイルもcleanであることを要求するため、stagedかつunstagedの旧Worktreeは復旧観測時点で拒否される。marker付きの場合はindexの読み取りを確認し、dirty状態を許す。通常のWorktree取得は crates/awop-runner/src/runtime/worktree_host.rs:144-162,166-216 と repository/worktree.rs:574-705 の現在の認可と決定的な所有範囲を通る。
- 報告（未検証）: 観測: 現行の crates/awop-runner/src/repository/git.rs:57-92,436-440 のSystemGitは環境と一部設定を制限するが、実Repositoryのlocal configurationを読み得る。特にstatusはclean filter等の実行に関係し得るため、このまま安全なdirty検証として転用できない。digestは同:339-395でstatus、index entries、変更ファイルの無変換hashを含むが、それだけで旧checkoutが初めから完全にmaterializeされていた証明にはならない。
- 報告（未検証）: 提案: 復旧専用の認可を作り、現行の事前検証がmarker欠如で止まる箇所を専用の非破壊観測に置き換える。認証済みRESUME応答を RecoveryAuthorization::resumed_execution で旧実行・新session・新executionに結び、応答後に停止、journal、checkpoint checksum、binding、決定的なWorktree pathとbranch、Git登録、filesystem identityを再検証する。現在の task_cli.rs:356,415-430 は応答前後の検証とcheckpoint退役を行うので、退役前にこの専用検証と永続化を完了させる必要がある。
- 報告（未検証）: 提案: 検証には実Repositoryの実行可能な設定を読まない隔離Git環境と読み取り専用の実index、私有コピーのindexを使い、HEAD、index entries、tracked・untracked作業ファイルの内容をcheckpoint digestと照合する。indexや作業ファイルにcheckout、reset、refreshを書き込まず、HEADとの差分を消さない。所有とcheckout完全性を別途証明できた場合だけ、検証済みlinked metadataに既存のready markerを排他的かつ耐久的に公開し、再検証してから通常のWorktreeHost認可へ戻す。失敗や不確実性はWAITINGとし、汎用verify_checkoutの条件を緩和しない。
- 報告（未検証）: 未解決: digest一致は保存後の内容維持を示すが、欠けたtrackedファイルが意図的削除か未完了checkoutかを単独では区別できない。旧発行・停止証拠からcheckout完了を独立に立証できない場合はmarkerを発行せず停止する必要がある。また隔離観測が旧TypeScriptのdigest形式と完全に一致すること、並行変更・index拡張・特殊ファイル・設定include等の扱いは、このソースレビューでは検証できていない。

## Follow-up

- 旧checkoutの完全性を示す永続証拠と旧digestの正確な生成条件を確認し、証拠が不足する場合の安全停止を受入条件に含める。
