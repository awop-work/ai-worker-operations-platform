# review-g2-comment-transaction-f9c1ecf 実行Summary

- Task: review-g2-comment-transaction-f9c1ecf
- Worker: slot-1
- Attempt: 95500b8c-d4ac-46ae-84b8-ded11112368a
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-08T09:09:58.358Z

## 実行結果

固定コピーのHEADとtreeを確認し、旧TaskコメントのHTTP・Repository試験をRustのBrowser試験と照合した。Rust試験には成功後のTask状態比較とDB失敗時の原子性検査を追加する必要がある。ファイル変更、テスト実行、DB接続は行っていない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD HEAD^{tree}: HEAD 3b8ce9681b0e376e10e9998071073d170d0bdc92、tree ce546746cb9762a0b8bcbb5063664283bc2466f5を確認。
- 指定範囲の静的照合: 旧Integration Test、Rust実装・Browser試験、CI、要件・正式Ticketを読取専用で確認。実DB検証は依頼の制約に従い未実施。

## Findings

- 報告（未検証）: 【要件】requirements/09-interface-and-artifacts.md:69は、コメント投稿だけでTask状態、Workflow、Human Gate判断、Request Chatを変更しないことを要求する。正式Ticket implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-14-C0-task-comment-store.mdはTask Version・状態・Workflow関連Recordの不変と、保存失敗時に部分Recordを残さないことを受入条件に含める。
- 報告（未検証）: 【旧試験の事実】tests/integration/awop-09-14-C0/task-comment-repository.test.ts:204-209,241-296は、READY・internal_stage NULL・version 7のTaskに対する2件の並行append前後で、tasks.display_state、internal_stage、version、updated_atを比較する。本文trim、IDの相違、同時刻、sequence 0/1、表示名、Project分離も検査する。これは指定4列の比較であり、Workflow関連の全RecordやHuman Gate、Request Chatの不変を直接検査した証拠ではない。
- 報告（未検証）: 【旧試験の事実】同Repository試験:336-365は、taskCommentIdFactoryで既存IDを再利用して2回目のappendを失敗させ、安定したrepository unavailableエラーと対象Taskのコメント件数不変を確認する。これはINSERT失敗時の検査であり、INSERT成功後のcommit失敗やシリアライズ失敗まで検査した証拠ではない。
- 報告（未検証）: 【旧HTTP試験の事実】tests/integration/awop-09-14-C1/task-comment-api.test.ts:68-141はMEMBER fixtureでGET→POST→GET、201と保存本文、Task lifecycle helperの前後一致、Project越境・不存在・CSRF拒否を検査する。CSRF拒否後の件数は1件。helper自体は指定された読取範囲外のため、その比較列は確認していない。CIは.github/workflows/ci.yml:419-420で旧C0・C1をcritical database gateに含める。
- 報告（未検証）: 【Rustの既存範囲】crates/awop-control-plane/tests/browser_auth_http.rs:1634-1750のcheck_task_commentsは、既存の認証済みBrowser fixtureとREADY・EXPLORE Taskを使い、未認証・Project越境・CSRF・不正フィールド拒否、2並行POSTの201、GETの件数・sequence・author・本文・日時、membership失効後の拒否を検査する。成功前後のTask列やDB障害時の永続状態は比較していない。旧Repository fixtureはREADY・IMPLEMENT・version 7なので、旧版と同じ初期状態を明示するか、Rust fixtureの実値を取得して比較する必要がある。
- 報告（未検証）: 【提案：成功時】同check_task_commentsで、並行POST前と両POST成功・GET後に、対象project_idとtask_idでSELECT display_state, internal_stage, version, updated_at FROM public.tasksを実行し、4列を完全比較する。既存のGETとPOST呼出し・sequence検査を維持する。Workflow関連Recordなどの要件全体を実証するには、別途対象Recordを定めた観測が必要で、4列一致だけでは十分と断定できない。
- 報告（未検証）: 【提案：DB失敗】同じ専用PostgreSQL fixture上で、対象project_id・task_idと試験専用本文に限定したAFTER INSERT ON public.task_commentsの試験用triggerからRAISE EXCEPTIONを発生させ、既存send(router, COMMENTS, "POST", Some(cookie), Some(ORIGIN), Body::from(...))を呼ぶ。503とTASK_COMMENT_UNAVAILABLE、失敗前後の対象コメント件数・既存行、上記Task 4列の不変を確認し、triggerと関数を後片付けする。これはRust実装browser_comments.rs:209-222のINSERT中のDB失敗を対象にし、本番用注入設定は不要。既存の試験用trigger例はbrowser_auth_http.rs:4856-4871にある。
- 報告（未検証）: 【提案：commit時】より強い原子性の証拠として、同じ対象条件でDEFERRABLE INITIALLY DEFERREDなconstraint triggerを使ってcommit時に失敗させ、同じHTTP応答とDB不変を確認できる。既存例はbrowser_auth_http.rs:4114-4129。Rustのappendはbrowser_comments.rs:195-225でtransaction開始、認可、対象TaskのFOR UPDATE、INSERT、serialize、commitの順に実行し、SQLエラーを503に変換する。triggerの設置・除去を含めて隔離DBで実行し、失敗した検証をskip扱いにしない。
- 報告（未検証）: 【範囲と未検証】旧C1の入口はcreateTaskCommentFixtureRoutes(...).commentsのGET/POST、旧C0はcreateTaskCommentRepository(...).append/list。Rust入口はbrowser_comments.rs:25-26,182-225のBrowser routeで、Task存在とProject認可は確認するがTaskのdisplay_stateで投稿を制限しない。読取許可範囲に旧製品実装が含まれないため、旧実装内部の状態条件との差は判定できない。Rust CIは.github/workflows/ci.yml:160-166,193-214,309-310で隔離PostgreSQLとmigrationを用意し、browser_auth_httpのignored試験を明示実行する。

## Follow-up

- なし
