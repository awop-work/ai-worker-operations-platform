# review-r1-legacy-git-operation-notification 実行Summary

- Task: review-r1-legacy-git-operation-notification
- Worker: slot-2
- Attempt: a97f8a79-9ce7-4f4a-a160-377d1ef60390
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-05T07:54:05.350Z

## 実行結果

指定された bare PUSH の保存済み成功結果は、現行 Rust installed lane では通知・収束できず、安全側に待機する。旧 Integration は注入した Reconciler を通す検証であり、通常の installed composition や実 Control Plane における成功の証拠ではない。旧実行ファイルの全経路でこの形の行が生成されたかは、指定された読取範囲からは確定できなかった。

## 変更Path

- なし

## 検証

- 読み取り専用のソース調査、git show 84ab9b8、git status --short: 実施。テスト、実装、外部接続、実 Git 操作は行っていない。現行 Runner worktree には多数の既存差分があり、それを現行ソースの証拠として扱った。

## Findings

- 報告（未検証）: 観察: 84ab9b8 の tests/integration/awop-09-02-git-notification-reconcile.test.ts は、action=PUSH と branch だけの intent を Journal に直接投入し、SUCCEEDED、NOT_NOTIFIED として保存する。実 Git 操作は行わず、MATCHED を返す observer、再開認可、checkpoint、worktree を注入し、Session fixture の送信内容と NOTIFIED 遷移を検証する。旧責務の所有者は TypeScript の Git operation reconciler、消費者は reconnect reconciler から呼ばれる Session reporter である。
- 報告（未検証）: 観察: 旧 installed task claim の回復は src/transport/task-transport-http.ts:903 から reconnect handler に入り、src/runtime/remote-cancel-production-host.ts:1333 と :1646 の通常構成は checkpoint、execution resume、fresh state、worktree、journal、transport を渡すが Git operation reconciler を組み立てない。src/recovery/reconnect-reconcile.ts:652 は対象操作が存在してポート未指定なら DEPENDENCY_UNAVAILABLE とする。したがって、当該 fixture が示す回復成功は注入された Integration の経路であり、通常 installed claim recovery の証拠ではない。
- 報告（未検証）: 観察: crates/awop-runner/src/state/journal.rs:51、:303 は行の外側の形式と必須フィールドを検査するが intent の形を Finalizer に限定しない。正常な旧 Journal document として保存された当該行は read/list で開ける。ただし実ファイルの移行や保存形式の実行検証はしていない。
- 報告（未検証）: 観察: checkpoint が空の場合、crates/awop-runner/src/recovery/reconnect.rs:18 の journal_is_idle は SUCCEEDED の GIT_EXTERNAL でも NOT_NOTIFIED なら false とし、runtime/execution.rs:139 の受領安全判定を通さない。checkpoint がある場合、recovery/local.rs:113 は独立した旧 COMMAND/EXECUTE と認可済み workflow から所有 identity を復元するため、fixture の Git 行だけでは JournalMismatch になる。対応する正当な identity が別に存在しても、runtime/lease_checkpoint.rs:204 はこの行を unconfirmedExternal に入れ、recovery/local.rs:324 は ExternalUnconfirmed として停止する。新 Session になっただけでは解消しない。
- 報告（未検証）: 観察: crates/awop-runner/src/runtime/installed_finalizer.rs:79 は intent.kind=RUNNER_FINALIZER、完全な command、結果 ID、digest、Session などを要求する。transport/finalizer.rs:137、:326 も同種の行だけを解釈するため、bare PUSH は通常通知にも旧 Session の reclaim にも選択されない。現行 Finalizer の正当な保存済み結果は、現在の所有権と claim 条件を満たす場合に送信し、ACCEPTED または DUPLICATE と保存行の一致を確認してから NOTIFIED にする（installed_finalizer.rs:225、:297）。これは当該 legacy 行の検証とは別である。
- 報告（未検証）: 観察: terminal UNKNOWN は保存済み成功の再通知とは別である。installed_finalizer.rs:103 は UNKNOWN を通常 pending 配信から除外し、runtime/operations.rs:10 は認可された Finalizer の再観測が成功した場合に新たな観測結果を送り、元の UNKNOWN 行を通知キーとして扱う。これも bare PUSH の consumer ではない。
- 報告（未検証）: 観察: Control Plane の crates/awop-control-plane/src/runner_task_liveness.rs:157、:240 は payload digest と現在の認証 Session を確認し、:385 の authorize_scope は envelope の旧 execution が現在 Session、generation、claim、lease に結び付くことを要求する。旧 fixture の新 Session と旧 execution の組合せはそのままでは認可されない。また bare intent には result.status がないため、仮に他の条件を満たしても :262 の結果分類は UNKNOWN であり、保存済み SUCCEEDED の報告にはならない。git_operation_reports.rs:90、:119 は同一 operation の既存 audit／outbox 内容と Session の一致も要求する。
- 報告（未検証）: 提案: 最小の確認経路は、旧 fixture の正確な Journal 行を使った Rust の局所回復テストで read/list、idle 判定、checkpoint ありの ExternalUnconfirmed、Finalizer 非選択を確認し、別途 Control Plane の認可テストで旧 execution／新 Session と bare payload の扱いを確認すること。実 Git、外部接続、認可や再実行保証の緩和は不要である。C2 の保存済み結果通知を現行環境でも受け入れ条件とするなら、所有者・実状態観測・旧結果と現在認可の安全な対応付けを備えた明示的な互換経路が欠けている。

## Follow-up

- 旧 executable の別経路で bare PUSH 行が実際に生成されたか、また本番移行対象として必要かを確定するには、該当する旧 Git 操作実行元と配布・移行経路の読取範囲が必要。
