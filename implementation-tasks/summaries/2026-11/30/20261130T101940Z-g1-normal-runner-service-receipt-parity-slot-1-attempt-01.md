# g1-normal-runner-service-receipt-parity 実行Summary

- Task: g1-normal-runner-service-receipt-parity
- Worker: slot-1
- Attempt: f39723b7-21d4-4710-ba73-e7a60b7d1c2f
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-30T10:19:40.880Z

## 実行結果

指定された CODEX provider だけでは、f25d5bc の通常の Rust service は通常の AI_CLI Task を受信・実行できません。移植前の TypeScript installed service も、通常起動では Task の OS 実行境界を供給していません。ただし、TypeScript 側の RECEIVE の最終判定と、指定された availability-report-only pilot の具体的な差分を確認できなかったため、receipt の完全な parity や移植による回帰の有無は確定できません。

## 変更Path

- なし

## 検証

- ローカル Git オブジェクトと指定された Runner の読み取り範囲を調査: 84ab9b88b281af2aac237c1239f0b1e0951f273a と、その子である f25d5bc32fd83dde3bb13ed544780883924e7ff4 を比較。サービスやテストは実行していません。

## Findings

- 報告（未検証）: 観測事実 — 旧 TypeScript の実際の installed 経路は、84ab9b8:README.md:33,76,134 と native/runner-host.swift:40 を起点とする main.js の service mode です。src/runtime/main.ts:1476-1485,1517-1525 は選択された provider を conversationCliProvider として渡し、runRunnerInstalledService を localCli: true で起動します。引数なしの runRunnerMain の disabled report は、この installed 経路そのものではありません。
- 報告（未検証）: 観測事実 — TypeScript の capability producer は src/runtime/remote-cancel-production-host.ts:779-802 の createInstalledTaskBoundaryOptions です。src/runtime/installed-vm-task-boundary.ts:285-298 により、通常の testOnlyVmTaskBoundary 未指定時は空の base を返し、OS boundary を生成しません。明示的な VM fixture の場合だけ同ファイル:233-282 が resourceGate、osBoundary、stopCapability と receipt gate を供給します。同:259-264 の owner policy は REPOSITORY_COMMAND のみを許し、通常 AI_CLI の実行経路ではありません。
- 報告（未検証）: 観測事実 — TypeScript host は別途 workflow host と provider を構成しますが、src/runtime/remote-cancel-production-host.ts:1263-1289 の workflow host は受領済み claim の client と session を照合する選択器です。OS 実行境界を作るものではありません。同:1721-1745 と src/runtime/main.ts:733-735 は通常 command の ingress と task-less initial analysis の ingress を分けています。initial analysis で provider を使えることは通常 Task の実行能力を意味しません。
- 報告（未検証）: 観測事実 — TypeScript の availability producer は src/runtime/remote-cancel-production-host.ts:1915-1935 の createRunnerAvailabilitySync で、同:1640-1651,2114-2125 が reconciliation と ingress の safety gate に接続します。src/runtime/runner-availability-sync.ts:104-113,121-154 は current session、safety、credential、binding と server availability を確認します。src/runtime/cli-task-transport.ts:517-551 は RECEIVE request を構築する transport であり、Task の受領または command 実行の証明ではありません。
- 報告（未検証）: 観測事実 — Rust では f25d5bc:native/runner-host.swift:29-46,57-66 の Rust bundle 分岐が awop-runner-runtime に引数を渡します。crates/awop-runner/src/config.rs:97-104 の CODEX 設定は provider 選択です。main.rs:570-625 は provider 設定を読み、明示的な test VM 引数からのみ VmBoundary を生成して serve_installed_with_analysis に渡します。
- 報告（未検証）: 観測事実 — Rust の TaskHost producer は crates/awop-runner/src/runtime/installed_vm_task.rs:60-69 の prepare で、boundary がなければ None です。runtime.rs:666-703 はその場合 task_host=None で service を起動します。runtime.rs:1103-1112 は通常の claim に receipt_ready を要求し、同:1131-1140 は list を別経路で処理します。同:1348-1351 は TaskHost がある場合だけ command lane を作ります。SessionReceipt の safety_ready は同:237-250、実行前の再確認と host.execute は runtime/commands.rs:340-348,470-485,541-570 です。
- 報告（未検証）: 観測事実 — Rust の fixture host は runtime/installed_vm_task.rs:267-275 で session と登録状態を確認し、同:411-465 は REPOSITORY_COMMAND 用の VM fixture を実行します。通常 AI_CLI を実行する代替の documented normal launch path は、指定された範囲では確認できませんでした。
- 報告（未検証）: 未解決 — f25d5bc は旧 TypeScript revision 84ab9b8 の直接の子ですが、依頼にある availability-report-only pilot の commit または差分は特定できませんでした。署名済み 0.2.1 artifact の内容も、ローカル Git オブジェクトだけでは確認していません。したがって pilot 適用後の実物については断定できません。
- 報告（未検証）: 未解決 — TypeScript の通常起動で OS 実行境界がないことは確認しましたが、指定 read scope 外にある ingress 側の最終的な receipt 判定は確認していません。そのため、旧 TypeScript でも RECEIVE 自体が必ず拒否されるとまでは断定できず、Rust の receipt guard が既存の挙動と同じか、receipt 段階の回帰かは未確定です。

## Follow-up

- availability-report-only pilot の具体的な commit または適用差分を提示してください。
- TypeScript ingress の receipt 判定を所有するファイルを読み取り範囲に追加してください。
