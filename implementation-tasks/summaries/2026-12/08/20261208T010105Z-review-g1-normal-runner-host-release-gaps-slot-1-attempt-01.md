# review-g1-normal-runner-host-release-gaps 実行Summary

- Task: review-g1-normal-runner-host-release-gaps
- Worker: slot-1
- Attempt: bf4b7157-5d63-4007-b662-d59fc7f28eec
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-12-08T01:01:05.318Z

## 実行結果

固定ソース70cb1faの指定範囲では、実行制限を満たして一般Taskを受領できるinstalled hostは確認できない。通常起動にはhostが接続されず、接続可能なVM hostは合成Repository Command専用である。旧84ab9b8の入口も、一般hostを無条件に有効化する根拠にはならない。

## 変更Path

- なし

## 検証

- 指定されたソース、旧commitの起動入口、ADR・要件・対象Ticketの読み取り照合: 静的レビューのみ。契約に従い試験起動、ファイル変更、外部接続は行っていない。登録側に70cb1faが存在しないため、指定された固定ソースの作業ツリーを参照した。

## Findings

- 報告（未検証）: 【確認事実・旧新比較】旧84ab9b8のsrc/runtime/main.ts:1464では通常serviceの設定にproviderと明示された試験用VM境界を渡し、同:1498の直接起動は具体的adapterがなければunavailableへ倒す。現行crates/awop-runner/src/runtime.rs:714では試験用境界からInstalledVmTaskを準備できた場合だけhostを接続し、それ以外はhostなしで起動する。汎用hostの注入口が存在することと、通常installed serviceに利用可能なhostが構成されていることは別である。
- 報告（未検証）: 【確認事実・合成入力】crates/awop-runner/src/runtime/installed_vm_task.rs:476はREPOSITORY_COMMANDと固定COMMANDだけを受け、workflowやprovider permission付き入力を拒否する。native/vm-task-host.swift:14、:288、:350は固定fixture ID、専用marker、固定スクリプトと1〜30秒の試験期限を要求する。任意の実TaskやAI CLIをこの経路へ流せる実装ではない。
- 報告（未検証）: 【確認事実・流用候補】同installed_vm_task.rs:60、:125は停止・共有解除等の証拠が不足すると保持対象付きblockerを返し、:399、:499、:612では登録・session generation、binding、lease、Worktree権限を照合する。native/vm-task-host.swift:1020は認証済みGuest結果とGuest停止・共有解除を結果に結び付ける。これらの契約とfail-closed処理は一般hostの設計に流用できるが、合成fixtureの受入結果だけでは一般Taskの安全性を証明しない。
- 報告（未検証）: 【確認事実・資源制限】crates/awop-runner/src/security/resource_limits.rs:12の既定値は試験用probe値で、Gateの列挙対象はCPU、Memory、実行時間の3種類であり、File Descriptorの独立した証拠は含まれない。同resource_probe.rs:258には一致するprobe結果と固定wrapperによる起動があるが、Host側probeの成功だけからGuest内の一般Task全体への4資源の適用を推定できない。対象Ticket AWOP-05-11-production-task-transport.md:101は試験GuestでのR11資源確認と一般提供用OS・権限行列を区別している。
- 報告（未検証）: 【確認事実・停止】crates/awop-runner/src/security/vm_native_host.rs:96のHost descendant observerはUnavailableを返す。同:301のtimeout経路はgroupとstreamの待機を行っても結果取得失敗を返す。native/vm-task-host.swift:1026のTask process tree判定は認証済みGuest結果に依存するため、一般Taskのdetach、double-fork、権限外processを含む停止保証は、この指定範囲だけでは実証できない。
- 報告（未検証）: 【提案】一般Task用には、固定fixtureの除去に加え、認可済みTask・binding・Worktreeの実入力を検証してGuestへ渡す専用hostと、Task種別ごとのOS強制隔離を構成する。Worktree外・Credential store・SSH agentへの到達拒否、Repositoryのdefault-deny egressとProvider用通信の分離、CPU・Memory・File Descriptor・時間のTask全体への適用を、対象OS・権限で証明し、欠落時は受領を閉じる。根拠はdocs/adr/0003-local-runner-safety-boundary.mdの共通Gateとrequirements/05-local-runner.mdの安全境界。
- 報告（未検証）: 【提案】停止時はGuest内Taskと既知の離脱descendant、Host helper、Guest停止、共有解除、制御状態の解放をそれぞれ確認し、不明・権限拒否・残存時は保持対象を返す。状態の所有者・権限、session／restore generation、binding・leaseの再検証も、通常起動と再接続・取消の実経路で検証する。既存の合成正常系を一般Taskの証拠に転用しない。
- 報告（未検証）: 【未解決】一般提供に必要なGuest内の実装・対象OS／権限行列・Provider egress・実Taskでの隔離と停止の実測は、指定範囲の証拠では確認できない。R10 Ticketの実Guest成功は合成Taskの認証済み結果と片付けの証拠であり、一般Task受領やProvider通信の承認ではない。

## Follow-up

- なし
