# review-g1-rust-installed-transport-fixture 実行Summary

- Task: review-g1-rust-installed-transport-fixture
- Worker: slot-1
- Attempt: ee2fc11e-884a-41e2-ac18-cdcda45f963d
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-07T05:26:31.089Z

## 実行結果

既存記録では、通常の署名済みRust RunnerによるG1の5条件は未確認。旧Transport試験では試験専用VMを使った実Taskと再接続が実測されているが、現行Rust入口・現行配布物・現存機材にその結果を移せる証拠は指定範囲内にない。

## 変更Path

- なし

## 検証

- 指定されたソース、Ticket、互換性マトリクスの読み取り: 実施。テスト起動、外部接続、ファイル変更は行っていない。指定された crates/awop-runner/src/bin は存在しない。

## Findings

- 報告（未検証）: 観測事実 — G1の5条件はTask受領、実行直前のLease照会、結果返送、取消し、処理後の再接続。互換性マトリクスの実Staging記録では署名済みRunnerの導入・接続・切戻しは確認されたが、その時点の実行Taskは0件で5条件は残っている。後の0.2.4の会話往復も一般TaskとLeaseは0件である（spec: docs/migrations/rust/compatibility-matrix.md:117、:145以降）。
- 報告（未検証）: 観測事実 — 通常の製品Runnerは一般Task受領をDISABLEDに保つ。旧正式TicketのDONEは試験専用Transportの受入であり、R11のTask全体Resource上限と一般提供の解除を意味しない（spec: implementation-tasks/05-local-runner/tickets/AWOP-05-11-production-task-transport.md:4、:97、:101、docs/adr/0003-local-runner-safety-boundary.md）。したがって通常配布物の接続成功から5条件の実Task成功を推定できない。
- 報告（未検証）: 観測事実 — 現在のRustソースには明示的な試験専用VM境界をinstalled serviceへ渡す経路があり、境界不在または準備失敗時はそのTask hostを構成しない（runner: crates/awop-runner/src/runtime.rs:661、:683）。境界はmacOS、固定fixture IDとtestOnly、検査済みHost・Guest、期限、resource evidence、binding、空の環境とdefault-deny egressを要求する。許されるのは固定のRepository CommandとWorktree内の固定ファイルで、任意CommandやAI CLIではない（runner: crates/awop-runner/src/security/vm_boundary.rs:223、:255、crates/awop-runner/src/runtime/installed_vm_task.rs:383）。これは到達可能性のコード上の根拠であり、実機成功の記録ではない。
- 報告（未検証）: 観測事実 — 旧R12の最終記録は、局所署名済みinstalled Runner、専用DB・実TLS・実Guestで正常Task、Heartbeat、認証済みResult、DB一意保存を確認した。親Ticketは同じ最終SnapshotでSession、Claim、Task ingress、停止、新Sessionへの再接続と拒否系を報告する。旧R9はCancelを含むGuest制御を局所実測したが、これらは現行Rust配布物とStagingにおける5条件の一連の実測ではない（spec: implementation-tasks/05-local-runner/tickets/AWOP-05-11-C6-R12-installed-service-test-vm-bridge.md、AWOP-05-11-production-task-transport.md:95-101）。
- 報告（未検証）: 観測事実 — 旧障害試験では実macOSの通信遮断・復旧後、新Session、旧Session拒否、Cancel済み合成Taskの再開拒否を確認した。ただし対象Taskは通常受領Gateを越えずDISABLEDで、専用TunnelとVPS試験サーバーは試験後に撤去済みである（spec: implementation-tasks/12-acceptance-scenarios/tickets/AWOP-12-05-runner-faults.md:171-192）。これを現存の試験環境や実行中Taskの取消し成功とみなせない。
- 報告（未検証）: 観測事実 — ローカル混在試験では4構成でTask受領・結果再送・取消し・再接続が成功したが、取消しに関連する外部Git操作結果は合成データで、実Stagingの署名済みRunnerによる一連の実Task証拠ではない（spec: docs/migrations/rust/compatibility-matrix.md:84-95）。
- 報告（未検証）: 提案 — 次の試験の前提として、使用する署名済み配布物とソースの対応、試験専用入口がその配布物で利用可能か、既存Guest・Host・合成Worktreeと固定Commandの現存・適合性、登録とRepository binding、resource probe、Lease照会対応の稼働Control Plane、および各条件を観測できる対象限定Taskを確認する。旧Guestや撤去済み固定Commandの利用可能性、Staging更新、一般Task解禁を仮定しない。各条件の証拠を同じ対象・実行に結び付け、取消しと処理後の再接続を別々に記録する。
- 報告（未検証）: 未解決 — 指定scopeにはRustの実行ファイル入口が含まれず、指定されたsrc/binも存在しないため、配布物の通常起動から試験専用境界を選択できるか、具体的な引数や配布物への包含は確定できない。互換性マトリクスが参照する個別の配布・実機記録と既存機材の現状も指定read scope外であり、ソースと配布物の直接対応や試験準備完了は未確認。

## Follow-up

- Rust実行入口と配布構成、および互換性マトリクスが参照する該当実機・配布記録を読み取り対象に追加し、試験専用入口と配布物の対応を照合する。
- 既存Guest、Host、合成Worktreeと対象限定Taskの現存状態を、許可された読み取り範囲と方法で確認する。
