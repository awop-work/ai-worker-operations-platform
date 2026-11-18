# control-audit-retry-error-design-20261104 実行Summary

- Task: control-audit-retry-error-design-20261104
- Worker: slot-2
- Attempt: 3b9fdd64-2112-4236-b044-8e4c29a4d4bb
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-04T12:51:35.709Z

## 実行結果

Audit Storeの例外発行、主要な再試行境界、診断と既存テストを確認した。現在の再試行と外側Transactionへの伝播を維持しつつ、Error識別を除去する接続済みの最小設計は、全呼出元のTransaction境界とDBエラーの信頼可能な発生元を確認できていないため確定できない。

## 変更Path

- なし

## 検証

- 指定範囲のソース、テスト、要件、Ticket、前回Summaryを読み取り: 実施。テスト、DB、ネットワークへの接続は契約に従い実施していない。

## Findings

- 報告（未検証）: 観測: src/control-server/persistence/audit-event-store.ts:47 は発行元別Error familyを使い、同:127 は再試行可能な書込失敗を別のWeakSetで保持する。Project行ロック、Project検索、次sequence検索、createのDB例外は詳細を含まない書込Errorに変換され、P2034またはP2010/meta.code=40001と判定された場合だけ再試行情報が保持される。createは発行済みStore Errorを再送出する。読み取り失敗も固定メッセージに変換される。
- 報告（未検証）: 観測: src/control-server/task-assignment/task-state-repository.ts:1610 のtransition、cancel、resumeは最大3回Transactionを試行し、非競合または上限では既知のTask State Errorを保持し、その他を安全なpersistence Errorに変換する。cancelはCancel State Machine Errorも変換する。resumeのcaller-owned Transactionは同:1722で別のisTransactionConflictに該当する例外を外側に送る。Audit書込ErrorのWeakSetだけで示された競合はこの別判定に認識されない点に注意が必要。
- 報告（未検証）: 観測: src/control-server/task-assignment/cancel-terminal-transaction-effects.ts:223 はAudit例外をtransactionErrorへ渡す。同evidence.ts:40とinput.ts:91は別の競合判定と最大3回の再試行を持つが、Audit固有WeakSetやP2010/40001を直接認識しない。input.tsの汎用判定は任意objectのcodeやretryableも読む。src/control-server/task-assignment/implementation-done-fact-repository.ts:822ではAudit例外をpersistence Errorへ変換し、外側のP2034判定まで元の競合を渡していない。これらは現在の挙動であり、Audit Storeの変更だけで再試行対象を拡張すべきではない。
- 報告（未検証）: 観測: tests/load/database-fair-dispatch-cancel-diagnostics.ts:61 はStore Errorの発行元を認識して固定分類とcodeを出力し、同:80以降は任意objectのPrisma形式codeをDATABASEとして分類する。Store識別削除時はこの分岐と対応テストを同時に更新し、分類不能ならOTHERに落とす。例外message、stack、DB詳細を診断へ出してはならない。
- 報告（未検証）: 観測: 直接のStore Error判定はStore内部とload診断・テストにある。一方、src/control-server/invite/invite-lifecycle.ts:370、src/control-server/persistence/project-settings-update-repository.ts:356、src/control-server/request/reapproval-persistence.ts:205などには汎用code判定がある。Audit appendはこれらを含む多数のDomainから呼ばれるため、生DB例外をそのまま流す変更は競合・重複分類や公開応答を変え得る。全呼出元の処理を入口から外側Transactionまで個別に追跡する作業は未完了。
- 報告（未検証）: 要件との照合: implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-10-C0-audit-event-append-only-store.md は狭いAppend Port、呼出元と同一Transactionでの合成、Storeによる暗黙の独立Transaction禁止、Project Scope、秘密値・Raw Payloadの非記録を要求する。requirements/06-task-assignment.md:37は担当変更の再確認とAudit記録、requirements/07-conflict-and-gates.md:368はCancelの監査履歴を要求する。これらを根拠に新たな汎用再試行仕様は追加できない。
- 報告（未検証）: 提案: Storeの固定メッセージを直接new Errorで発行し、Error family、Store固有WeakSet、create時の識別による再送出を除く。再試行区別が必要な経路では、DB操作の直近で分類した明示的結果をTransaction所有者まで型付き制御フローで伝え、失敗時にはTransaction callbackから例外を投げて必ずrollbackし、所有者がrollback後にのみ再試行を判断する。診断は安全な固定分類に縮退させる。認可・Project Scope・capabilityの既存検証は別途保持する。
- 報告（未検証）: 未解決: 現行Append PortはPromise<AuditEventRecord>を返し、多数のcaller-owned Transactionと途中のcatchを通る。Errorのcode、message、cause、retryableなどの偽造可能なフィールドに頼らず、既存の再試行可能性をこれら全境界に伝えるには、明示結果をどの呼出元まで伝播し、どこでrollback用のbuilt-in Errorを投げるかの個別設計が必要。加えて現行のDB競合判定自体は任意objectのcodeを受け入れるため、実Prismaエラーを信頼可能に分類できる条件を確認する必要がある。これが未確認のままStoreだけを変更する安全な案は示せない。代替は、関連するTransaction所有者とAppend Port呼出元を一括で明示結果へ移行するか、現状を維持して調査を続けることである。
- 報告（未検証）: テスト: tests/unit/audit-event-store.test.ts:216、:240は偽Transactionによるcreate失敗の非開示、ロック時のP2034・P2010/40001・非競合・偽Store Errorを確認する。意味のある追加対象はロック・sequence検索・createの各失敗位置、偽造codeや例外を投げるgetter、競合と非競合、外側Transactionでのrollback、3回上限と再試行成功、caller-owned境界、診断の非開示である。
- 報告（未検証）: 実DB: tests/integration/awop-09-10-audit-event-store.test.ts:202は外側rollback、:225は同一Projectの並行sequenceを検証する。tests/integration/awop-07-11-c0-cancel-state-machine.test.ts:319は実DB上でProxy注入したロック失敗について成功・上限・非競合とTask／履歴／Auditを確認するが、DBが実際に生成したserialization conflictではない。最終 grouped stageでは専用Test DBで実競合とrollback、再試行成功時の単一Audit、上限時の永続化なしを検証し、skipを成功と扱わない。
- 報告（未検証）: 履歴について: 前回SummaryはHEADではAudit書込時の競合情報が破棄され、現在は保持されると報告している。今回HEADを独立に比較していないため、これは履歴の確定事実ではなく引継ぎ情報として扱った。

## Follow-up

- 許可済みread scope内で全Audit append呼出元のcatch、Transaction所有者、汎用code判定と公開応答を追跡し、明示結果の伝播範囲を確定する。
- 実Prismaエラーの発生元を偽造可能なフィールドだけに依存せず判定できるか、およびcaller-owned Transactionの再試行契約を確認する。
