# g1-normal-runner-service-receipt-parity 実行Summary

- Task: g1-normal-runner-service-receipt-parity
- Worker: slot-1
- Attempt: db3068d2-dba5-4b24-9bde-c0527e0bc137
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-30T10:25:48.922Z

## 実行結果

通常の一覧・HTTP RECEIVE・常駐サービスのコマンド取得・OS実行は別の経路であり、前提条件も異なる。TS 84ab9b8 の通常 installed service は OS provider がなくても認証済みコマンドを取得し、到達した実行ゲートが安全停止結果を返せる。Rust f25d5bc の通常 installed service は Task host がない場合、RECEIVE とコマンド取得自体を閉じる。Rust の ingress 実装は指定 read_scope 外のため、受理済みコマンドの全 terminal 経路の比較は完了していない。

## 変更Path

- なし

## 検証

- git rev-parse 84ab9b8 f25d5bc; git show / git grep on declared runner paths: ローカル Git object を読み取り専用で確認。TS は 84ab9b88b281af2aac237c1239f0b1e0951f273a、Rust は f25d5bc32fd83dde3bb13ed544780883924e7ff4。ライブサービスやテストは実行していない。

## Findings

- 報告（未検証）: 観察 — TS の installed entrypoint: README.md:33,76 と src/runtime/main.ts:1470-1486,1511-1525（84ab9b8）では、署名 Native Host／LaunchAgent が同じ Node entrypoint を使い、service 分岐が runRunnerInstalledService を構成する。引数なし runRunnerMain の disabled 分岐だけを根拠に installed service 全体が停止すると判断することはできない。
- 報告（未検証）: 観察 — 通常一覧: TS は src/runtime/runner-task-read-defaults.ts:20-75、src/runtime/cli.ts:716-720,850-861 で Project、client、Runner binding 等を解決し、認証済み read の JSON を表示する。client 未設定と Project binding 不明には別の案内がある。Rust は crates/awop-runner/src/runtime.rs:1090-1102,1131-1140 と runtime/task_cli.rs:145-175,206-240（f25d5bc）で認証済み Session／登録と binding、client を使って一覧を返す。ここでは Task host や VM の存在を一覧条件にしていない。
- 報告（未検証）: 観察 — HTTP RECEIVE: TS は src/runtime/runner-task-command-defaults.ts:80-114 で一覧と共通の identity defaults を解決し、src/runtime/main.ts:1049-1062,1142-1168 と src/runtime/cli-task-transport.ts:39,607 で HTTP claim を送り、accepted claim を coordinator に bind・永続化する。src/runtime/cli.ts:893-904 は検証済み claim response を JSON 出力する。この経路に OS boundary を直接要求する条件は見当たらない。受理は実行成功を意味しない。
- 報告（未検証）: 観察 — Rust の HTTP RECEIVE: crates/awop-runner/src/runtime.rs:1103-1140 は macOS、接続済み、Task host の receipt_ready を通常 claim の前提とし、満たさなければ unavailable を返す。runtime/task_cli.rs:19-23,365-425 は成功時に応答を表示し、非 REJECTED claim を永続化する。host 不在時の操作結果は「Runner操作を確認できませんでした。再送せずAWOPの状態を確認してください。」となる。これは TS の HTTP RECEIVE と異なる前提である。
- 報告（未検証）: 観察 — availability と polling: TS の src/runtime/runner-availability-sync.ts:95-160 は現在の Session、登録、credential の可用性、同意済み binding と Git identity、reconciliation の安全条件を確認し、全 binding が AVAILABLE／ENABLED／READY の場合に受付を承認する。src/runtime/remote-cancel-production-host.ts:1636-1662,1684-1735,1973-1974 は reconciliation と availability を結び、同じ Session transport の claim loop を構成する。一方 src/transport/task-transport-http.ts:914-944 の polling 自体は有効な Session を条件に claim し、CLAIMED を ingress に渡して結果を送る。受付承認と polling は同一の条件ではない。
- 報告（未検証）: 観察 — Rust の availability と polling: crates/awop-runner/src/runtime.rs:299-339,1348-1420 は接続済み Session と Task host があるとき SessionLane を作る。runtime/commands.rs:340-348,381-399 では idle 時は recovery／availability reconciliation と host・resource readiness を再確認してから claim し、実行中は停止命令のため polling を継続する。host がない通常起動では lane を作らない。
- 報告（未検証）: 観察 — TS の認証済み claim 後: src/execution/runner-task-ingress.ts:261-309,645-664,976-977 は Session と receipt 状態、durable operation、Worktree を確認して実行へ進む。receipt が閉じていれば runner-receipt-disabled、Worktree が不明なら worktree-boundary-unavailable が先に返り得る。src/execution/task-execution-gate-preparation.ts:125-152 と task-execution.ts:686-689 では AI_CLI の許可検証後、OS boundary 不在または非 Darwin なら os-boundary-unavailable を返す。task-execution-contract.ts:482-497 の結果は DISABLED、started:false、exitCode:null であり、task-transport-http.ts:732-768,934-942 が安全な result として送る。つまり provider 不在時に必ず同じ理由になるとは限らず、到達した最初の失敗ゲートが結果を決める。
- 報告（未検証）: 観察 — 実行可能な境界の出所: TS の通常 service startup は選択 CLI を渡すが、任意の OS adapter は構成しない（src/runtime/main.ts:1476-1486,1517-1525）。src/runtime/installed-vm-task-boundary.ts:190-229,285-298 の具体的な installed VM 境界は明示の testOnly fixture と guest／host を要求する。これらの指定範囲内では、通常 production 構成で普通の AI_CLI を実行できる OS boundary は確認できなかった。
- 報告（未検証）: 観察 — Rust の具体的な境界: crates/awop-runner/src/main.rs:61-65,606-624 と runtime.rs:666-703 は明示の testOnly VM fixture を準備できた場合に限り installed Task host を渡し、それ以外は None とする。runtime/installed_vm_task.rs:60-69,178-198,267-307 はその host を resource probe と固定の REPOSITORY_COMMAND payload に制限し、通常 AI_CLI を scope 解決で受理しない。fixture の terminal 結果は同ファイル:488-509 に COMPLETED／FAILED／UNKNOWN と resource release 未確認時の結果がある。これは普通の AI_CLI が成功する production branch の証拠ではない。
- 報告（未検証）: 未解決 — タスク契約は ingress/execution の追跡を要求するが、Rust の crates/awop-runner/src/execution や transport は明示 read_scope に含まれていない。runtime/commands.rs から先の認証済み claim の検証、journal、result 送信と全 terminal outcome は確定できない。また Pilot 0.2.1 の適用性は契約に記載された Coordinator の独立確認を前提とし、private artifact は検証していない。

## Follow-up

- 完全な revision-pinned 比較には、Rust の crates/awop-runner/src/execution と必要な transport の該当ファイルを read_scope に追加してください。
