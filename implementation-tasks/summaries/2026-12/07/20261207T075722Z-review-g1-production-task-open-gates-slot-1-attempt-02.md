# review-g1-production-task-open-gates 実行Summary

- Task: review-g1-production-task-open-gates
- Worker: slot-1
- Attempt: 6bda8b47-ae74-48f6-8097-45096d964c5a
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-12-07T07:57:22.067Z

## 実行結果

G1の一般Task実行を阻む条件は、Rust通常起動のTask実行経路の未接続と、旧版から残る一般提供用OS境界・Provider通信のRelease Gateに分かれる。旧版の試験専用VM経路や新旧HTTP混在試験の成功は、一般Taskの通常起動を証明していない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD および指定ファイルに限定した git status --short: Runner HEADは1699715a3367d5f2b5e7314d115b98911a1da718、仕様HEADは1b4d7967a89e55a57ed8a07c58ef19822430d8a9。指定Rust 7ファイルと仕様2ファイルに未コミット変更があり、所見はHEAD単体ではなく現行作業ツリーに基づく。
- 指定資料の読み取り照合: 実行試験、外部接続、VM起動、ファイル変更は行っていない。記載した試験結果は既存のTicket・移植記録にある証拠であり、今回の再実行結果ではない。

## Findings

- 報告（未検証）: 【現行Rust・通常起動】Sessionの確立・再接続とHeartbeat送信経路はTaskHostなしでも構成される。登録・世代の一致を確認してSessionを設定し、別途Remote Cancel loopも起動する（runner: crates/awop-runner/src/runtime.rs:1212、:521、:1401）。ただし取消後の全cleanupやTask処理後の再開が通常起動で実証済みという意味ではない。要件は取消済みTaskの整理優先、stale Result拒否、非取消Taskの新Executionでの再開を要求する（spec: requirements/05-local-runner.md:94、:102、:119）。
- 報告（未検証）: 【受領・Lease・結果】Rustの通常installed経路は試験境界を準備できなければTaskHostなしで起動する（runner: crates/awop-runner/src/runtime.rs:714、:738、crates/awop-runner/src/runtime/installed_vm_task.rs:358）。一般Taskの配送claim、実行直前Lease照会、Task結果返送のSessionLaneはTaskHostとSessionReceiptの両方がある場合だけ構成される（runtime.rs:1485）。Hostなしでは準備の照合は行うがTask受領を許可しない（runtime.rs:368、:1477）。したがって通常起動の一般Taskに対するこの3処理は未接続である。macOSのCLI Task一覧・claim操作は別経路であり、配送された一般Taskを実行できる証拠ではない（runtime.rs:1145、crates/awop-runner/src/runtime/task_cli.rs:225、:263）。
- 報告（未検証）: 【試験専用境界】Rustのinstalled VM Hostは境界と資源Probeが必要で、受け付けるpayloadは固定Repository Commandに限られ、Provider permission envelopeを拒否する。VM要求もネットワーク装置0である（runner: crates/awop-runner/src/runtime/installed_vm_task.rs:358、:476、:793、:812；crates/awop-runner/src/security/vm_boundary.rs:235）。通常起動に汎用Task HostやProvider通信が存在すると推定できない。会話用Provider処理は独立した条件付きlaneであり、一般Taskの実行境界の代替ではない（runtime.rs:1243）。
- 報告（未検証）: 【旧版が証明した範囲】TypeScriptのinstalled serviceはTask transportとclaim loopを構成していたが、試験VM境界は明示的な試験専用引数からのみ渡される（runner: src/runtime/main.ts:844、:1515；src/runtime/remote-cancel-production-host.ts:795、:1721、:1982）。正式Ticketは通常serviceをDISABLEDに保ち、任意Command、AI Provider通信、一般Task受領を対象外と明記する（spec: implementation-tasks/05-local-runner/tickets/AWOP-05-11-C6-R12-installed-service-test-vm-bridge.md:15）。
- 報告（未検証）: 【既存Release Gate】親TicketのDONEは試験専用Transportの受入である。通信装置なしの合成Commandを用いた実Guest、Heartbeat、認証済みResultと再接続は確認されたが、一般提供用OS／権限行列とAI Providerの許可通信は未完了で、通常RunnerはDISABLEDのままと記録されている（spec: implementation-tasks/05-local-runner/tickets/AWOP-05-11-production-task-transport.md:4、:97、:101）。R11のCPU・Memory・FD・実行時間の測定も試験Guestの証拠で、製品へのCapability注入やProvider通信を含まない（spec: implementation-tasks/05-local-runner/tickets/AWOP-05-11-C6-R11-vm-resource-boundary-evidence.md:78）。これら一般提供条件をRust移植で初めて失われた機能とは判定できない。
- 報告（未検証）: 【移植比較とG1】新旧4構成のローカルHTTPS試験は、Runner HTTPクライアントによる受領・結果再送、合成Git観測を使う取消し、再接続時の旧Session拒否を確認している（spec: docs/migrations/rust/compatibility-matrix.md:82）。これはinstalled通常起動での一般Task実行の証明ではない。G1-Aでは署名済み旧0.1.55とRust 0.2.0の導入・接続・切戻しを確認した一方、Task実行は0件で、受領・Lease照会・結果返送・取消し・処理後の再接続が残った（同:117）。基準Staging版cc9e7d0にLease照会がないという記録は、その版についての条件であり、現在のStaging状態を今回確認したものではない（同:119）。
- 報告（未検証）: 【利用可能な既存試験入口】移植表は旧RunnerのJournal・Checkpoint・再接続・Git結果不明、process isolation・Keychain・導入更新の既存Unit／Finalizer試験を列挙する（spec: docs/migrations/rust/compatibility-matrix.md:22）。C6の既存証拠は局所試験23件と実DB・TLS・試験専用installed RunnerのライブCaseを示す（spec: implementation-tasks/05-local-runner/tickets/AWOP-05-11-production-task-transport.md:101）。これらを比較・回帰の入口として使えるが、一般提供Gateや署名済みRunnerとStagingでの通常Task受入の代替にはならない。

## Follow-up

- 未確認条件として、一般提供用OS境界・Provider通信の成立、通常Taskの受領から処理後の再接続までの実機証拠、対象配布物とソース・契約版の対応を維持する。専用VMの新設、固定コマンド実装、Staging書込み、安全Gate変更をこのレビューの前提にはしない。
- ADR 0003自体は指定read scopeにないため直接確認していない。Release Gateの分類は、同ADRを参照する正式親Ticketの記載に基づく。
