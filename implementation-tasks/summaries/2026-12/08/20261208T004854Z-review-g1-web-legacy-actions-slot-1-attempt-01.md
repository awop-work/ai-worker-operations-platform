# review-g1-web-legacy-actions 実行Summary

- Task: review-g1-web-legacy-actions
- Worker: slot-1
- Attempt: 4ec11b22-9c75-488e-aae0-30b076ebc001
- Outcome: partial
- Execution Repository: web
- Updated At: 2026-12-08T00:48:54.688Z

## 実行結果

固定コミット間の画面条件とAPI呼び出しを部分的に照合した。確認した範囲では旧版だけに存在する操作経路を確定していないが、5経路すべての通常入力・権限・変更対象の追跡は完了していないため、互換性は判定保留とする。

## 変更Path

- なし

## 検証

- git diff 4c61fc2 68adf446 -- src/app src/browser: 固定コミット間の差分を静的に確認。追加試験は実施していない。
- git cat-file -e ecd2b5c7:crates/awop-control-plane/contracts/operations.json: 登録先に指定コミットが存在しなかったため、許可された既存隔離作業ツリーの対象契約ファイルを読み取った。

## Findings

- 報告（未検証）: 確認済み: Task担当変更・本人受領の画面条件は、旧版と現行版の比較範囲では同等。本人が未受領の場合はcanReceiveSelfを要求し、それ以外の担当変更と未変更を区別する。根拠: webのsrc/app/project-dashboard/task-assignee.tsx（4c61fc2と68adf446）。Rust契約にはGET/POST /api/projects/{projectId}/tasks/{taskId}/assignmentがある。API応答全体や他のTask操作は照合未完了。
- 報告（未検証）: 確認済み: Human Gateの編集条件は、OPEN、担当承認者あり、現在ユーザーが担当承認者と一致することを両版で要求する。根拠: webのsrc/app/human-gates/human-gates-logic.ts。Rust契約にはGET /api/projects/{projectId}/human-gatesとPOST /api/projects/{projectId}/human-gates/{humanGateId}がある。送信本文と全操作の追跡は未完了。
- 報告（未検証）: 確認済み: 初期解析の開始入力は両版ともcanStart、readOnly、baseBranch、選択Runnerの一致、AVAILABLE、CONNECTEDを要求する。根拠: webのsrc/app/project-maps/project-maps-logic.ts。Rust契約にはGET/POST /api/projects/{projectId}/baseline-analysisがある。開始画面からの全到達経路と応答契約の照合は未完了。
- 報告（未検証）: 確認済み: Request計画レビューとFinalizer操作の呼び出し元は現行版にも残る。対応するRust契約はPOST /api/projects/{projectId}/requests/{requestId}/plan/reviewとGET/POST /api/projects/{projectId}/tasks/{taskId}/finalizer。画面状態、全操作種別、送信内容の同等性は未確定。
- 報告（未検証）: 前回Summaryは局所試験や配布の既存記録を報告しているが、今回その試験を再実行していない。Healthや契約上のmethod/pathの存在は、現行画面からの業務操作成功を証明しない。根拠: implementation-tasks/summaries/2026-12/08/20261208T004436Z-review-g1-web-protocol-deployed-delta-slot-1-attempt-02.md、およびdocs/migrations/rust/feature-inventory.md。

## Follow-up

- Requestの作成・会話・承認・取下げ、Taskの残る操作、Human Gateの送信、Finalizerの各操作と統合確認、初期解析の開始・Draft操作について、両固定版の呼び出し元から権限・対象・本文まで追跡する。
- 失われた経路の候補を特定した場合は、指定された要件の範囲内で適用条件とRust契約を対応付ける。今回の部分確認だけでは経路喪失の有無を断定しない。
