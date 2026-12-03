# parity-waiting-event-runtime 実行Summary

- Task: parity-waiting-event-runtime
- Worker: slot-1
- Attempt: dca6c259-1dbf-438c-8a0c-52326f086db6
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-30T15:02:28.968Z

## 実行結果

指定されたコミットを読み取り、旧版の WAITING 生成から ACK・再試行までの主要経路と、Rust 版で確認できた断絶を特定した。ただし、対象ソースと試験の全経路を網羅したとは確認できていないため、全数調査としては未完了。

## 変更Path

- なし

## 検証

- git rev-parse --verify 84ab9b8^{commit}; git rev-parse --verify f25d5bc^{commit}: 両コミットの存在を確認。現作業ツリーに未コミット差分があるため、調査は git show / git grep による指定コミットの読み取りで行った。
- 指定コミットの対象範囲に対する git grep および関連箇所の git show: 読み取りのみ。テストは実行していない。Git は一時キャッシュを作成できない警告を出したが、対象コミットの読み取りは成功した。

## Findings

- 報告（未検証）: 【観察・旧版の発生】84ab9b8 の src/security/vm-task-os-boundary.ts:1152 と :1496 は VM Host の Worker event を購読する。src/execution/task-execution.ts:202–229 は認証済みイベントを解析し、DECISION_REQUEST では実行停止を開始してから sink の結果を待つ。src/execution/runner-task-ingress.ts:717–747 は command の session と generation を確認し、producer に identity とイベントを渡す。通常 Host の producer 接続は src/runtime/remote-cancel-production-host.ts:1232–1235, :1327–1329。
- 報告（未検証）: 【観察・旧版の永続化と送信】src/runtime/cli-task-coordinator-state.ts:660–710 は claim、session、restoreGeneration 等を照合する。同ファイル:802–842 は decision notification と USER_DECISION_REQUIRED の waiting を作り、:845–884 は notification、decisionPending、waiting を同じ更新で保存する。:352–375 の排他更新は一時ファイルから rename する。:436–509 は安定した eventId と WAITING payload を作り、送信成功後に waitingEventDelivered を保存する。
- 報告（未検証）: 【観察・旧版の ACK と再試行】84ab9b8 の src/transport/transport-session.ts:227–252, :730–735 は channel.send の成功を待つ。src/transport/task-transport-http.ts:1098–1103, :1110–1148 では messages route の HTTP 応答を送信結果に変換し、204 を ACK として扱う。cli-task-coordinator-state.ts:469–513 は送信成功を記録し、失敗時は false を返す。:751–760 の再送ループは未送信状態を再評価し、remote-cancel-production-host.ts:1715–1720 が通常 Host で起動する。送信結果が不明な場合も同じ eventId で再試行される。
- 報告（未検証）: 【観察・別の旧版発生経路】src/runtime/cli-task-coordinator.ts:588–604, :630–658, :704–724 には session 不在・不一致、notification 送信失敗、受信した DECISION_REQUEST による WAITING がある。state の setWaiting は cli-task-coordinator-state.ts:521–529 で永続化後に送信を試みる。これらは Worker event の直接経路と区別する必要がある。
- 報告（未検証）: 【観察・同一／新 session】旧版の cli-task-coordinator.ts:424–430 は runnerId と sessionId の一致で claim と session を照合し、:755–764 は不在または不一致時に停止して waiting を記録する。Worker event 入口では cli-task-coordinator-state.ts:684–696 がさらに restoreGeneration を比較する。送信時は :451–456 で保存済み claim と session の一致を要求する。新 session へ旧 WAITING をそのまま送れるという根拠は確認できていない。
- 報告（未検証）: 【観察・Rust 側】f25d5bc の crates/awop-runner/src/security/vm_native_host.rs:132–154 は Host stream のイベントを収集し、:369–376 と security/vm_boundary.rs:439–445 は取得 API を提供する。しかし対象 Rust ソース・試験の take_events 検索では境界から NativeHost への委譲以外の呼出元は見つからなかった。workflow/coordinator.rs:51–67 の停止→保存→送信は抽象 WaitingPort に依存し、その実装と呼出は同ファイル:166–205, :263–269 の試験 Fixture でしか確認できない。これは通常起動の WAITING control event 送信・ACK・再試行の実装証明にはならない。
- 報告（未検証）: 【観察・Rust の claim 判定】f25d5bc の state/cli_task.rs:275–285, :308–325 は accepted result を現在 session と照合し、同じ operationId なら claim 全体と runnerId・sessionId・restoreGeneration を含む session 全体の完全一致だけを replay として保存状態を維持する。異なる operationId では waiting、waitingEventDelivered、repositoryId を消す。同ファイル:462–509 は完全 replay、:512–548 は新 session・新 execution の RESUME を試験している。この判定は WAITING event の再送実装そのものではない。
- 報告（未検証）: 【観察・試験限定】84ab9b8 の tests/integration/awop-09-22-c3-runner-cli-coordinator.test.ts:516–588 は stub transport による成功・重複抑止、:596–661 は失敗後の replay、:667–723 は別プロセス状態を模した Host replay を検証する。tests/integration/awop-09-22-c3-d0-worker-boundary.test.ts:130–145 は試験 Host がイベントを注入する。tests/integration/parent-cli-task-gate/parent-cli-production-entry.ts:1341–1358 は試験 transport が notification を WAITING に追加して送るため、通常 Host の送信内容の証拠として扱えない。

## Follow-up

- 残る指定範囲の全 Runner ソースと試験を追跡し、通常起動で実際に DECISION_REQUEST を発生させる producer の有無、および同一・新 session の再接続時の全分岐を確定する。
