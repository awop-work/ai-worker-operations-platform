# AWOP-05-10-R36 実行Summary

- Worker: `coordinator`
- Attempt: 通常起動の受付同期を旧版と照合
- Outcome: `partial`
- Execution Repository: `runner`
- Updated At: 2026-12-06T05:40:11Z

## 実行結果

旧TypeScript `84ab9b8` は通常サービスで受付状態を照合し、有効なセッション、利用同意、Git識別、復旧確認がそろうと `COMPLETE_SETUP` と `RECONCILE` を送る。正式Ticket AWOP-05-10-R36には、旧版の製品サービスとControl Planeの実APIをローカルHTTPSでつないだ受入結果がある。

## 検証

- 旧 `src/runtime/remote-cancel-production-host.ts:1647-1657,1916-1936,1972-1974,2117-2126` と `src/runtime/runner-availability-sync.ts:115-160` で通常起動からの送信経路と安全条件を確認した。旧 `tests/integration/runner-availability-sync.test.ts:41-95` は、手動停止・再試行・Git不一致を検証する。
- 署名済み0.2.2と同じ製品ソースのRunner `6db0c39` では、`crates/awop-runner/src/runtime.rs:699-733,1425-1499` で試験用TaskHostがない通常起動から同期に到達しない。直近のStaging検証は受付設定が有効でも `RUNNER_PAUSED` で待機した。

## Findings

- 通常起動から受付状態を同期する機能は移植の残件。旧版の通常起動には、一般タスクを規定の制限下で実行する設定がない。正式Ticket AWOP-05-11は一般提供を無効とし、段階を分けて受け入れている。
- Control Plane `7712161` の `AVAILABLE` は会話対象選択とタスク受領の両方に使われる。受付同期を復元する際は、手動停止、同意、資格情報、現セッション、復旧状態、実行制限を保つ必要がある。

## Follow-up

- 正規の受付同期を復元し、通常起動の配布物とControl Planeで再確認する。一般タスクの実行を新たに有効にする作業は後続フェーズの対象として区別する。
