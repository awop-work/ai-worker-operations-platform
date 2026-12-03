# g1-normal-runner-service-receipt-parity 実行Summary

- Task: g1-normal-runner-service-receipt-parity
- Worker: slot-1
- Attempt: 60c1a8fe-f450-4743-a5d6-e8544c28c8fe
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-30T10:28:27.844Z

## 実行結果

通常の一覧、HTTP RECEIVE、実行コマンドの受信、OS 実行は別の段階であり、両リビジョンとも通常の導入構成には普通の AI_CLI を安全に実行できる具体的な OS ホストを確認できなかった。Rust は通常構成で TaskHost がないため、一覧は利用できても RECEIVE とコマンドポーリングはホスト構成の段階で止まる。TS は HTTP RECEIVE と実行境界を別に扱う。ただし、OS provider 不在のまま HTTP claim が受理された後、通常導入経路で最終結果が利用者に配送されるまでの到達性は確定できなかった。

## 変更Path

- なし

## 検証

- git rev-parse 84ab9b8 f25d5bc; git ls-tree, git show, git grep: ローカル Git オブジェクトを読み取り、TS 84ab9b88b281af2aac237c1239f0b1e0951f273a と Rust f25d5bc32fd83dde3bb13ed544780883924e7ff4 を確認した。サービス、テスト、実装は実行していない。

## Findings

- 報告（未検証）: 観察 — 要件 8.7 は必要な実行制限を適用できない Runner について、Implementation Task と Repository 由来 Command の受領を disabled にし、設定手順を表示するよう求める（requirements/05-local-runner.md:145、165）。一覧の参照や HTTP 応答の受領だけを OS 実行成功の証拠にはできない。
- 報告（未検証）: 観察 — TS 84ab9b8 の実際の installed entrypoint は src/runtime/main.ts:1515-1526 の service 分岐で、選択された CLI 設定を startup options に渡す。引数なしの runRunnerMain() が unavailable であることだけでは installed service の挙動を表せない。通常 startup では testOnlyVmTaskBoundary を渡さず、src/runtime/installed-vm-task-boundary.ts:285-310 は既定の boundary options をそのまま返す。明示的な test-only 境界の owner policy は REPOSITORY_COMMAND のみを許可する（同:259-269）。これは普通の AI_CLI の production 実行ホストではない。
- 報告（未検証）: 観察 — TS の task list と RECEIVE はそれぞれ /api/runner/v1/tasks/read と /api/runner/v1/tasks/claim を使う（src/runtime/cli-task-transport.ts:38-41、607-631）。RECEIVE は登録、現在 session、リクエストおよび応答の検証を経て、受理された claim を coordinator に bind して永続化し、CLI に応答 JSON を返す（src/runtime/main.ts:1049-1062、1142-1168、src/runtime/cli.ts:893-904）。この処理自体は OS 実行の成功を意味しない。
- 報告（未検証）: 観察 — TS installed service は command claim loop を構成し、受信 command を ingress に渡して worker result を coordinator に投影する（src/runtime/remote-cancel-production-host.ts:1721-1735）。availability reconciliation は登録、credential、全対象 binding、接続 session と safety 条件を検証し、各 binding が AVAILABLE／ENABLED／READY のときだけ session を承認する（src/runtime/runner-availability-sync.ts:104-113、115-166）。その safety gate は reconnect reconciliation と ingress の受領状態に結び付く（src/runtime/remote-cancel-production-host.ts:1640-1657、1915-1934、2113-2125）。
- 報告（未検証）: 観察 — TS の認証済み execution command が durable ingress に到達した場合、operation journal を介して実行結果を記録する（src/execution/runner-task-ingress.ts:415-445）。実行準備では AI_CLI の provider permission を先に検査し、失敗なら execution-authorization-denied、OS 境界が不在または非 macOS なら os-boundary-unavailable を理由とする DISABLED を返す。その他、受領停止、stop capability、resource gate なども別々の停止理由を持つ（src/execution/task-execution-gate-preparation.ts:125-199）。したがって OS 不在時の理由は常に os-boundary-unavailable とは限らない。
- 報告（未検証）: 観察 — Rust f25d5bc の通常 installed service は test-only VM boundary の準備に成功しなければ TaskHost=None で起動する（crates/awop-runner/src/main.rs:606-623、crates/awop-runner/src/runtime.rs:666-703）。接続と登録がある場合、task list は host を要求せず read 結果 JSON を返せる。一方、通常 RECEIVE は macOS、接続、および host.receipt_ready を要求し、満たさなければ「Runner操作を確認できませんでした。再送せずAWOPの状態を確認してください。」で終了する（crates/awop-runner/src/runtime.rs:1090-1140、runtime/task_cli.rs:19-23、206-241）。このエラーは設定手順自体ではない。
- 報告（未検証）: 観察 — Rust の最も早い欠落 producer は通常 installed service の TaskHost である。command lane と、その内部の availability reconciliation、command claim、result sender は host があり接続済みのときにだけ生成される（crates/awop-runner/src/runtime.rs:1348-1420）。したがって通常の host 不在構成では、OS 不在を理由とする実行結果を送る段階まで到達しない。Coordinator が独立確認した Pilot 0.2.1 の availability-report lane 追加は、この source revision の実行 host の存在を示すものではない。
- 報告（未検証）: 観察 — Rust で host が構成された場合、idle 時の claim は session、resource、receipt reconciliation を確認し、署名付き command と独立した scope を検証する（crates/awop-runner/src/runtime/commands.rs:340-395、689-756）。worktree または lease を確保できなければ、到達可能な dispatch は journal に未開始の DISABLED／worktree-boundary-unavailable を記録し得る（同:470-545、runtime/execution.rs:345-383）。結果送信は journal の同一結果、現 session、credential と scope を再検証し、成功後に通知済みとする。送信失敗時は確定通知扱いにしない（runtime/commands.rs:620-646、runtime/result.rs:153-195）。
- 報告（未検証）: 観察 — Rust の実際に wired された InstalledVmTask は明示的 test-only fixture で、task_payload は固定の REPOSITORY_COMMAND のみを受け付け、AI_CLI を拒否する（runtime/installed_vm_task.rs:1、178-198、411-440）。fixture の完了は COMPLETED、CANCELED、TIMED_OUT 等と release 状態に応じた結果を生成する（同:458-506）。汎用 TaskHost の注入点や CLI adapter の存在は、普通の AI_CLI を実行する production branch の証拠にはならない。
- 報告（未検証）: 判断 — 移行 parity の評価では、一覧・HTTP claim の認証と永続化、コマンドの署名・scope 検証、journal と結果配送を OS 実行 capability と分けて扱える。ただし要件 8.7 の受領停止を緩めたり、test-only fixture を production OS adapter とみなしたりする根拠はない。新しい OS 実行 adapter の設計は本レビューの対象外である。

## Follow-up

- 未解決 — TS で OS provider 不在のまま authenticated HTTP RECEIVE が受理された具体的な条件と、その後に届く command の実際の terminal result が利用者へ配送されるまでを、claim loop の gate と result transport を続けて追跡する必要がある。
- 未解決 — 要件 8.7 の設定手順表示について、対象 source 範囲だけでは通常の host 不在時に利用者が到達する具体的な案内を確認できなかった。
