# review-r1-recovery-report-authority-contract 実行Summary

- Task: review-r1-recovery-report-authority-contract
- Worker: slot-1
- Attempt: 2555a1a8-3361-4c5b-9407-b1d057062912
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-05T11:04:00.896Z

## 実行結果

現行の接続認証だけでは、前 Execution の Git 操作を新 Session から報告できない。通常の復旧でその報告を認可する既存遷移は、指定された読み取り範囲では確認できず、旧操作の観測を現在の権限と結び付ける契約が必要。レビューは読み取り専用で行った。

## 変更Path

- なし

## 検証

- 指定されたローカルソースと Ticket の静的確認: 実施。Runner HEAD 1699715a3367d5f2b5e7314d115b98911a1da718、Control Plane HEAD 3dc0c73554354d78095da29ef63d72f339b6bad8、仕様 HEAD 1b4d7967a89e55a57ed8a07c58ef19822430d8a9。Runner の対象ファイルおよび Control Plane の Finalizer queue・result safety には未コミット変更があり、確認結果はそれを含むローカル snapshot に基づく。テストやサービス接続は行っていない。

## Findings

- 報告（未検証）: 観測事実: Control Plane の crates/awop-control-plane/src/runner_session.rs:274 と :363 では、有効な device credential と現在 generation の CONNECTED Session を認証し、新規接続時に従来の CONNECTED Session を閉じる。crates/awop-control-plane/src/runner_task_liveness.rs:138、:238、:376 の git-operation-report はさらに、project・task・repository・runner・Execution・Session・generation、active claim、membership、TASK_EXECUTE、各 binding と lease を照合する。report は ingress=None なので、SQL の NULL 条件により WAITING/released lease の例外には入らず、RUNNING の Execution と未期限切れ HELD lease が必要。新 Session の認証だけで旧 Session に紐づく Execution を報告することはできない。
- 報告（未検証）: 観測事実: 同じ権限条件を満たす現在の Execution については、受理された payload の result.status または直下の status が SUCCEEDED/COMPLETED なら ACCEPTED、FAILED/TIMED_OUT なら FAILED、その他は UNKNOWN として Git 監査に記録される（runner_task_liveness.rs:252）。git_operation_reports.rs:88 では GIT_OPERATION、Execution subject、report operation ID、現在 Session の actor、generation、payload digest、outcome を記録し、safe_metadata は outcome のみ。これは操作内容や観測証拠の保存でも Finalizer result の保存でもない。
- 報告（未検証）: 観測事実: Git 監査の冪等性は project と operation ID に基づき、既存行の actor/session、task、Execution、digest、outcome、generation 等がすべて一致する場合だけ同一と扱う（git_operation_reports.rs:88）。durable 経路の outbox も operation ID のハッシュを使い、同一の Session・Execution・generation・marker を要求する（同 :119）。旧 operation ID を新 Session や新 Execution で使うと、既存記録がある場合は衝突する。新しい ID を使うだけでは旧操作との由来は監査 metadata に残らない。
- 報告（未検証）: 観測事実: Finalizer の claim/delivery は別の契約であり、runner_finalizer_queue.rs:239、:291、:366 は現在 Session に紐づく Execution と snapshot、scope、既存 claim を照合する。delivery は command/result を runner_finalizer_commands に保存し、同じ result ID と digest のみ DUPLICATE とする。既に旧 Session で claim された行は新 Session の delivery を拒否する。Git 監査の成功だけではこの結果保存は完了しない。
- 報告（未検証）: 観測事実: Runner の runtime/installed_finalizer.rs:83 は同 Session の既知結果を配送対象とし、REMOTE_STATE_UNKNOWN を除外する。同 :122–172 には、新 Session で CP が同じ command を claim した場合に、旧 journal の既知結果を再送する経路がある。ただし CP の claim は Execution が新 Session に紐づくことを要求するため、通常の旧 Execution 復旧でその前提が成立する遷移は、指定範囲内では確認できない。この経路は未知結果の新たな観測を送る一般的な権限にもならない。
- 報告（未検証）: 観測事実: Runner の recovery/local.rs:279 と :328 は未確認の外部操作が残れば ExternalUnconfirmed で停止する。recovery/reconnect.rs:280–306 は停止確認、Git 状態、journal、外部操作の確認後に新 Execution を許す。TypeScript の src/recovery/reconnect-reconcile.ts:363–380 も Git 照合を新 Execution 認可より先に行う。runtime/operations.rs:10–51 は同一 context の UNKNOWN に対する非破壊の再観測を扱うが、SessionOperations は同 :80 で現在 Session と context の一致を要求する。
- 報告（未検証）: 根拠と制約: 仕様 Ticket implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-02-C2-git-notification-reconcile.md:22、:43–50、:58–60 は、元 Operation ID・payload digest・Execution ID を維持して現在 Session から再送し、成功後だけ通知済みにする方針を記載する。一方、今回確認した CP の認可・監査条件は Session を旧 Execution と既存監査に結び付ける。この差は Runner 内の送信コードだけでは解消できない。Ticket は CP・Protocol の変更を scope 外としている。
- 報告（未検証）: 提案: 最小の互換設計は、CP が現在の認証済み Runner、owner、project/repository の有効な権限と、旧 Execution・旧 Session・旧 operation・元 digest・検証済み観測を明示的に結び付ける、非破壊の recovery observation 受理契約を設けること。旧監査を上書きせず、観測自体の独立した冪等 ID と旧操作への参照、観測者 Session/generation、結果と根拠の安全な表現を保存する。既存の active lease による通常 report の認可は緩和しない。必要な wire 表現が既存 Protocol で表せるかは指定範囲だけでは確定できず、CP と必要に応じ Protocol の変更判断が要る。
- 報告（未検証）: 提案: Runner 側では、旧 journal と checkpoint の整合、旧 process 停止、操作種別ごとの実状態観測を維持し、CP の明示的な受理と journal の durable 更新がともに成功した場合だけ復旧を進める。証拠不足、権限失効、観測不一致、送信失敗、保存失敗では未確認のまま停止し、Git の副作用を再実行しない。Finalizer の業務結果を復旧する必要がある場合は、監査とは別に、旧 command/result と現在権限を結ぶ CP の結果受理遷移も必要。
- 報告（未検証）: 未解決: 指定された範囲外にある lease-check、RESUME の CP 実装、Protocol 定義、要件本文は調査していないため、旧 Execution の Session 再割当または同等の既存遷移がシステム全体に存在しないとは断定できない。また、観測受理後に Finalizer result を確定すべき業務条件は、この範囲だけでは確定できない。

## Follow-up

- Coordinator は既存の RESUME・lease-check 実装と Protocol の該当契約を読み取り対象に追加し、旧 Execution への権限移譲または recovery observation の既存表現を確認する。
- 既存遷移がなければ、CP の recovery observation と、必要な場合の Finalizer result 受理について別途 scope と受入条件を定める。
