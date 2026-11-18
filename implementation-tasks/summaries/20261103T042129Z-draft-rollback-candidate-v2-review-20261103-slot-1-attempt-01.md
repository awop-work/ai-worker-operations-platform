# draft-rollback-candidate-v2-review-20261103 実行Summary

- Task: draft-rollback-candidate-v2-review-20261103
- Worker: slot-1
- Attempt: 27f05bc9-091c-44fe-8165-229c4b7a4fee
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-03T04:21:29.833Z

## 実行結果

指定されたv2パッチのSHA-256は一致した。直接のtransaction-bound repository呼び出しでは、従来のinvalid proposalとOPEN rejectionの両方が例外を伝播する。一方、Supervisor経由で同じrepositoryを使用すると例外が捕捉されるため、外側のtransactionをロールバックできない経路が残る。

## 変更Path

- なし

## 検証

- shasum -a 256 [local path omitted] 指定値31908508d867bd67d08aba18b12768caa435fa1348a1e57bc13c28ccad7db06eと一致。パッチと指定snapshotのソースを読み取り専用で照合した。
- テスト・DB検証: 契約に従い未実行。提供されたテストとfake transactionの実装を静的に確認した。

## Findings

- 報告（未検証）: [要修正] transaction-bound Draft repositoryをSupervisorのdraftRepositoryとして使い、外側のtransaction内でacceptResultを呼ぶ場合、invalid proposal、OPEN rejection、Draft挿入失敗などの例外は、src/control-server/request/supervisor/requester-runner-supervisor-result-ingress.ts:363-381で捕捉されREJECTEDに変換される。呼び出し側がこの戻り値をそのまま返すとtransaction callbackは正常終了し、先行する外側の書き込みがcommitされ得る。v2のtests/unit/awop-03-03-D1-contract-draft-lifecycle.test.ts:759-793はrepositoryを直接呼ぶため、この経路を検証しない。transaction境界でREJECTEDを必ずthrowへ変換する契約と呼び出し側を明示するか、bound構成で失敗をtransaction外まで伝播させ、Supervisor経由の先行書き込みrollbackテストを追加する必要がある。
- 報告（未検証）: [確認済み] src/control-server/persistence/request-repository.ts:394-415のOPEN rejectionはRequest更新前に返り、contract-draft-repository.ts:1039-1051ではDraft挿入前に判定される。通常repositoryでは明示的なPRE_WRITE_REJECTEDとなり、Supervisorは受理indexに登録せず再送を許す。bound repositoryでは同ファイル:1141-1155がinvalidとOPENの双方をthrowへ変換する。これは呼び出し側が例外を外側のtransaction callbackから伝播させる場合に先行書き込みをロールバックする。
- 報告（未検証）: [確認済み] Request更新後のDraft挿入例外はtransaction callbackから伝播し、withStoreはtransaction終了後にエラーへ変換する。実際のtransactionまたはcommit例外をPRE_WRITE_REJECTEDとして扱わず、Supervisorは曖昧な永続化失敗を記録して再試行を抑止する。fake transactionは例外時にRequestとDraftのsnapshotを復元するが、実DBの証拠ではない。
- 報告（未検証）: [確認済み] 既存operationのcandidate照合、duplicate、stale判定はtransitionより前に維持されている。Supervisorは認可・restore generationを再確認後にreplay indexを参照し、保存成功後にのみ受理を記録する。提供されたambiguous failureのfake portは保存後に意図的にthrowし、再試行抑止を検証する。新しいoutcomeと既存のthrowing transition互換経路にcustom classは追加されていない。

## Follow-up

- Supervisor経由のtransaction-bound失敗時に、先行する外側の書き込みがロールバックされることを実装とテストで確認する。
- 専用PostgreSQLでOPEN rejection、Draft挿入失敗、commit失敗時の挙動を検証する。並行するDraft保存、同一operationの競合、Clarifying追加とDraft遷移の競合も検証し、fake transactionの結果を実DBやraceの成功とみなさない。
