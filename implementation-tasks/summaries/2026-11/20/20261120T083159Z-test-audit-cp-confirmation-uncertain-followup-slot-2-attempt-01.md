# test-audit-cp-confirmation-uncertain-followup 実行Summary

- Task: test-audit-cp-confirmation-uncertain-followup
- Worker: slot-2
- Attempt: e0032526-dd61-44b8-81a8-e938e6ec87d2
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-20T08:31:59.113Z

## 実行結果

静的な読み取り専用調査。対象には登録済み9ケースがあり、生成パラメータによる追加ケースはない。個別の価値とCI非実行を分離した。実行・DB接続・変更は行っていない。同一境界の代替候補を比較したが、全候補の網羅的な照合は未完了のため一部をUとし、全体をpartialとする。

## 変更Path

- なし

## 検証

- 静的調査のみ: 対象テスト、関連Unit/Integration、要件、Ticket、CI workflow・runnerを読取。テスト実行・ネットワーク・DB接続なし。

## Findings

- 報告（未検証）: 要求根拠: requirements/02-project-access.md:56-61 は認証後の単回確認、10分、再発行時失効、試行制限、平文非保存を要求。implementation-tasks/02-project-access/tickets/AWOP-02-06.md:24-31,38-49 はAudit、単回消費、Membership非作成、DB・同時照合テストを明記。D2同: AWOP-02-06-D2-verification-db-integration.md:25-35 は検証PortとDB競合・Rollbackを指定。
- 報告（未検証）: CI共通D: .github/workflows/ci.yml:33-39 の通常checkはRUN_DATABASE_INTEGRATION=0、対象の9ケースはいずれもskip条件を満たす。PR専用critical一覧:75-96、および.github配下の固定文字列検索では対象ファイル登録なし。workflow_dispatchのfoundation/workflow/product登録にも同名なし。scripts/quality/run-compiled-tests.ts:44-60,80-85 はcompiled testを探索するが、発見と実行成功は別で、DB opt-inがなければ当該テストはskip。CIを実際に実行した証拠ではない。Dは価値分類と独立。
- 報告（未検証）: 1. tests/integration/awop-02-06-confirmation-code.test.ts:385 — U+D: opt-in時にローカルawop_test URLの妥当性をassert。beforeフック:312-315も不正設定時throwするためケース自体は重複候補だが、削除後のテストランナー診断・安全性の等価性は未検証。無効URLで誤DBに接続する前に失敗する境界であり、製品契約とは区別する。
- 報告（未検証）: 2. 同:393 — U+D: 完了かつ未rollbackのmigration名とinformation_schemaのcode列不存在、material_digest/invite_id/restore_generation列存在を実DBで確認。tests/integration/prisma-table-definitions.test.ts:126-130 はmigration名を列挙するが、実DBの列構成・平文列追加を同じ観察で検知するとは確認できない。code以外の名前による平文保存はこのassertでは検出できず、hash-only全体の証明ではない。
- 報告（未検証）: 3. 同:428 — A+D: 正常コードの直接Port入力に対し最小CONSUMED結果、同一transaction内でのCONSUMED観測とaudit intent、audit入力へのコード非包含、commit済みCode、Invite PENDING、Membershipなしを確認。auditは記録stubであり実Audit永続化ではない。同じ成功入力のHTTP受諾 tests/integration/awop-02-05-invite-lifecycle/acceptance-and-concurrency.test.ts:23-78 はMembership作成まで進むため、Port単独の非作成・transaction内観測とは異なる。
- 報告（未検証）: 4. 同:474 — A+D: code期限と現在時刻が等しい入力でREJECTED、DB EXPIRED、attemptCount 0、reject audit、Invite PENDINGを観測。tests/unit/confirmation-code-verification-port.test.ts:428-445 は同じ時刻境界だがstub repositoryで実DB更新の故障は検出できない。
- 報告（未検証）: 5. 同:500 — A+D: reissue後の旧codeが拒否され第1世代REVOKED・第2世代PENDING、その後の新codeが第2世代として消費されること、別fixtureの異なるsession userが拒否され試行0・reject auditを確認。tests/integration/awop-invite-production-composition.test.ts:172-230 は送信失敗からの再発行と世代・auditを確認するが、旧codeを検証Portに提示して拒否と新code消費を確認する同一入力ではない。テスト名に反しidentity部分ではInvite状態自体を直接assertしない。
- 報告（未検証）: 6. 同:572 — U+D: session=nullと異なるprojectContextを順に入力、両REJECTED、最後にDB PENDING・試行0・audit空をassert。tests/unit/confirmation-code-verification-port.test.ts:343-384 は両境界でrepository呼出・auditなしをstub上で確認し、入力とPort境界は近いが実DB状態は観測しない。実DBを伴う同等代替が確認できず、両要求のDB試験としての固有性も断定しない。
- 報告（未検証）: 7. 同:602 — A+D: 2 PrismaClientで同一codeの検証をPromise.all実行しCONSUMED 1、REJECTED 1、DB CONSUMED・試行1、audit入力2を観測。HTTP受諾の競合 tests/integration/awop-02-05-invite-lifecycle/acceptance-and-concurrency.test.ts:194-250 はMembership 1を検知するが、受諾全体の別のロック・前提でも守られ得て、Port直接競合でのattemptCountや結果を同じようには検知しない。明示的バリアはないため特定の競合interleavingは保証しない。
- 報告（未検証）: 8. 同:647 — A+D: 誤codeを5回、その後誤codeと正しいcodeを入力し、最初4回REJECTED、5回目EXHAUSTED、以後拒否、DB EXHAUSTED・試行5、audit 7件を確認。unitの tests/unit/confirmation-code-verification-port.test.ts:401-424 はstubによるEXHAUSTED応答伝播で、実DBでの連続更新・上限後の正しいcode拒否の代替ではない。auditのcodeキー不存在検査は入れ子や別名による漏出を網羅しない。
- 報告（未検証）: 9. 同:691 — A+D: 成功検証中のconfirmation-code Audit Append stubがthrowする入力で安全な固定エラー、秘密文字列非包含、実DBのPENDING・試行0へのrollback、Membershipなしを確認。tests/integration/awop-02-05-invite-lifecycle/acceptance-and-concurrency.test.ts:144-190 は別のInvite acceptance auditを失敗させるため、confirmation-code audit失敗の同一注入点ではない。実Audit Writer障害や永続化は検証しない。
- 報告（未検証）: 過去の実行記録: implementation-tasks/02-project-access/tickets/AWOP-02-06-D2-verification-db-integration.md:38-40 は専用DBで9件PASS・skip 0と記述する。これは過去のCoordinator記録であり、現HEADや現CIでの実行結果ではない。

## Follow-up

- Uの3ケースとAの一意性を確定するには、残る同一Port・実DB候補を入力、観測、検出可能な故障ごとに照合する。
- CIの実行状況を現在のrunで確証するには、別途承認のうえ対象CI結果または専用DBでの実行結果を確認する。
