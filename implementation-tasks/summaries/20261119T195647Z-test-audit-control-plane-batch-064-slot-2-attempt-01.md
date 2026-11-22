# test-audit-control-plane-batch-064 実行Summary

- Task: test-audit-control-plane-batch-064
- Worker: slot-2
- Attempt: 37cbeb9d-57a5-4e62-b926-e8f73b0faab3
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T19:56:47.423Z

## 実行結果

静的監査の結果、テスト宣言14件・登録ケース14件を分類した。主分類はA 13件、U 1件、B–F各0件。実行状態とテストの価値は別の軸であり、CI上の実行対象であっても検出力が低い、または不明なケースはあり得る。テスト実行やファイル変更はしていない。

## 変更Path

- なし

## 検証

- 静的読取のみ: 対象2ファイル、package.json、CI workflow、test compiler設定、compiled test runner、関連実装・要件・関連integration testを確認。依頼に従いテストやコマンド実行はしていない。

## Findings

- 報告（未検証）: 実行入口: .github/workflows/ci.yml:33-39 のPR／手動実行のcheckは npm run check を呼ぶ。package.json:45,51-53、tsconfig.control-plane-tests.json:69、scripts/quality/run-compiled-tests.ts:44-60,81-85,98-125 により、両ファイルはコンパイル後に通常テストとして発見される設計。対象名は .github のDB gate指定に見当たらず、対象宣言にskip条件はない。これは静的な到達可能性であり、実際のCI完走・成功の証拠ではない。
- 報告（未検証）: 要件根拠: specの requirements/02-project-access.md:77,119,133 は作成者Admin、参加者除外時のBrowser／Runner権限失効とTask安全停止、最後のAdmin保護を定める。対象のmockテスト単独で永続化や実Transactionのatomicityを証明するわけではない。
- 報告（未検証）: tests/unit/awop-02-08-project-access-handoff.test.ts:35 — A: invalid access inputs are rejected before reading tasks or producing side effects。空actorIdをmembership leave、role change、permission changeの3呼出しに与え、全件拒否とtask読取ゼロを検査。副作用全種類を直接監視しているわけではない。
- 報告（未検証）: tests/unit/awop-02-08-project-access-handoff.test.ts:50 — A: project exit revokes only the target project and emits one WAITING event。対象project／assigneeをreaderで確認し、STOP_WAITINGと理由、対象Runner失効、WAITINGの件数・taskId、audit件数を検査。別projectの実DB状態は検査しない。
- 報告（未検証）: tests/unit/awop-02-08-project-access-handoff.test.ts:111 — A: last Project Admin self-exit is rejected before revocation。最後のAdmin本人の退出でADMIN_SELF_EXIT、拒否、Runner失効なしを検査。
- 報告（未検証）: tests/unit/awop-02-08-project-access-handoff.test.ts:141 — A: production access requires its ports in order and uses database-backed readers when supplied。6種類の必須port欠落に対するfail-closedと完全構成の受理を検査。Proxyによる読み順のassertionと明示reader getter非参照は実装詳細寄りで、主分類Aに混在するC相当部分。clientは空objectのmockであり、実DB読取は証明しない。
- 報告（未検証）: tests/unit/awop-02-08-project-access-handoff.test.ts:176 — A: the production waiting adapter fails closed without reading or updating a Task。待機adapterの拒否とTask persistence非アクセスを検査。src/control-server/project-access/project-access-mutation-adapters.ts:369-378 にある未提供Controller境界のfail-closedを直接守る。
- 報告（未検証）: tests/unit/awop-02-08-project-access-handoff.test.ts:206 — A: an unavailable waiting port rolls back the access callback before revocation or audit。待機port不在でPromiseがrejectし、Runner失効とauditの呼出しがないことを検査。空のtransaction mockのため、タイトルと異なり実DB rollbackは検証していない。
- 報告（未検証）: tests/unit/awop-02-08-project-access-handoff.test.ts:251 — A: a future Controller conflict is fail-closed without access side effects。publishがCONFLICTを返すとrejectし、Runner失効・auditが行われない。将来の実Controllerとの統合は未検証だが、現行portへの入力として検査可能。
- 報告（未検証）: tests/unit/awop-02-08-project-access-handoff.test.ts:299 — A: an unknown Task state fails closed before any access side effect。未知displayStateでrejectしRunner失効・auditなしを検査。
- 報告（未検証）: tests/unit/awop-02-08-project-access-handoff.test.ts:342 — A: no active Task keeps the existing CONTINUE contract。active TaskなしのCONTINUE／NO_ACTIVE_TASKとRunner失効1回、audit1回を検査。
- 報告（未検証）: tests/unit/awop-02-08-project-access-handoff.test.ts:380 — U: the Browser revocation port requires the Membership row to be exited。LEFT・leftAtありの正常入力で例外なく完了することだけを検査し、ACTIVE行等の拒否は試さない。常に成功する実装でも通るためタイトルのrequirementは証明できず、正常系互換の独自価値も確定できない。
- 報告（未検証）: tests/unit/awop-02-08-project-access-handoff.test.ts:404 — A: production Project Access audit adapts to the common append store。appendが1回呼ばれ、subjectKind、audit outcome、event IDのmetadata変換を検査。metadata全体や実audit永続化は検証しない。
- 報告（未検証）: tests/unit/awop-02-10-project-creation-route.test.ts:56 — A: authenticated user can create a Project through the same-origin CSRF boundary。201と完全なJSON、認証userとnameのcreateProjectへの引渡しを検査。tests/integration/awop-02-10-project-creation-production.test.ts:35-145 は同じrouteの成功と実DB作成も検査するが、入力nameやassertionが異なり、同一境界・観測結果・故障をすべて代替するとは断定しない。
- 報告（未検証）: tests/unit/awop-02-10-project-creation-route.test.ts:75 — A: project creation rejects missing CSRF and does not authenticate or write。CSRFなしで403／AUTH_CSRF_REJECTED、authenticate・createProjectが共に呼ばれないことを検査。
- 報告（未検証）: tests/unit/awop-02-10-project-creation-route.test.ts:97 — A: project creation rejects anonymous and malformed requests without writing。cookieなしの匿名要求401と、空白nameの400／PROJECT_CREATE_REQUEST_INVALIDを同一ケースで検査し、それぞれwriteなしを確認。
- 報告（未検証）: 動的登録: 両ファイルともトップレベルtestは各11件と3件。test.eachやループ内test登録はないため14宣言＝14登録ケース。:141のfieldsループは1ケース内の6反復で、browserProjectAccessRevocationPort、waitingEventPort、auditAppendPort、taskReader、permissionMatrixReader、runnerBindingRevocationPortを順に欠落させる。:35のPromise.allは3操作を1ケース内で実行し、:97は匿名・空白名の2要求を1ケース内で実行する。
- 報告（未検証）: BまたはEに必要な同一入力境界・観測結果・故障を満たす代替テストは確認できていない。Dは未実行条件または無意味なassertionの確証がなく、Fは互換性・動的参照を含む到達不能性の確証がないため採用していない。Aは当該境界に対する独自の検出価値に基づく判断で、全リポジトリの完全な重複不存在の証明ではない。
- 報告（未検証）: ベースラインは依頼で指定された926772ffe2e8b13644de942190671860012db6c7。提供された開始時git statusの短縮HEAD 926772fとは整合するが、現在のHEADを独立に検証していない。後続変更の証拠は静的読取中に見つかっていない。

## Follow-up

- なし
