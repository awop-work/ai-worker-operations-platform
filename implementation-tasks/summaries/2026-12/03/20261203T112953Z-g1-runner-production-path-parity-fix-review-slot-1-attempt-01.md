# g1-runner-production-path-parity-fix-review 実行Summary

- Task: g1-runner-production-path-parity-fix-review
- Worker: slot-1
- Attempt: 7cf12b6f-c55c-4fba-8d1a-b8890c6f2d4a
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-03T11:29:53.819Z

## 実行結果

現行の通常 service では、受領・再開・判断回答の実装が存在しても、試験用 VM 境界が指定されなければ TaskHost が作られず、製品経路から到達できない。固定版 84ab9b8 の Coordinator 構成との差と、再利用可能な認可・実行境界を確認した。ただし、旧版の通常起動から Worker 通知までの接続全体と、現行の通知生成経路の不在は、指定範囲だけでは完全に検証できていない。

## 変更Path

- なし

## 検証

- ローカル Git の status、差分、84ab9b8 の tree と対象ソースを読み取り: 実施。84ab9b8 は 84ab9b88b281af2aac237c1239f0b1e0951f273a に解決した。Git は一時キャッシュを作成できない警告を出したが、読み取り結果は取得できた。
- テスト・実行: 未実施。契約でコード実行、試験 VM、ネットワーク操作は禁止されている。

## Findings

- 報告（未検証）: 【確認事実・P1】通常 service は main.rs:559-619 から serve_installed_with_analysis を呼ぶ。main.rs:600-607 の境界は明示的な試験設定からのみ作られ、runtime/installed_vm_task.rs:60-69 の prepare は境界が None なら失敗する。runtime.rs:676-703 は失敗時に TaskHost=None で起動し、runtime.rs:1348-1420 はホストがなければ command lane を作らない。runtime.rs:1103-1114 の CLI receive／resume もホスト準備を要求するため、通常構成では送信に到達しない。これは固定版の機能が全面的に通常起動で動作していたことの証明ではなく、現行の静的な到達不能性である。
- 報告（未検証）: 【確認事実】公開 serve も runtime.rs:627-663 でホストなしを渡す。試験ホストは runtime/installed_vm_task.rs:178-198 で限定された REPOSITORY_COMMAND のみを受け付け、同ファイル:357-358 は workflow を拒否し、:458-501 は fixture 実行と結果を構成する。これを一般の AI CLI／Implementation Task の本番ホストとして扱う根拠はない。
- 報告（未検証）: 【確認事実】現行の受領・再開部品は runtime/task_cli.rs:245-260, 303-351, 374-407 にある。再開時は旧 Execution、回復状態、サーバー状態、Worktree 等の検証と現在 Session を照合し、応答後も検証して状態を保存する。transport/cli_task_read.rs:292-335 は RECEIVE／RESUME と旧 Execution ID、Runner・Session・利用者等を request に束ねる。送信可能性は runtime.rs:1103-1125 のホスト・接続条件と transport 側の認可にも依存する。
- 報告（未検証）: 【確認事実】Worker 実行結果の Control Plane 向け送信は runtime/commands.rs:620-644 から runtime/result.rs:120-193 に至り、保存済み結果の再読込、Session・世代・Credential・対象範囲の再認可、送信後の再照合を行う。これは利用者 CLI 向け判断通知とは別の経路である。runtime/task_decision_cli.rs:141-216, 219-255 は保存済み claim と通知を照合し、:333-373 は提示された選択肢のみを journal 経由で回答する。runtime.rs:1019-1052 は回答変更時に現在のホストと回復状態を要求する。
- 報告（未検証）: 【固定版との差】84ab9b8:src/runtime/main.ts:1017-1062, 1105-1117 は Task transport と CLI Task Coordinator を構成し、同ファイル:1143-1198 は claim と判断回答を接続する。84ab9b8:src/runtime/cli-task-coordinator.ts:630-732, 821-882 は通知の保存・送達と判断回答を扱い、同ファイル:104-107 は回答受理後も明示的な再開を待つとする。84ab9b8:src/runtime/cli-task-transport.ts:39-43, 607 は claim／decision の送信部を持つ。現行は送信・回答・watch の部品を持つ一方、通常起動の TaskHost 欠落によって到達性が異なる。旧版の当該構成も環境と注入依存関係が必要であり、無条件の本番稼働とは判断できない。
- 報告（未検証）: 【確認事実】requirements/05-local-runner.md の 8.2、8.6、8.7 は、永続化された受領同意、Repository の利用者許可、接続・安全条件、最新の認可、制限を適用できない場合の Implementation Task／Repository 由来 Command の無効化を要求する。runtime.rs:237-252 の SessionReceipt は現在 Session、Service の受領可否、ホストと資源制限を確認する。runtime/installed_vm_task.rs:109-131, 270-315 は登録と承認済み binding、世代、scope を照合する。runtime/execution.rs:315-425 は Session／世代、再認可、Worktree identity、Lease と単一 owner を確認する。これらを迂回してホスト存在だけで受領を開く修正は要件を満たさない。
- 報告（未検証）: 【提案】最初の実装範囲は、既存差分のない runtime.rs と新規の通常実行ホスト構成に限定し、正規の実行制限・資源証拠・Repository binding・同意・Session 認可が揃った場合だけ TaskHost を提供する設計を先に確定すること。既存の SessionReceipt、commands の claim／lease／result、execution Service と Worktree 発行境界を再利用し、準備不足は閉じたまま理由を提示する。main.rs、runtime/execution.rs、execution/ingress.rs および複数 transport ファイルには既存差分があるため、変更前に所有者と調整する。通常ホストの安全な実装が確認できなければ、単に fixture を接続して受領を開かない。
- 報告（未検証）: 【必要な検証】通常 service のホスト未準備時に receive／resume・Implementation Task・Repository 由来 Command が送信または実行されないこと、同意・設定保存・接続・Repository 許可と資源制限の欠落、失効／世代交代／Lease 喪失をそれぞれ拒否することを検証する。準備済みの正規境界で受領→実行→保存済み結果送信→CLI 通知→明示回答→再開を通し、結果送信応答喪失時の再送 identity、古い通知・Session の拒否、取消・停止と resource 解放も確認する。実際の検証は別途許可された環境と契約で行う。

## Follow-up

- 現行の正規 AI CLI 実行ホスト、Worker 通知生成・CLI Coordinator への接続、旧版 installed service の完全な起動経路を確認するため、それらの所有ファイルを明示した追加の読み取り範囲が必要。
- 通常ホストに必要な実行制限を本番環境でどの境界が証明するか、および既存差分の担当者との調整を確認する。
