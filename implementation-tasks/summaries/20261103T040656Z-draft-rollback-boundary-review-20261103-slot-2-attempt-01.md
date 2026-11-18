# draft-rollback-boundary-review-20261103 実行Summary

- Task: draft-rollback-boundary-review-20261103
- Worker: slot-2
- Attempt: f219bb9b-f775-45cd-9b4a-e9b40601dbe1
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-03T04:06:56.486Z

## 実行結果

最小の安全策は、既存のClarifying判定を維持しつつ、Draft作成より先にRequest遷移を実行し、その判定箇所で更新前の明示的な拒否結果を返すことです。Transaction全体が正常終了した場合だけ再試行可能な拒否として公開し、例外やcommit結果が不明な場合は従来どおり同一Operationを封鎖します。これは実際のrollbackを推測する方法ではなく、OPEN Clarifying拒否時に書込みを発生させない方法です。

## 変更Path

- なし

## 検証

- 指定read scope内のソース、unit test、Prisma schema、要件およびTicketの静的確認: 実施。契約に従い、テスト、DB、外部接続は実行していません。

## Findings

- 報告（未検証）: 観察: requirements/03-request-contract.md:74 と :92、および implementation-tasks/03-request-contract/tickets/AWOP-03-03-R3-pr7-draft-ingress-fail-closed.md は、未解決Clarifyingがある間のDraft保存拒否と、拒否後の同一Operation再送を要求しています。
- 報告（未検証）: 観察: src/control-server/persistence/contract-draft/contract-draft-repository.ts:1002-1069 では、Requestと既存Draftを読み、状態・versionを検査した後、Draft行をcreateしてからRequest遷移を呼びます。src/control-server/persistence/request-repository.ts:386-409 のOPEN件数判定はRequest更新より前ですが、DraftのINSERTより後です。OPEN拒否までにDraft INSERTは発行され得ますが、Requestのstatus/version更新は発行されません。
- 報告（未検証）: 観察: Request repositoryは src/control-server/persistence/request-repository.ts:592-598 で呼出元のtransactionに束縛され、独立したnested transactionを開始しません。通常のDraft repositoryは同 contract-draft-repository.ts:1123-1125 でPrismaのinteractive $transactionを使います。unit testのmemory transactionは tests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts:258-271 でcallback例外時にDraftとRequestのsnapshotを復元し、:689-713 はOPEN拒否後にDraftなし、元のRequest状態・versionを確認しています。これはfakeのrollbackを示しますが、任意の注入transaction runner、rollback失敗、commit応答喪失を証明しません。transaction-bound Draft repository (:1296-1306) は外側のtransactionの完了を自身では確認できません。
- 報告（未検証）: 観察: prisma/models/request-contract.prisma:69-70 はprojectIdとoperationIdの複合uniqueを定義します。contract-draft-repository.ts:975-1022 の既存候補照合はproject、request、operation、元のrequestVersion、正規化proposalのdigest、指定時のDraft IDを比較し、現在のrequester、DraftのDRAFT状態、およびRequestのCONTRACT_DRAFTまたはAWAITING_REQUESTER_APPROVAL状態も検査します。既存候補経路は現在Request versionの一致を検査せず、結果全体や任意portの他の副作用を照合しません。
- 報告（未検証）: 判断: DBのuniqueと候補照合は、実装済みrepository内の同一候補の重複Draftを抑制し、変更されたproposal等を拒否する根拠です。ただし、任意の注入portの冪等性やDraft以外の副作用、結果全体の同一性を保証しないため、不明なcommit後にSupervisorが同一Operationを自動再実行・reconcileしてよい根拠にはなりません。現行の requester-runner-supervisor-result-ingress.ts:269-288, :378-380 は例外後の再呼出しを封鎖し、unit test :660-686 も保存後にthrowするportで呼出しが1回に留まることを確認します。
- 報告（未検証）: 提案: Request遷移の既存の単一判定を、更新前に明示的なdomain rejectionを返せる内部APIとして公開し、既存の通常transition APIは必要に応じてその結果を従来のエラーに変換します。Draft transactionでは既存候補・requester・state/version検査後にその遷移を先に呼び、OPEN拒否ならcallbackから拒否値を返してDraft INSERTに進まず、遷移成功なら同じtransactionでDraftをINSERTします。INSERT後の失敗はRequest更新とともにtransaction失敗に任せます。判定を複製せず、例外のcodeや任意propertyを再試行可能性の根拠にしません。
- 報告（未検証）: 提案: transaction所有者が正常終了した後に限り、OPEN拒否を既存のPRE_WRITE_REJECTED相当の値としてSupervisorへ返し、persistenceFailuresを登録しません。transactionまたはcommitの例外、更新後の例外、任意portのthrowはすべて結果不明として封鎖します。callback内部でINSERT後の例外を捕捉して正常値を返す設計は部分commitを許すため不可です。transaction-bound APIは外側のcommit前に確定結果を公開せず、既存のthrow契約を維持するか、外側のtransaction所有者が結果を確定する必要があります。任意portが明示的拒否を返す場合は、そのport契約が副作用なしを保証する前提であり、悪意ある・契約違反のportまで型だけで検証できません。
- 報告（未検証）: 検証提案: OPEN拒否でDraft INSERTとRequest更新が発生せず、質問解決後に同一Operationの修正Resultが受理され一度だけ保存されること。正常時、遷移後のDraft INSERT失敗、CAS競合、同一Operation並行到着、commit前後の例外、保存後throwする任意port、変更payload、requester不一致、RETURNED Draft、stale Requestを確認すること。明示的拒否を受けた後と結果不明後の再試行挙動を分けて検証します。
- 報告（未検証）: 検証提案: 専用PostgreSQLでOPEN拒否と同一Operation再送、Request更新後のINSERT失敗時のatomic rollback、Clarifying作成との競合、project+operation uniqueを検証する必要があります。commit応答喪失やrollback失敗は制御可能なtransaction境界のfault injectionでも確認し、単なる例外をrollback確定と扱わないことを確認します。

## Follow-up

- 提案にはRequest repositoryとDraft repositoryの変更が必要です。参照Ticket R3の記載write scopeを超えるため、そのTicketの制約下で実装する場合は適切なscope変更または別の正式作業が必要です。
