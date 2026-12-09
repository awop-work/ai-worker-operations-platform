# review-g1-production-task-open-gates 実行Summary

- Task: review-g1-production-task-open-gates
- Worker: slot-1
- Attempt: dfddb0bf-bdf9-4f0d-8531-b91e8a7e15f4
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-07T07:48:22.410Z

## 実行結果

G1の一般Task実機受入は未確認。現行Rustの通常起動ではTaskHostがない場合、一般TaskのCommand受領・実行直前Lease照会・実行Result返送の経路が起動しない。一方、Session再接続、Heartbeat、準備状態の照合、独立したRemote Cancel経路は構成される。一般提供用OS境界とProvider通信は旧TypeScript版でも残っていたRelease Gateであり、Rust移植だけに起因する欠落とは判断できない。旧版の指定2ファイルが指定パスに存在せず、旧実装の直接照合は未完了。

## 変更Path

- なし

## 検証

- git rev-parse HEAD; git status --short -- <指定された各リポジトリの読取対象>: Runner HEADは1699715a3367d5f2b5e7314d115b98911a1da718、spec HEADは1b4d7967a89e55a57ed8a07c58ef19822430d8a9。読取対象のRust 7ファイル、specの親Ticketと互換表は未コミット変更あり。所見はHEAD単体ではなく現行作業ツリーに対する静的確認。
- 指定資料の行番号付き読取・検索: 実行試験、外部接続、VM起動、ファイル変更は行っていない。指定されたsrc/runner-task-ingress.tsとsrc/remote-cancel-production-host.tsは存在しなかった。

## Findings

- 報告（未検証）: 【要件】requirements/05-local-runner.md:54-62は同意・設定・接続・安全条件の確認後にTaskを受領可能とし、同:92-125はHeartbeat、Lease喪失時の停止、取消後の整理と再接続を要求する。同:145-165はTask単位の停止可能性、Worktree、Provider通信とRepository Command通信の区別、実行制限不能時の受領無効化を定める。
- 報告（未検証）: 【通常起動・受領】crates/awop-runner/src/runtime.rs:714-750は試験用VM境界の準備に成功した場合だけTaskHostを構成し、それ以外はNoneで起動する。同:368-387ではHostなしの準備状態照合は行うがTask受領を許可しない。同:1485-1530ではHostとSessionReceiptの両方がある場合に限りCommand claim、Lease照会、ResultSenderを含むlaneを作る。CLIからのTask割当claimは同:1143-1177とruntime/task_cli.rs:264以降に別途存在し、一般Task Commandの実行受領と区別する必要がある。
- 報告（未検証）: 【Lease・結果・取消し】一般Task実行直前のLease照会と実行結果返送は上記TaskHost付きlaneが必要。HeartbeatとLease喪失監視はruntime.rs:1303-1320で別に開始するが、Hostなしで一般Taskの実行・停止を実証するものではない。installed serviceのRemote Cancel loopは同:1212-1227でHostと独立に起動する。実行中TaskへのCancelはruntime/execution.rs:497-540で認可・Session・実行所有者に結び付けられ、対象実行境界が必要。
- 報告（未検証）: 【再接続】runtime.rs:1387-1475はSession再確立と世代・登録状態の照合を行い、Hostなしでも同:1477-1483から復旧・準備の照合を継続する。同:292-345は取消済みの整理や停止済みFinalizerの照合を分岐する。ただし、一般Taskの実行後に停止・復旧・新Executionへ再開する一連の受入は、現行のHostなし通常起動だけでは確認できない。
- 報告（未検証）: 【旧版の受入範囲】AWOP-05-11-production-task-transport.md:3-4、95-101によれば親TicketのDONEは試験専用Transportの受入であり、固定合成Repository Commandを使う署名済みinstalled Runner・実TLS・専用DBの試験でSession、claim、Task ingress、Heartbeat、Result、停止、新Session再接続を確認した。一般提供用OS／権限行列とProvider通信は当時からRelease Gateとして残っていた。AWOP-05-11-C6-R12-installed-service-test-vm-bridge.md:13-19、31-47も通常serviceはDISABLEDで、任意CommandとProvider通信を対象外としている。
- 報告（未検証）: 【資源・Provider】AWOP-05-11-C6-R11-vm-resource-boundary-evidence.md:21-23は試験GuestでCPU、Memory、File Descriptor、Execution Timeを別々に実測して受入済みと記す一方、広いOS境界はUNAVAILABLE、Provider egressはNOT_MEASUREDとする。これを一般提供用の全条件の成立と扱う根拠はない。現行Rustのruntime/installed_vm_task.rs:476-495、793-815も試験用の固定Repository Commandに限定し、Provider用入力を拒否し、ネットワーク装置数を0にする。
- 報告（未検証）: 【移植固有の確認】docs/migrations/rust/compatibility-matrix.md:84-94の新旧4構成はローカルHTTPSでTask受領・結果再送・取消し・再接続を確認したが、Git外部操作の結果は合成データであり、一般Taskの実OS境界やProvider通信の証明ではない。同:135、159-163、167は旧Control PlaneへのStaging切戻しをG1対象から外した現行条件、CLI会話往復と一般Taskの区別、一般Task実機受入の保留、既存試験専用入口を使う5条件の検証経路が現時点で確保できていないことを記録する。旧版の安全Gateと、現行Rust・配布版でのG1経路／証拠の不足は別に管理するのが妥当。
- 報告（未検証）: 【既存試験の入口】AWOP-05-11親Ticket:56-64、99-101に専用DB・loopback HTTPS・署名済みinstalled Runnerを使った過去のTransport Gate、R12:23-27に旧版の対象Unit／Integration Test、互換表:22-23、84-94にJournal・再接続・取消しおよび新旧混在試験の入口がある。現行Rustではruntime/task_cli.rs:655以降のCLI claim回帰、execution/ingress.rs:565以降の取消しJournal回帰も参照できる。これらは既存証拠またはコード上の入口であり、今回実行していない。

## Follow-up

- 指定された旧版2ファイルの正しいパス、または対象となる固定旧版ソースを提示してほしい。src/runtime/main.ts:1434-1440は実際のHostを./remote-cancel-production-host.jsとして参照し、同:305-319はTask ingressを../execution/runner-task-ingress.jsとして参照するが、それぞれの対応するソースは指定読取範囲外のため開いていない。
- 現在の署名済みRunnerとControl Planeの固定版について、通常Taskの受領、実行直前Lease、結果返送、取消し、処理後再接続を同一の実機経路で確認できる既存証拠または利用可能な試験入口が必要。専用VMの新設、固定コマンド追加、Staging書込み、既存安全Gateの変更を前提とはしない。
