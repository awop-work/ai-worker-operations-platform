# control-audit-error-boundary-inventory-20261104 実行Summary

- Task: control-audit-error-boundary-inventory-20261104
- Worker: slot-2
- Attempt: 8b0103e3-46c4-4626-ad7e-e16c41789e6d
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-04T11:57:56.925Z

## 実行結果

Audit固有の再試行シグナルと主要なTransaction境界を確認した。すべてのAudit append呼出元の出力と、関連する正式要件の網羅的な照合は未完了のため、移行案は暫定とする。ファイル変更、テスト、DB接続は行っていない。

## 変更Path

- なし

## 検証

- rg、sed、git diff HEAD、git show HEADによる指定範囲の読み取り: 実施。テストとDB検証は契約に従い未実施。

## Findings

- 報告（未検証）: 観測: src/shared/error-family.tsはError発行元ごとのWeakSetで同一オブジェクトを識別する。src/control-server/persistence/audit-event-store.ts:127のretryableAuditWriteErrorsは別のWeakSetで、発行済みAudit書込Errorのうち再試行可能なものだけを識別する。両者は異なる意味を持つため、一方を他方へ統合すると情報が失われる。
- 報告（未検証）: 観測: audit-event-store.ts:129のisSerializationConflictは、Audit固有のWeakSetに加え、raw objectのcode=P2034またはcode=P2010かつmeta.code=40001を認識する。failWriteはProject行ロック、Project検索、次sequence検索、Audit createの失敗を詳細を含まないAUDIT_EVENT_STORE_WRITE Errorへ変換し、元のエラーが競合と判定された場合だけ同一Errorに内部シグナルを付ける。createから発行済みAudit Errorが返された場合はそのまま再送出する。
- 報告（未検証）: 観測: この関数の直接のproduction利用元はsrc/control-server/task-assignment/task-state-repository.tsのtransition、cancel、resumeの3ループで、各最大3回。通常の非競合または上限到達時は既知のTaskStateRepositoryErrorを保持し、それ以外をTASK_STATE_REPOSITORY_PERSISTENCEへ変換する。cancelは既知のCancelStateMachineErrorも専用変換する。resumeのcaller-owned Transactionでは別のisTransactionConflict判定に該当するエラーを外側へ渡す。
- 報告（未検証）: HEAD比較: HEADのtask-state-repository.tsはraw P2034だけを競合とし、Audit側はDB失敗をWRITE Errorへ包んで競合情報を破棄していた。現在はraw P2010/40001と内部Auditシグナルもtask-stateループの再試行対象であり、挙動はHEADと同一ではない。上限3回、非競合の安全な永続化エラーへの変換、およびTransaction失敗時のrollbackを維持する必要がある。
- 報告（未検証）: 観測: Cancel終端処理には別系統がある。src/control-server/task-assignment/cancel-terminal-transaction-effects.ts:223はAudit失敗をtransactionErrorへ渡し、cancel-terminal-transaction-input.ts:91の別のisSerializationConflictはP2034、P2002、23505、任意objectのretryable=trueなどを認識する。Audit専用WeakSetもP2010/40001も直接認識しない。cancel-terminal-transaction-evidence.ts:52のループは最大3回で、上限後は終端Transactionの永続化Errorを返す。HEADでもこの別判定の基本条件は同じである。
- 報告（未検証）: 高リスク: Audit判定もCancel終端側の判定も外部由来の任意objectのcode等を読み取る。コード文字列だけを信頼されたAuditシグナルとして扱わないこと。特に終端側のretryable=trueは発行元を問わず受理されるため、既存互換と信頼境界を確認してから変更する必要がある。
- 報告（未検証）: 要件の確認済み範囲: requirements/07-conflict-and-gates.md:368はCancel操作者・日時・理由の監査履歴保存を求める。requirements/06-task-assignment.md:37は担当変更時のTransaction、再確認、Audit記録を求める。requirements/08-maps.md:146は途中失敗・競合で後続操作を進めず各操作の監査記録を保持することを求める。これらだけでは全append呼出元の正確な失敗応答や再試行仕様を確定できない。
- 報告（未検証）: 提案: 最小の移行単位は、まずsrc/control-server/persistence/audit-event-store.ts、src/shared/error-family.tsの既存識別契約、task-state-repository.tsの3ループ、tests/unit/audit-event-store.test.ts、tests/integration/awop-07-11-c0-cancel-state-machine.test.tsを一緒に扱うこと。Audit専用WeakSetは発行・判定を同一モジュールに残し、raw DB競合の判定と発行済みAuditシグナルを意味上分離する。Cancel終端系はその別のError変換と再試行規則を確認したうえで別途扱う。
- 報告（未検証）: テスト上の不足: tests/unit/audit-event-store.test.ts:240はロック失敗のP2034、P2010/40001、非競合および偽のAudit書込Errorを確認するが、次sequence検索とcreate、既知Error再送出、例外を投げるgetter、ループ上限とcaller-owned境界を網羅しない。fake Transactionでは各失敗位置、競合・非競合、identity偽装、詳細非露出、試行回数、上限時の出力を検証する必要がある。
- 報告（未検証）: 実DB検証: tests/integration/awop-09-10-audit-event-store.test.ts:202は外側rollbackと同一Projectの並行sequenceを対象とする。tests/integration/awop-07-11-c0-cancel-state-machine.test.ts:319は実DB上でロック失敗をProxyから注入し、成功・上限・非競合時のTask、履歴、Auditを確認するが、DBが実際に発生させたserialization conflictの検証ではない。最終検証では専用Test DBで実競合、rollback、再試行成功時の単一Audit、上限時の永続化なしを確認し、skipを成功と扱わない。

## Follow-up

- 未確認の各Audit append production呼出元について、Transaction所有者、失敗時の公開出力、rollbackと再試行の有無を個別に追跡する。
- 正式Ticket・ADRは今回のread_scopeに含まれていないため、正確な受入条件と変更可能な再試行挙動を確定するには、対象文書の指定と読み取り範囲が必要。
