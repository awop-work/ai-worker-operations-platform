# parity-http-browser-task 実行Summary

- Task: parity-http-browser-task
- Worker: slot-2
- Attempt: 8758500a-e3ee-4772-b825-4a23cc5106ab
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T10:52:03.245Z

## 実行結果

81a55d6の9操作を静的に照合した。各操作の主要な効果を確認したが、分岐とレスポンスの同等性を十分に比較できなかったため、結果は部分的とする。

## 変更Path

- なし

## 検証

- git cat-file -t 81a55d6; git diff --stat 81a55d6 HEAD -- src crates/awop-control-plane/src: 対象コミットは存在する。HEADは別コミットだが、指定ソース範囲の差分は今回確認したルート・ハンドラ・ownerファイル以外の6ファイルに限られる。静的調査のみを実施した。

## Findings

- 報告（未検証）: getTaskAssignment — TSはassignment routeからtask-assignee-repositoryのreadを呼び、Rustはtasks、memberships、claims等を読み、担当者・候補・編集可否を返す。両者とも通常のreadのreceiptはnull。分岐の完全な同等性は未確認。根拠: src/app/api/projects/[projectId]/tasks/[taskId]/assignment/route-implementation.ts、src/control-server/persistence/task-assignee-repository.ts、crates/awop-control-plane/src/browser_assignment.rs。
- 報告（未検証）: changeTaskAssignment — TS ownerとRustは担当者変更、未開始receiptの解放、自己受領、監査を扱い、更新後のviewとreceiptを返す。競合・受領拒否の全条件は比較未完了。根拠: 同assignment route、src/control-server/persistence/task-assignee-repository.ts、crates/awop-control-plane/src/browser_assignment_change.rs。
- 報告（未検証）: readTaskIntegrationConfirmation — TSはintegration-confirmation-web-operationのreaderを使い、Rustはtaskと確認済みevidenceを読み、候補またはRunner offlineのviewを返す。RustのviewはintegrationConfirmed=false、evidence=nullを構築するが、TSの全状態との比較は未完了。根拠: src/app/api/projects/[projectId]/tasks/[taskId]/integration-confirmation/route-implementation.ts、src/control-server/workflow/integration-confirmation-web-operation.ts、crates/awop-control-plane/src/browser_integration_confirmation.rs。
- 報告（未検証）: confirmTaskIntegration — TSは候補・evidenceを評価してwriterへ保存し、Rustは選択確認時にtasksのdone_conditions・状態・version、履歴、auditを更新する。RustはcandidateIdとevidenceIdが異なる場合にEVIDENCE_MISMATCHを返すが、TSが許す組合せとの実質的な差は未確認。根拠: 同integration-confirmation route、src/control-server/workflow/integration-confirmation-web-operation.ts、crates/awop-control-plane/src/browser_integration_confirm.rs。
- 報告（未検証）: getProjectTask — TSはdashboardRead.readTaskをserializeし、Rustはtasks、依存、queue、evidence等からtask詳細を返す。各詳細フィールドの同等性は未検証。根拠: src/app/api/projects/[projectId]/tasks/[taskId]/route-implementation.ts、src/control-server/persistence/project-dashboard-read-model-reader.ts、crates/awop-control-plane/src/browser_dashboard.rs。
- 報告（未検証）: getTaskComments — TSはtaskComments.listからsequence順のコメントを返し、Rustはtasksの存在確認後にtask_commentsとusersを読み、同じくsequence順でcommentsを返す。データ不整合時の分岐は未比較。根拠: src/app/api/projects/[projectId]/tasks/[taskId]/comments/route-implementation.ts、src/control-server/task-comments/task-comment-web-operation.ts、src/control-server/persistence/task-comment-repository.ts、crates/awop-control-plane/src/browser_comments.rs。
- 報告（未検証）: createTaskComment — TS ownerは採番してtaskCommentを作成し、Rustはtask行をロックしてtask_commentsに挿入し、作成コメントを201で返す。競合時の結果の同等性は未検証。根拠: 同comments route、src/control-server/task-comments/task-comment-web-operation.ts、src/control-server/persistence/task-comment-repository.ts、crates/awop-control-plane/src/browser_comments.rs。
- 報告（未検証）: getProjectTaskFinalizer — TSはfinalizer.readのviewを返し、Rustはtask、execution、snapshot、runner_finalizer_commands等から操作段階・状態・versionを返す。ステップごとの投影と失敗結果の同等性は未比較。根拠: src/app/api/projects/[projectId]/tasks/[taskId]/finalizer/route-implementation.ts、src/control-server/workflow/finalizer/finalizer-browser-contract.ts、crates/awop-control-plane/src/browser_finalizer_read.rs。
- 報告（未検証）: operateProjectTaskFinalizer — TSはbrowser形式をfinalizer.start、旧形式をfinalizer.executeへ渡す。Rustは対応するcommandをrunner_finalizer_commandsへ追加し、browser形式で更新viewを返す。旧形式ではRustは未完了結果をUNKNOWN/409、成功した保存結果をSUCCEEDED/200として返す。TSの旧形式はremoteResultのSUCCEEDED、FAILED、UNKNOWNと任意のauditEventIdを返すため、失敗結果・audit情報の同等性は未確認。根拠: 同finalizer route、crates/awop-control-plane/src/browser_finalizer_start.rs、crates/awop-control-plane/src/browser_finalizer_legacy_start.rs。

## Follow-up

- 各操作について、TS production ownerの分岐とRustの結果を追加照合し、特にintegration confirmationの既確認状態およびfinalizer旧形式のFAILED・audit情報を確認する。
