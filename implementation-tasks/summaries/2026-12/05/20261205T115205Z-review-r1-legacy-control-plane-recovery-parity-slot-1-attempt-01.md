# review-r1-legacy-control-plane-recovery-parity 実行Summary

- Task: review-r1-legacy-control-plane-recovery-parity
- Worker: slot-1
- Attempt: fce53218-84c2-4d5f-bea5-a6535deed10f
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-05T11:52:05.944Z

## 実行結果

旧 Control Plane の Git 監査入口は、通常の再接続で新 Session から旧 Execution の結果を受け入れる権限を与えていなかった。Rust の同じ境界も旧 Session・Execution・有効 Lease に結び付いているため、このケースは確認できた通常経路の移植漏れではなく旧実装にもある制限である。一方、旧 Finalizer queue の実保存・認可と旧 Runner の標準起動時の依存組立は指定範囲だけでは確定できず、Finalizer 配送の全ケースと stock Runner の到達性は未判定。

## 変更Path

- なし

## 検証

- git rev-parse --verify 26d9455^{commit}; 指定範囲の git show、git grep、rg、行番号付き読取: 固定 commit 26d945574c212d03804845a25b5774eaf7e9a23f とローカルソースを読み取り専用で照合。テスト、DB、外部サービスは使用していない。

## Findings

- 報告（未検証）: 観測事実—旧 Git 入口: commit 26d9455 の src/control-server/runner-transport/task-transport.ts:1080-1086、1151-1163、1191-1203 は認証済み principal と Session・Runner・世代を一致させ、payload digest を検証して git-operation-report を ingress に渡す。:3513-3522 で production scope 認可後に保存処理へ進む。runner-authentication.ts:74-80 は認証主体と transport session の結合を示す。ただし指定範囲では HTTP route から認証 middleware までの全配線を確認できていない。
- 報告（未検証）: 観測事実—旧認可: task-transport.ts@26d9455:2093-2150、2183-2197、2222-2236、2272-2339 は対象 Project・Repository・Task・Execution、現在 Session、Execution の Runner・Session・世代、実行状態、Claim、Binding、Membership、TASK_EXECUTE と Lease を確認する。Git report は STANDARD のため RUNNING Execution と未期限切れ HELD Lease が必要で、WAITING、released Lease、停止結果専用の例外は適用されない。認可は重複確認より先に行われる。
- 報告（未検証）: 観測事実—旧監査の副作用: task-transport.ts@26d9455:3217-3281 は結果 status を ACCEPTED／FAILED／UNKNOWN に分類し、構成された場合は safety EXECUTION_REPORT を enqueue する。直接監査の場合 :3283-3324 は operation ID で既存監査を検索し、Execution・digest・safe outcome が一致すれば no-op、一致しなければ拒否し、欠落時は GIT_OPERATION 監査を追加する。いずれも Git 監査であり Finalizer command の result 保存を意味しない。旧認可と監査書込は別 transaction で、後者は Repository Runner Binding を再ロックする点も観測したが、この調査では競合時の結果を実証していない。
- 報告（未検証）: ケース判定—同一の接続済み Session・RUNNING Execution・有効 Lease: 旧 production は認可後、未記録なら監査または safety queue に記録し、同一内容の既存操作は重複として扱う。Rust は crates/awop-control-plane/src/runner_task_liveness.rs:105-175、221-234、238-288、376-416 と git_operation_reports.rs:88-151 で同等の入口・監査／queue を持つ。Rust の重複照合は actor Session、Task、世代なども明示的に比較するため、旧直接監査の照合項目と完全に同一ではない。通常経路の移植漏れはこのケースでは確認できない。実際に stock Runner がこの再送を起動するかは未確認。
- 報告（未検証）: ケース判定—新 Session と旧 Execution: 旧は Execution.runnerSessionId と認証 principal の一致を task-transport.ts@26d9455:2194-2197 で要求するため、既存監査の有無にかかわらず拒否する。Rust も runner_task_liveness.rs:401-407 で同じ Session の Execution と Lease を要求する。これは旧にもある制限で、旧実装に成功する通常経路があったという移植漏れは確認できない。
- 報告（未検証）: ケース判定—期限切れまたは解放済み Lease: 旧 Git report は task-transport.ts@26d9455:2222-2236、2306-2314 により重複・未記録とも拒否される。Rust の Git 呼出しは authorize_scope に None を渡し、SQL の NULL を含む条件は released／WAITING の例外を真にしないため、runner_task_liveness.rs:252、401-410 は有効な HELD Lease を要求する。同じ制限である。
- 報告（未検証）: ケース判定—通常 resume 後の別 Execution: requirements/05-local-runner.md:119 は新 Execution での再開を要求し、Rust の runner_task_resume.rs:100-128、177-201 は旧 Lease の解放を確認して新 Lease と Execution を作る。旧 report を新 Session から旧 Execution ID のまま送れば旧・Rust とも Session 不一致となる。新 Execution ID に置き換えれば元の Execution に属する報告ではなく、既存監査の同一性にも一致しない。旧 Control Plane にこの通常経路を受け入れる権限は確認できず、移植漏れではなく旧側の制限である。
- 報告（未検証）: 観測事実—C2 と旧 Runner: AWOP-09-02-C2-git-notification-reconcile.md:36-50、60 は外部状態を照合し、元の Operation ID・digest・Execution ID を保って現在 Session から結果を再送し、成功後だけ通知済みにすることを記述する。src/recovery/reconnect-reconcile.ts:363-380、652-698 は Git 照合を新 Execution の認可より先に呼び、port 不在・報告失敗では待機する。:1198-1205 では port は注入される。src/runtime/main.ts:141-155、626-636 は受け取った factory／options を渡すだけで、この指定範囲から標準起動でその port が組み立てられるとは証明できない。Ticket の integration test 成功は Runner transport 境界の証拠であり、旧 Control Plane の本番認可を通過した証拠ではない。
- 報告（未検証）: 観測事実—Finalizer は別配送: 旧 finalizer-command-queue-transport.ts@26d9455:163-205 は claim と command／result の deliver を別 queue に渡すが、指定範囲で queue 実体の保存・再 claim の認可条件を特定できない。Rust Runner の crates/awop-runner/src/runtime/installed_finalizer.rs:79-115、122-172 は同一 Session の保存済み結果と、旧 Session の結果を現在の claim によって再送する経路を区別する。claim の存在だけで実際の cross-session 配送成功を推定できない。Rust Control Plane の runner_workflow_finalizer_recovery.rs:23-50、125-149 はすでに DELIVERED かつ成功した結果の後続処理であり、欠落した配送の受理ではない。
- 報告（未検証）: 未解決—Rust の通常 recovery は crates/awop-runner/src/recovery/local.rs:102-110、324-332 で Session の交代を要求し、未確認の外部操作が残れば待機する。既知の保存済み Git 結果を stock 経路で実状態照合し、旧 Execution の監査または Finalizer 配送まで収束できるかは、この範囲の静的証拠だけでは確定できない。

## Follow-up

- 最小の追加検証として、明示的に読み取り範囲を拡張し、旧 Runner の production adapter 組立と C2 integration test の注入箇所、および旧 Finalizer queue の production 実体・認可を固定 commit で追跡する。
- その後、専用 test DB を用いた認証済み production 境界の検証で、既存／欠落 operation を同一 Session、有効／期限切れ／解放 Lease、新 Session・旧 Execution、resume 後の新 Execution に分けて比較する。Git 監査と Finalizer claim／deliver は別々に検証し、既存の認可境界を緩めない。
