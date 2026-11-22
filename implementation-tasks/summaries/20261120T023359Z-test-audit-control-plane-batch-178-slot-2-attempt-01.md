# test-audit-control-plane-batch-178 実行Summary

- Task: test-audit-control-plane-batch-178
- Worker: slot-2
- Attempt: 83aca0d5-7873-457f-82d9-c9b4c51c595a
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-20T02:33:59.512Z

## 実行結果

静的調査で2ファイル計17宣言・17登録ケースを確認。一次分類はA=13、U=4、B/C/D/E/F=0。ループはいずれもテスト本体内の反復であり、追加登録ではない。Aは確認した境界の重要性に基づく暫定判定で、全テストとの重複排除までは検証していないため、厳密な一意性の判定は未完了。テスト・外部接続は実行していない。

## 変更Path

- なし

## 検証

- 静的読取: 対象2ファイル、package.json、CI workflow、両tsconfig登録、compiled-test runner、database gate filter、関連要件: 17個の明示test宣言を確認。動的登録なし。テスト内の配列反復は追加ケースではない。実行禁止に従いテスト未実行。

## Findings

- 報告（未検証）: CI: .github/workflows/ci.yml:3-5,33-39 のPR・手動checkは npm run check を実行。package.json:22,45,51-53 はビルド後に通常テストを起動。tsconfig.control-plane-tests.json:148 はingressを、tsconfig.repository-remaining.json:83 はrepositoryをコンパイル対象に含める。scripts/quality/run-compiled-tests.ts:44-60,81-86,98-123 は対象出力の .test.js を発見し実行し、scripts/quality/database-gate-test-paths.ts:11-13,126-151 の除外はintegrationのみに適用。各テストにskip条件はなく、実行条件と価値は別軸で重なりうる。CI成功や実際の実行は未確認。
- 報告（未検証）: tests/unit/request-intake-result-ingress.test.ts:24 「intake snapshot comparison ignores object key order」 U: 同一構造でキー順が違う場合true。意味的同値性は確認できるが、他テストによる同境界・同障害の検出の網羅を確認していない。
- 報告（未検証）: tests/unit/request-intake-result-ingress.test.ts:39 「intake snapshot comparison detects changed history, questions and bindings」 A: conversation sequenceと履歴追加、未解決質問削除、repository binding削除、evidence件数変更のそれぞれがfalseとなる stale snapshot検出。4 assertionを1登録で実行。
- 報告（未検証）: tests/unit/request-intake-result-ingress.test.ts:78 「intake rejects a foreign project before touching the transaction」 A: 外部Projectの入力にSTALEを返しtransactionを参照しないことをProxyで検証。Project境界の安全性。
- 報告（未検証）: tests/unit/request-intake-result-ingress.test.ts:102 「transport passes caller reservation token privately to handler and preserves completed replay」 A: 最初はACCEPTED、再送はDUPLICATE、handlerは一度だけprivate tokenを受領しdeliveryにtokenがないことを確認。privateな配線のassertionも含むが主要価値は再送と予約境界。
- 報告（未検証）: tests/unit/request-intake-result-ingress.test.ts:133 「intake draft uses established Supervisor scope and evidence validation」 U: valid、contract version reader欠落・不存在・他Project、repository許可欠落、永続Evidence欠落をaccepted/rejectedと一部fieldで検査。直接validatorを試すためintake配線自体は証明せず、他のvalidatorテストとの同一境界の重複は未調査。
- 報告（未検証）: tests/unit/request-intake-result-ingress.test.ts:171 「CONTRACT_DRAFT accepts only confirmed current-map initial-analysis Evidence without rewriting its Contract Version」 A: 確定済みcurrent mapのEvidence受理、変更7種類の拒否を検査。変更パラメータはmap status=SUPERSEDED、map repository不一致、ownership=TASK、taskId設定、status=REVOKED、restoreGeneration=3、contractVersionId設定。名前に反し保存済Contract Versionの非書換えはこのvalidator単体では直接assertしていない。要件根拠 spec requirements/03-request-contract.md:86。
- 報告（未検証）: tests/unit/request-intake-result-ingress.test.ts:220 「reserved application rejects reclaimed caller token and checks expiry after lock acquisition」 A: 旧token・row identity不一致ではcallbackとreceipt書込みを抑止、正しいtokenでは適用、指定rollback errorと別errorを区別し、lock待ち後失効も拒否。10反復はprojectId、idempotencyKey、processingStatus、processingToken、processingExpiresAt、resultId、resultDigest、runnerId、runnerSessionId、restoreGenerationを個別変更。Prisma fakeのため実DB lock・rollbackの証明ではない。
- 報告（未検証）: tests/unit/request-intake-result-ingress.test.ts:282 「stored conversation command identity and Runner binding are checked before replay」 A: 保存済コマンドのidentityとbinding不一致を拒否しcreateしない。identity 7種はprojectId、requestId、requesterUserId、operationId、idempotencyKey、digest、command payload。invalid requestId 5種は空文字、513文字、先頭空白、slash、非ASCII。binding 3種はrunnerId、sessionId、restoreGeneration。各ループは1登録内。
- 報告（未検証）: tests/unit/request-intake-result-ingress.test.ts:332 「Context 3 tolerates missing null-map reason metadata but retains snapshot boundaries」 A: 旧Contextの理由欠落とNOT_ANALYZEDは双方向同値、異なる明示理由は不一致。さらにmap version追加、nodes追加、allowedRepositoryIds削除、restoreGeneration変更の4反復を拒否。互換性とstale境界。
- 報告（未検証）: tests/unit/request-repository.test.ts:373 「Request state exposes the finite workflow and actor matrix」 U: persisted/public status一覧、遷移数、許可・拒否、withdrawalの結果を検証するが、完全なactor matrixは列挙しておらず、同じstate境界の他テストとの重複は未確認。
- 報告（未検証）: tests/unit/request-repository.test.ts:432 「Request creation persists the Project-scoped owner and initial state」 U: 初期status/version/owner/timestamps、freeze、fake内保存、他Project読取nullとcomposite keyを確認。重要なscope assertionを含むが全体での同一境界の重複は未確認。
- 報告（未検証）: tests/unit/request-repository.test.ts:474 「allowed transitions use the server-side actor matrix and increment Version」 A: intake→clarifying→draft→awaiting approval→clarifyingの状態とversionを確認し、不正なrequester遷移は拒否して状態維持。requirements/03-request-contract.md:10-13に関連。
- 報告（未検証）: tests/unit/request-repository.test.ts:536 「stale and future Versions reject atomically without changing the Request」 A: expectedVersion=0,2をそれぞれ拒否しfake内rowが変化せず、追加updateがないことを確認。fake transactionであり実DBの競合・原子性は未証明。
- 報告（未検証）: tests/unit/request-repository.test.ts:571 「withdrawal is a terminal record overlay and cannot be reopened」 A: requester withdrawalの表示・元status・時刻・version、保存上のoverlay、CLARIFYINGおよびAPPROVEDへの再遷移拒否と無変更を確認。
- 報告（未検証）: tests/unit/request-repository.test.ts:612 「APPROVED cannot be withdrawn」 A: 承認まで進めた後のwithdraw拒否とwithdrawnAt未変更を確認。
- 報告（未検証）: tests/unit/request-repository.test.ts:660 「conversation messages are only listed through a Project and Request scope」 A: message sequence順と内容、両scopeの検索、他Projectの空結果とappend拒否・件数維持を確認。freezeやquery形状のassertionも含む。
- 報告（未検証）: tests/unit/request-repository.test.ts:725 「untrusted Project context, unknown actors, and invalid message data fail before writes」 A: 偽Project context、余分なcreate field、未知actor/status、権限外actor、負sequence、空白bodyの拒否と最終request/message件数を確認。エラーpredicateはcode・field・メッセージ非漏洩も検査。

## Follow-up

- Aの厳密な一意性を確定するには、他のunit・integrationテストを同じ入力境界、観測結果、想定faultごとに比較する。B/Eは具体的な代替テストを特定できなかったため付与していない。
- 提示された開始時git状態ではbaseline先頭commitは926772f。実際のHEADや作業ツリーの現在状態をコマンドで検証していないため、その後の変更の有無は未確認。
