# test-audit-control-plane-batch-163 実行Summary

- Task: test-audit-control-plane-batch-163
- Worker: slot-1
- Attempt: 8055a747-b2e8-4b2e-bc6a-9217f7522f3e
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T02:20:34.525Z

## 実行結果

静的監査：18宣言・登録ケース18件。主分類 D=8、A=10、B/C/E/F/U=0。Lifecycleの8件はCIの通常ビルド対象外だが、各テストの検出価値とは別にDとした。Repositoryの10件は通常CI対象。テスト実行なし。基準コミットの実HEAD一致は確認できていない。

## 変更Path

- なし

## 検証

- 静的読取のみ（CI・package.json・tsconfig・runner・対象テスト・要件）: テスト、ビルド、外部接続は未実行。CI実行状況・実DB挙動・HEADの基準コミット一致は未検証。

## Findings

- 報告（未検証）: 実行経路：.github/workflows/ci.yml:33-39 → package.json:51-53,20-22,45 → scripts/quality/run-compiled-tests.ts:44-60,71-85,98-125。tsconfig.repository-remaining.json:77 はrepositoryテストを明示的に含む。tsconfig.control-plane-tests.json:38-160、tsconfig.repository-maintenance.json:28-37、tsconfig.repository-remaining.json:33-105のincludeにlifecycleテストはなく、testsからの当該テストへの参照も見つからない。クリーンなCIビルドではlifecycleテストは生成されない。古いdistが残るローカル環境での実行可能性は別問題。scripts/quality/database-gate-test-paths.ts:11-13,126-153の除外はintegrationパスのみ。実際のCI実行結果は未確認。
- 報告（未検証）: 根拠となる要求：spec/requirements/02-project-access.md:56-61、spec/requirements/12-acceptance-scenarios.md:267-269、spec/implementation-tasks/02-project-access/tickets/AWOP-02-06.md:24-31,38-49 は期限、再発行、試行上限、hash-only、監査、同時照合を要求する。以下Aは当該境界・故障に対する重要な検出としての判断であり、全リポジトリ中に代替が絶対存在しないことを証明するものではない。
- 報告（未検証）: tests/unit/confirmation-code-lifecycle.test.ts:249 D（価値A）：発行結果のコード形式、永続digestとの差、監査intentのeventとコード・宛先・projectの非混入を検証。
- 報告（未検証）: tests/unit/confirmation-code-lifecycle.test.ts:267 D（価値A）：世代2、3、4への再発行、各旧世代REVOKED、4回目の再発行拒否と発行回数を検証。
- 報告（未検証）: tests/unit/confirmation-code-lifecycle.test.ts:294 D（価値A）：代替発行例外時の旧世代PENDING/version復元、新世代不存在、安全なエラー、transaction呼出しを検証。メモリtransactionであり実DB rollbackの証明ではない。
- 報告（未検証）: tests/unit/confirmation-code-lifecycle.test.ts:331 D（価値A）：transaction未提供時に安全なエラーでfail closed、旧世代が不変、transaction不使用を検証。末尾の呼出順assertは実装詳細を含む。
- 報告（未検証）: tests/unit/confirmation-code-lifecycle.test.ts:361 D（価値A）：TTL直前の消費、リプレイ拒否、TTLちょうどの拒否とexpire呼出しを検証。異なるuserIdのチェックは既に消費済みのコードで行われるため、identity binding単独の検出を証明しない。
- 報告（未検証）: tests/unit/confirmation-code-lifecycle.test.ts:398 D（価値A）：誤入力4回後の正しい5回目の成功とattemptCount=5、別レコードの誤入力5回目EXHAUSTEDを検証。
- 報告（未検証）: tests/unit/confirmation-code-lifecycle.test.ts:426 D（価値A）：同時verify二件のCONSUMED一件・REJECTED一件を検証。メモリ実装のため実DB並行性は未検証。
- 報告（未検証）: tests/unit/confirmation-code-lifecycle.test.ts:442 D（価値A）：不正コードをINVALID_INPUTとし生値を結果に含めない。
- 報告（未検証）: tests/unit/confirmation-code-repository.test.ts:430 A：生成・整形・小文字正規化と禁止文字拒否、digest形式、projectとgeneration変更によるdigest変化を検証。名前の『every context field』に反しemail/user/invite/environmentの個別変更は検証していない。
- 報告（未検証）: tests/unit/confirmation-code-repository.test.ts:480 A：repository issueのproject、invite、canonical email、identity、世代、digest metadata、初期状態と10分TTL、raw code欄不存在をメモリPrisma境界で検証。実DB保存ではない。
- 報告（未検証）: tests/unit/confirmation-code-repository.test.ts:519 A：同一projectでread/latestの成功、別projectでread/latest/digest lookupがnullであることを検証。名前に反して別inviteの拒否はここでは検証していない。
- 報告（未検証）: tests/unit/confirmation-code-repository.test.ts:563 A：raw code欄、不正digest、version、各入力フィールド、環境不一致、敵対的proxyを拒否し、破損したpurpose/version読み込みをinvariant errorとする。エラー非漏洩も検証。
- 報告（未検証）: tests/unit/confirmation-code-repository.test.ts:654 A：TTL直前consumeで状態・試行・version更新、旧version再消費拒否、TTLちょうどでconsume拒否とexpire成功をメモリPrisma境界で検証。
- 報告（未検証）: tests/unit/confirmation-code-repository.test.ts:689 A：失敗試行の各countとPENDING→EXHAUSTED、上限後の追加更新拒否、状態一覧を検証。
- 報告（未検証）: tests/unit/confirmation-code-repository.test.ts:724 A：repository transactionで旧世代revoke後の代替issue失敗時に旧状態復元・新世代不存在、Serializable指定、安全なエラーを検証。rollback自体はメモリPrismaが模擬。
- 報告（未検証）: tests/unit/confirmation-code-repository.test.ts:772 A：更新件数異常をrevokeとconsumeそれぞれで注入し、invariant errorと状態・version・試行回数のrollbackを検証。DBそのもののatomicityは検証しない。
- 報告（未検証）: tests/unit/confirmation-code-repository.test.ts:791 A：mappingのverification/digest lookupで正常一致し、project、email、user、generation、environment、digestの不一致を拒否、さらにverificationはcode ID、lookupはinvite ID不一致を拒否。private mapping直接検査だが認可・照合境界の故障を検出する。
- 報告（未検証）: tests/unit/confirmation-code-repository.test.ts:820 A：DB起因の偽装された分類済みエラーをstore unavailableとして扱い、内部メッセージを露出しないことを検証。
- 報告（未検証）: 動的登録なし：両ファイルのtest()はトップレベル各8件と10件で、各1 runtime case。テスト本体のループはケース登録ではない。lifecycle:274の世代2/3/4、:406の試行1..4、:420の試行1..5；repository:605の(inviteId, invalid/id)、(canonicalEmail, invalid-email)、(userId, invalid/id)、(generation, 0)、(hmacEnvironment, invalid/environment)、(restoreGeneration, -1n)、:696の1..CONFIRMATION_CODE_MAX_ATTEMPTS、:773のrevoke/consume、:804のprojectId/canonicalEmail/userId/generation/hmacEnvironment/materialDigestの6変更を単一ケース内で反復する。

## Follow-up

- なし
