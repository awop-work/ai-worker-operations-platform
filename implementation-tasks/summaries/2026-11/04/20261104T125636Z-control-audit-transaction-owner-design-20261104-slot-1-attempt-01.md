# control-audit-transaction-owner-design-20261104 実行Summary

- Task: control-audit-transaction-owner-design-20261104
- Worker: slot-1
- Attempt: b10b739b-6bf6-4962-af18-88c7aa2ae02c
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-04T12:56:36.189Z

## 実行結果

Cancel の Audit 失敗を、Error の identity を使わず rollback 後の retry 判断へ渡す設計を提案する。Transition と resume 自体には Audit append がない。共通 Append Port の全利用者と caller-owned cancel の外側の所有者を網羅的に追跡できていないため、全呼出元で現在の挙動を維持できることは未確定。

## 変更Path

- なし

## 検証

- 指定されたソース、テスト、Ticket、要件、引継ぎ Summary の読み取り: 実施。契約に従いテスト、実 DB、ネットワーク接続は実行していない。

## Findings

- 報告（未検証）: 観測: src/control-server/task-assignment/task-state-repository.ts:1608 の transition と同:1707 の resume は Audit append を呼ばない。resume は同:1561 で transitionInTransaction を呼ぶ。両者と cancel は通常、同:1586 の Serializable transaction runner を使い、それぞれ最大3回試行する。Audit 競合情報が関係する直接経路は cancel である。
- 報告（未検証）: 観測: cancel は src/control-server/task-assignment/cancel-state-machine.ts:1662 で状態・履歴等の書き込み後、同一 Transaction の最後に appendCancelAudit を呼ぶ。cancel-audit-boundary.ts:458 は共通 Append Port に委譲する。例外が transaction callback を抜ければ、所有者による rollback 後に task-state-repository.ts:1654 の retry 判定に到達する。Audit Store は lock、次 sequence 検索、create の失敗を安全な WRITE Error に変換し、P2034 または P2010/meta.code=40001 だけを WeakSet に記録する（src/control-server/persistence/audit-event-store.ts:129、:143、:203、:258、:315）。
- 報告（未検証）: 観測: 注入された transactionRunner も同じ3回のループに使われるが、型だけでは callback の例外時に rollback が完了することを保証できない。createTransactionBoundTaskStateRepository は実 Transaction を直接渡す runner を注入するため、内側の catch は rollback 境界ではない（task-state-repository.ts:1742）。caller-owned resume だけは claim-reservation 側の isTransactionConflict に一致する例外を即座に外へ投げる（同:1722）。この判定は Audit Store の WeakSet を認識しない。
- 報告（未検証）: 観測: 実際の waiting resume は claim-reservation-waiting-resume.ts:628 で transaction-bound repository を呼ぶ。その外側は同:791 で caller-owned の場合 SAVEPOINT に rollback して例外を再送出し、通常の client では Serializable Transaction を実行する。同:812 は外側の retry を所有し、caller-owned の競合はさらに外へ送る。これは Audit append の経路ではないため、今回の変更でこの既存判定を広げる根拠はない。
- 報告（未検証）: 提案: audit-event-contract.ts の共通 Append Port と Store の append に、成功 record または安全な失敗分類（write-conflict / write-failed 等）の判別共用体を導入する。audit-event-store.ts は各 DB 操作の直近で現行と同じ P2034・P2010/40001 を分類し、生の例外を保持・返却しない。入力検証、Project Scope、transaction capability、metadata の既存保護を維持する。Store の Error family、WeakSet、create catch の identity による再送出は除去し、例外が必要な失敗は固定文言の直接 new Error を使う。
- 報告（未検証）: 提案: cancel-audit-boundary.ts と cancel-state-machine.ts は append の失敗結果を transaction callback 内で上位へ伝える。task-state-repository.ts の所有 Transaction の各試行では、その結果を試行ごとのローカル変数に保持してから直接 new Error を投げ、callback を必ず失敗させる。runner が reject し rollback を完了した後に限り、保存した分類で retry する。成功結果を callback から返して後で失敗と扱うと、先行する Task・履歴の書き込みが commit されるため不可。DB 競合以外の失敗、3回上限、既存 Task State / Cancel State Machine の公開変換は維持する。試行変数は毎回初期化し、runner 自体の失敗と混同しない。
- 報告（未検証）: 未解決: 注入 runner に rollback 完了を要求する契約とその利用者の確認が必要。caller-owned cancel では内側が同じ Transaction を再実行しても rollback されないため、上記の所有 Transaction 用のローカル結果を外側の catch で使うことはできない。結果を実際の外側所有者まで型付きで伝え、その callback から直接 Error を投げ、rollback または適切な savepoint rollback の後にのみ retry 判断する必要がある。現行の caller-owned cancel の再試行挙動との互換性、および全外側所有者への接続は未確認であり、完成済みの全体設計とは扱えない。
- 報告（未検証）: 観測と影響: 共通 Port 以外にも InviteAuditAppendPort と ProviderPermissionAuditAppendPort がある（audit-event-contract.ts:320、:339）。Invite、認可、Artifact、Runner、Request、Finalizer など多数の呼出元が現在は throw による rollback を前提とする。結果型を無視すると失敗した Audit と業務更新が commit され得るため、全 call site で結果を検査し、所有 Transaction の callback から失敗を送出する移行が必要。Store のみの変更では完結しない。
- 報告（未検証）: 観測: cancel-terminal-transaction-effects.ts:223 と cancel-terminal-transaction-input.ts:91 は別の変換・競合判定を使い、Audit WeakSet を直接認識しない。implementation-done-fact-repository.ts:822 も Audit 例外を変換する。invite-lifecycle.ts:370、project-settings-update-repository.ts:356、request/reapproval-persistence.ts:205 等には汎用 code 判定があるため、生 DB Error を伝播させると retry や公開結果を変え得る。既存の非 retry を維持するには各所有者で安全な失敗へ変換する。
- 報告（未検証）: 観測: tests/load/database-fair-dispatch-cancel-diagnostics.ts:61 と対応テストは Store Error identity と code に依存する。identity 除去時には固定の安全な分類へ更新し、分類できない例外は OTHER とする。message、stack、DB 詳細は出力しない。tests/unit/audit-event-store.test.ts:216、:240 の identity 依存 assertions も結果型に合わせて更新する。
- 報告（未検証）: 信頼境界の未解決事項: audit-event-store.ts:129 は任意 object の code と meta.code を読み、claim-reservation-transaction-runtime.ts:43 は code、message、cause も再帰的に読む。競合文字列は発行元の証明ではない。既存挙動を維持する分類と、注入可能な Port や偽造可能な例外に対する信頼条件の確定は別問題であり、Prisma 由来と断定できない。例外を投げる getter も安全に扱う必要がある。
- 報告（未検証）: 根拠: 正式 Ticket implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-10-C0-audit-event-append-only-store.md は、狭い型付き Port、呼出元と同一 Transaction、Store が独立 Transaction を開始しないこと、Project Scope と秘密情報・Raw Payload の制約を要求する。requirements/07-conflict-and-gates.md:368 は Cancel の監査履歴を要求する。これらから共通の新たな retry 仕様は導けない。
- 報告（未検証）: 提案する最小 fake 回帰: Audit の lock・sequence・create それぞれで競合／非競合を注入し、安全な分類と詳細非露出を確認する。cancel の所有 Transaction では rollback 後の再試行成功、3回上限、非競合1回、Task・履歴・Audit の原子性を確認する。runner が callback を reject する順序、caller-owned 境界での失敗伝播と部分 commit 防止、既存 resume の外側競合伝播、偽造可能な値や getter、診断の非露出も確認する。
- 報告（未検証）: 必須の最終実 DB 確認: 専用 Test DB で外側 rollback と同一 Project の並行 sequence、DB が実際に発生させた serialization conflict、retry 成功時の単一 Audit、上限・非競合失敗時の Task・履歴・Audit 全 rollback を検証する。tests/integration/awop-09-10-audit-event-store.test.ts:202 と tests/integration/awop-07-11-c0-cancel-state-machine.test.ts:319 は既存の入口だが、後者の競合は Proxy 注入であり実 DB 発生の競合を証明しない。必須 Integration Test の skip は成功に数えない。

## Follow-up

- 共通・Invite・Provider Permission の全 Append Port 利用者について、失敗結果から実際の Transaction 所有者までの伝播、汎用 catcher、公開応答を確認する。
- caller-owned cancel の全利用者と注入 transactionRunner の rollback 契約を確認し、所有者ごとの型付き伝播と既存 retry 挙動を確定する。
- 実装後、指定された fake 回帰と専用 Test DB での必須検証を実施する。
