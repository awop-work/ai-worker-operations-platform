# changeset-outcomes-design-review-20261106 実行Summary

- Task: changeset-outcomes-design-review-20261106
- Worker: slot-2
- Attempt: 4c81db7f-48dd-4b01-a518-f2642e161ad3
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-05T17:35:06.313Z

## 実行結果

読み取り範囲内のDraftパーサー呼び出しと、Workflow内の書き込み後のrollback条件を確認した。指定範囲外の呼び出し元とトランザクション開始箇所は確認できないため、全直接呼び出し元とトランザクション境界の網羅性は未確認。

## 変更Path

- なし

## 検証

- 指定されたソース、要件、Ticket、テストの読み取り: 実施。テスト、アプリケーション、DB、ネットワークは実行・使用していない。

## Findings

- 報告（未検証）: 確認事実: requirements/08-maps.md §13.2、§13.3、§13.12とAWOP-08-03-C1は、Server側の形式・権限・参照先・Map Version検証、cross-project／cross-repository／stale Draftの拒否、送信allowlistを要求する。
- 報告（未検証）: 確認事実: src/control-server/analysis/change-set-draft-ingress-input.ts:83,120では、messageの直接呼び出し元はparseIngressInput、payloadの直接呼び出し元はnormalizeChangeSetDraftIngressInput。message成功値はParsedDraftMessage、payload成功値は凍結されたMapChangeSetDraft。message自身の不正はMESSAGE_INVALID/messageまたはscopeだが、共通フィールド検査はMESSAGE_INVALIDでfieldなし、IDヘルパーはINPUT_INVALID/projectContext、draftまたはfieldなしを返す。payloadはINPUT_INVALID/draft、projectContextまたはfieldなし、allowlist違反はALLOWLIST_VIOLATION/draftまたはfieldなしとなる。これらの差を均一化してはならない。外部protocolのinitialImpactProposal／codeGraphパーサーからの予期しない例外は現状そのまま伝播する（change-set-draft-payload-input.ts:98-159,555-689）。
- 報告（未検証）: 確認事実: ingress正規化の直接呼び出し元はchange-set-draft-ingress.ts:290-308のingestとingestSupervisorImpact。成功値はNormalizedChangeSetDraftIngressInput。構造検査、ProjectContext、principal、draft／payload／messageの排他性、message解析、ID生成・解析、payload解析、Project一致、messageとのscope／task／version一致の順。ProjectContext取得の例外はPROJECT_SCOPE_DENIED/projectContext、UUID生成失敗はINPUT_INVALID/mapChangeSetIdに分類され、それ以外の予期しない例外は現状伝播する。Supervisor経路は先に専用入力を検査し、正規化後にtaskとbase versionの存在をSUPERVISOR_IMPACT_INVALID/supervisorImpactとして検査する。
- 報告（未検証）: 確認事実: src/control-server/runner/initial-analysis-runner-draft-ingress.ts:187-207はpayloadの直接呼び出し元。成功値はMapChangeSetDraftで、先行するID等の解析後にpayloadを解析する。期待される失敗も予期しない例外も同じcatchでstatus INPUT_INVALID、fieldなしとなる。その後に正規化値の一致、Draft scope、Binding、重複判定、保存の順で処理する。
- 報告（未検証）: 確認事実: src/control-server/persistence/map-change-set-impact-scope.ts:71-80はpayloadの直接呼び出し元。保存済みproposalから指定フィールドを投影してMapChangeSetDraftを返し、不正レコード・欠落には組み込みErrorを投げる。投影後のpayloadの期待失敗は既存のingress Errorのcode／field、予期しない例外は伝播する。この関数の範囲外の呼び出し元と、その外側のエラー分類は未確認。
- 報告（未検証）: 確認事実: change-set-draft-ingress.ts:173-287では、正規化後にmessage digest、task／base version、認可、current Map Version、Supervisor検証、Map Change Set構築、repository.createの順。認可例外はAUTHORIZATION_DENIED/authorization、version読取例外はMAP_VERSION_INVALID/mapVersion、保存例外は既知のTask／Repository競合やMap Version競合に変換し、発行済みingress Errorは再送出、それ以外はSTORE_UNAVAILABLE/fieldなしとなる（change-set-draft-ingress-policy.ts:226-243）。
- 報告（未検証）: 確認事実: change-set-draft-ingress.ts:47-75のsaveWorkflowImpactDraftInTransactionは、検証失敗時にINVALIDを返し、その関数内ではcreate前なので自身の書き込みはない。ただし外側のトランザクションに既存の書き込みがない保証はこの範囲から得られない。task-impact-workflow-prisma.ts:529-571ではINVALIDを組み込みErrorに変換し、create後の対象Node不足、receipt不足、Node不一致をthrowする。さらにEvidence作成後のbind失敗や、複数Impactの途中失敗も例外で中断する。これらを通常の失敗値としてトランザクション境界まで返すと、作成済みDraft、Evidence、先行Impact更新がcommitされ得る。
- 報告（未検証）: 提案: payload・message・ingress正規化を一組の明示的outcomeへ移行し、codeと任意fieldを各検査箇所そのまま保持する。既存公開境界では必要なエラー分類を一度だけ復元し、Runnerでは期待失敗と従来catchされていた予期しない例外をともにINPUT_INVALIDへ変換する。保存済みDraftの境界は失敗を例外へ戻し、既存外側の分類が確認できるまではその振る舞いを変更しない。共通ヘルパーの不要な例外転送は除去できるが、protocolパーサー由来の例外や既存catchの分類は保持する。
- 報告（未検証）: 提案: WorkflowのINVALIDはacceptWorkflowImpactInTransactionで組み込みErrorに変換し続ける。特にDraft保存後のNode網羅性・receipt・Node一致、Evidence保存後のbind／状態競合・後続Impact失敗は、トランザクション境界から失敗を返す前にthrowしてrollbackさせる。書き込み前であっても外側に先行書き込みがあり得るため、境界を確認するまでは早期失敗のthrowも維持する。
- 報告（未検証）: 確認事実: 既存の関連テストはtests/unit/awop-08-03-analyzer-server-validation.test.ts:19,93-147のError転送、allowlist、絶対Path、Map Version、tests/unit/awop-08-03-change-set-draft.test.ts:184,224の不正入力とError family、tests/integration/awop-08-05-supervisor-impact-draft.test.ts:115-304の保存、stale version、scope、参照先拒否。これらは未実行であり、指定範囲内では書き込み後rollbackを実DBで検証するテストの存在を確認できていない。

## Follow-up

- 全直接呼び出し元と実際のトランザクション開始・catch位置を確定するには、parsePersistedMapChangeSetDraftとacceptWorkflowImpactInTransactionの呼び出し元を含むControl Plane内の関連ファイルの読み取り範囲を指定してください。書き込み後のrollbackを検証する既存の専用DBテストも同範囲で確認する必要があります。
