# test-audit-control-plane-batch-059 実行Summary

- Task: test-audit-control-plane-batch-059
- Worker: slot-3
- Attempt: 2fa7f537-5293-4d6c-a8cb-614eb252eb00
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T19:49:40.719Z

## 実行結果

静的調査。3ファイルに16個のtest宣言・通常登録16ケース、ループによる追加登録は0。主分類はA=6、B=0、C=0、D=7、E=0、F=0、U=3。audit-contextの7ケースは通常CI buildに含まれない一方、重要な保護を検出する可能性があり、実行状態とテスト価値は重複する。Aの一意性は限定的な代替調査に基づく暫定判断で、全テストとの完全な重複不存在は未証明。現HEADの完全なcommit IDと実際のCI実行結果は確認できず、全体をpartialとする。

## 変更Path

- なし

## 検証

- 静的読取のみ: CI workflow、package.json、tsconfig、compiled-test runner、対象16宣言、関連要件・関連integration test: テスト・コマンドは実行していない。CIへの登録状況と分類は静的推定。

## Findings

- 報告（未検証）: 実行経路: .github/workflows/ci.yml:33-39 → package.json:51-53,45 → scripts/quality/run-compiled-tests.ts:44-60,71-85,98-123。tsconfig.repository-remaining.json:76,96はqueryとcontractを明示し、database-gate-test-paths.ts:11-13,141-153の除外対象はintegrationのみ。成功した通常ビルド後の新鮮な出力ではこれら9ケースはCI実行対象。実際のCI成否・実行履歴は未確認。
- 報告（未検証）: audit-contextはtsconfig.repository-remaining.json、tsconfig.repository-maintenance.json、tsconfig.control-plane-tests.jsonのincludeに存在せず、テストファイルへのTypeScript内の参照も検索で見つからない。通常buildから生成されないため7ケースをDとする。以前のビルドの残留distがあればrunnerが拾う可能性はあり、実行不能の断定ではない。tsconfig.json:31-38はsrcのみ。
- 報告（未検証）: tests/unit/audit-context.test.ts:63 — D / an immutable event accepts the trusted project and safe scalar metadata: actor、発行済project、generation、digest、scalar metadata、日時を保持しpayloadがないことを検査。価値面では安全な監査情報の境界を保護する候補。
- 報告（未検証）: tests/unit/audit-context.test.ts:81 — D / Prisma bigint restore generations normalize to the shared Protocol generation: event・recordの3nをnumber 3へ変換し、eventで-1nとMAX_SAFE_INTEGER+1nを拒否。ループは1ケース内の2入力で追加登録なし。
- 報告（未検証）: tests/unit/audit-context.test.ts:111 — D / missing actor, project, generation, and time fields fail closed: eventのactorKind、actorId、projectContext、restoreGeneration、createdAtの5欠落とrecordのupdatedAt欠落についてエラーコード・フィールドを検査。入力ループは追加登録ではない。
- 報告（未検証）: tests/unit/audit-context.test.ts:139 — D / payload digest and safe metadata are optional and validated when present: 両方省略でundefined、tokenを含むactor IDを保持。名前と異なり不正値検証はこのケースでは実施しない。
- 報告（未検証）: tests/unit/audit-context.test.ts:155 — D / type mismatches and unissued project objects are rejected: actorKindの小文字、数値actorId、未発行project object、文字列generation、不正digest、文字列日時、NaN日時の7入力それぞれのエラーとフィールドを検査。追加登録なし。
- 報告（未検証）: tests/unit/audit-context.test.ts:178 — D / payload and raw log metadata never enter context: payloadキー、rawキー、ネストbodyの3入力をUNSAFE_CONTEXT_VALUEで拒否。追加登録なし。
- 報告（未検証）: tests/unit/audit-context.test.ts:195 — D / validation errors do not disclose untrusted names or values: 未知キーと値が返却エラーに含まれないことを検査。漏洩防止上の潜在的価値はCI未実行と別に評価すべき。
- 報告（未検証）: tests/unit/audit-event-contract.test.ts:66 — U / common append contract preserves Project Scope and the required audit fields: ID、scope、actor、subject、classification、digest、task/execution/operation、metadata、日時、freeze、payload不在を一括検査。重要な境界だが各アサーションの独自性・freezeの契約上の必要性を確認しきれない。
- 報告（未検証）: tests/unit/audit-event-contract.test.ts:91 — A / Project Scope is mandatory and a decoded project object is not accepted: 欠落scope、偽造project object、PROJECT subjectの別project IDを拒否。project間境界を直接検出する。代替の完全な一致は確認できていない。
- 報告（未検証）: tests/unit/audit-event-contract.test.ts:115 — A / the event boundary rejects raw payloads, nested metadata, and unknown fields: raw payload・nested metadataを拒否し、secret値をredact。キーrawPayload、rawLog、artifactBody、payloadDigest、body、bodyContent、body_stateの7反復とbodyState単独を検査。requirements/09-interface-and-artifacts.md:184-196,208のrawデータ境界に関連。反復は追加test登録ではない。
- 報告（未検証）: tests/unit/audit-event-contract.test.ts:169 — U / classification and required common fields are finite: 不明event、PENDING outcome、digest欠落、明示undefined auditEventIdを拒否し、auditEventIdが存在しないeventId aliasは受理する。alias互換性や全入力の代替検出の必要性は未確定。
- 報告（未検証）: tests/unit/audit-event-contract.test.ts:204 — A / Invite narrow append accepts exactly the six approved events: INVITE_ISSUED、INVITE_REISSUED、INVITE_ACCEPTED、INVITE_DECLINED、INVITE_REVOKED、INVITE_EXPIREDの各subject・kindを検査し、OTHERと余分なsubjectKindを拒否。定数はsrc/control-server/audit/audit-event-contract.ts:51-58、要件はrequirements/09-interface-and-artifacts.md:241。6反復は1ケース内であり定数自体が欠落した場合の独立した完全性検査ではない。
- 報告（未検証）: tests/unit/audit-event-contract.test.ts:241 — A / B-04 lifecycle classifications retain post-body-delete metadata: 削除後metadata保持、subject誤りとDELETEDでない成功metadataを拒否。ループの5種はARTIFACT_DELETION_PLANNED、CANCELED、SUCCEEDED、FAILED、RETRIED（各接頭辞ARTIFACT_DELETION_、src/control-server/audit/audit-event-contract.ts:62-69）。requirements/09-interface-and-artifacts.md:180-182,212-214,249に対応。ループは追加登録ではなく、定数自体の欠落はこのループだけでは検出しない。
- 報告（未検証）: tests/unit/audit-event-query.test.ts:41 — U / query parsing requires a ProjectContext and builds Project-first filters: project、種別、outcome、actor、subject、日時範囲、limitを検査し、projectIdのみの入力を拒否。Project scopeは重要だが各フィルタの同一障害を検出する安定した代替の有無は未確定。
- 報告（未検証）: tests/unit/audit-event-query.test.ts:76 — A / Request and Contract audit visibility use the viewer resolver while ordinary audit bypasses it: 両private subjectについてviewer許可・拒否とresolver未指定時fail-closed、通常eventの可視性、unknown subject拒否を検査。呼出数・引数検査も含む。tests/integration/awop-09-10-audit-ingress-search.test.ts:399,720には関連flowがあるが、本ケース全体の入力と障害が一致することを確認できない。
- 報告（未検証）: tests/unit/audit-event-query.test.ts:213 — A / selected persisted fields are revalidated and raw adapter fields are ignored: DB風入力のbigint sequence保持、token redaction、rawPayload除外を直接検査。tests/integration/awop-09-10-audit-ingress-search.test.ts:290,346はrawPayload不在を確認するがtoken redactionなど全範囲一致は未確認。
- 報告（未検証）: 生成ケースについて: 16宣言すべてトップレベルの単一test呼出。列挙ループはtest callback内の複数入力なので、ランタイム登録ケース数は16であり、列挙回数を足さない。上記CIでは通常9ケースが対象、残る7ケースがD。いずれも静的推定でテスト実行なし。
- 報告（未検証）: B/E/Fは特定の同一境界・観測結果・障害を持つ代替や、動的参照と互換性を含む到達不能性を確認できず、安易に分類していない。指定baseline 926772ffe2e8b13644de942190671860012db6c7に対し、提示の開始時git snapshotは短縮926772fと一致するが、現HEADを独立確認できていない。

## Follow-up

- 全テストとの代替・一意性を厳密に確定するには、関連テストの入力・期待結果・故障モードをさらに突き合わせる。
- 現HEADの完全なcommit IDと、残留distのないCI実行結果を別途確認する。
