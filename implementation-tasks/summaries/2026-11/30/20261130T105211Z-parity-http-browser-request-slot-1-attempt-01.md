# parity-http-browser-request 実行Summary

- Task: parity-http-browser-request
- Worker: slot-1
- Attempt: d8ed4d74-60c4-47f1-b765-88ddbf950dfa
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T10:52:11.662Z

## 実行結果

81a55d6 の静的比較。11 操作の入口と主な効果を確認したが、全操作の TS owner と Rust の分岐・応答情報の照合は完了していない。

## 変更Path

- なし

## 検証

- git cat-file -t 81a55d6; git show / git grep at 81a55d6: 指定 commit のソースを読み取り専用で確認。現在の HEAD は別 commit のため、比較には git show と git grep を使用した。実行テストや外部接続は行っていない。

## Findings

- 報告（未検証）: listProjectRequests: TS は request-api の listApprovedPublic と listRequesterPrivate を呼び、Rust は requests、contract version、approval、evidence と本人の private requests を読み、requests/privateRequests を返す。Rust は不正な request record や対応 version のない approved 行を省略するが、TS 側の同条件での結果は未確認。根拠: src/app/api/projects/[projectId]/requests/route-implementation.ts:607、src/control-server/request/request-api.ts:622、crates/awop-control-plane/src/browser_requests.rs:547。
- 報告（未検証）: createProjectRequest: TS request-api と Rust は REQUEST_INTAKE の request と audit を作成し、201 を返す。具体的差分として同じ idempotency key の再送時、TS は private read できない approved／withdrawn request を再取得できない一方、Rust はそれらも読み直して 201 で返す。根拠: src/app/api/projects/[projectId]/requests/route-implementation.ts:774、src/control-server/request/request-api.ts:576、crates/awop-control-plane/src/request_mutations.rs:318。
- 報告（未検証）: readProjectRequest: TS request-api と Rust は本人の request を読み、draft／approval 待ち／approved では contractVersion を付加する。approved contract の欠落時は TS owner も invariant failure とするため、route の null fallback だけでは差分と判定できない。根拠: src/app/api/projects/[projectId]/requests/[requestId]/route-implementation.ts:93、src/control-server/request/request-api.ts:602、crates/awop-control-plane/src/browser_requests.rs:583。
- 報告（未検証）: transitionProjectRequest: TS request-api と Rust は本人の private request を CLARIFYING に遷移し、version を進め audit を追加する。他の target status は state conflict。競合時の全分岐は未照合。根拠: src/app/api/projects/[projectId]/requests/[requestId]/route-implementation.ts:172、src/control-server/request/request-api.ts:703、crates/awop-control-plane/src/request_mutations.rs:150。
- 報告（未検証）: withdrawProjectRequest: TS request-api と Rust は本人の pre-approval request を取り下げ、version と audit を更新し、WITHDRAWN と元状態を返す。競合時の全分岐は未照合。根拠: src/app/api/projects/[projectId]/requests/[requestId]/route-implementation.ts:220、src/control-server/request/request-api.ts:782、crates/awop-control-plane/src/request_mutations.rs:200。
- 報告（未検証）: readRequestTaskPlan: TS request-plan-control と Rust は approved contract に対応する plan と canReviewPlan を返し、plan 未作成なら null／false を返す。task projection の全フィールドは未照合。根拠: src/app/api/projects/[projectId]/requests/[requestId]/plan/route-implementation.ts:111、src/control-server/request/request-plan-control.ts:1020、crates/awop-control-plane/src/request_plan_read.rs:212。
- 報告（未検証）: readRequestConversation: TS request API／question reader と Rust は messages、unresolvedQuestions、replyPending、replyState を返し、answeredQuestions があれば含める。reply state の全導出分岐は未照合。根拠: src/app/api/projects/[projectId]/requests/[requestId]/conversation/route-implementation.ts:140、src/control-server/request/request-api.ts:812、crates/awop-control-plane/src/request_conversation_read.rs:568。
- 報告（未検証）: writeRequestConversationMessage: TS request-plan-control と Rust は message を保存して runner reply を処理し、新規は 201、message ID による retry は 200 を返す。Rust は message 保存後に recovery を実行する。dispatch／recovery の全結果は未照合。根拠: src/app/api/projects/[projectId]/requests/[requestId]/conversation/route-implementation.ts:235、src/control-server/request/request-plan-control.ts:1020、crates/awop-control-plane/src/request_conversation_write.rs:288、crates/awop-control-plane/src/request_conversation_write.rs:565。
- 報告（未検証）: getRequestImpactAnalysis: TS request-impact-analysis owner と Rust は保存済み impact を読み、COMPLETED の limitations／impacts または UNAVAILABLE の理由を返す。staleness 判定の全条件は未照合。根拠: src/app/api/projects/[projectId]/requests/[requestId]/impact-analysis/route-implementation.ts:20、src/control-server/request/request-impact-analysis.ts:31、crates/awop-control-plane/src/request_impact_read.rs:134。
- 報告（未検証）: approveProjectRequestContract: TS request-plan-control／request-api と Rust は approval を保存し request を APPROVED に進め、request と approval を返す。Rust は audit を追加し、runner session があれば command も保存する。dispatch と再送の全分岐は未照合。根拠: src/app/api/projects/[projectId]/requests/[requestId]/approval/route-implementation.ts:158、src/control-server/request/request-api.ts:747、crates/awop-control-plane/src/request_approval.rs:137。
- 報告（未検証）: requestTaskPlanRevision: TS request-plan-control と Rust は現在の plan を返し、revision request を runner command として扱う。Rust は session 不在なら command を保存せず WAITING、既存 command は REPLAY、新規保存は SENT を返す。TS の各 outcome との完全な対応は未照合。根拠: src/app/api/projects/[projectId]/requests/[requestId]/plan/route-implementation.ts:159、src/control-server/request/request-plan-control.ts:1020、crates/awop-control-plane/src/request_plan_revision.rs:137、crates/awop-control-plane/src/request_plan_revision.rs:156。

## Follow-up

- 未照合の TS owner 内の dispatch、recovery、staleness、projection 分岐を Rust と照合し、各操作の差分または限定条件を確定する。
