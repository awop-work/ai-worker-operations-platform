# test-audit-control-plane-batch-127 実行Summary

- Task: test-audit-control-plane-batch-127
- Worker: slot-2
- Attempt: cf5fa213-3aed-4a46-859d-f4b4607700d2
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T01:46:20.432Z

## 実行結果

静的監査: 対象は test 宣言11件、想定登録11ケース。ループはすべてケース内の反復であり、追加ケースを登録しない。分類は A 6、U 5、B/C/D/E/F 各0。実行状況とテスト価値は別軸であり、CI対象であることは価値や実行成功を意味しない。重複・一意性を確認できない混合テストは U とした。

## 変更Path

- なし

## 検証

- 静的確認のみ（テスト実行禁止）: 11件の宣言とケース内ループを確認。テストやCIは実行していない。

## Findings

- 報告（未検証）: 基準: coordinator指定 baseline は 926772ffe2e8b13644de942190671860012db6c7。提供された開始時git statusの最新commit短縮形は926772fで整合するが、現在のHEADや作業ツリーは独立検証していない。後続変更の証拠は確認していない。分類は既存監査を参照せず実施。
- 報告（未検証）: CI: tsconfig.control-plane-tests.json:69 が対象をコンパイルし、package.json:51-53 の check が test:run:regular を呼ぶ。.github/workflows/ci.yml:33-39 はPRと手動実行の regular check で RUN_DATABASE_INTEGRATION=0 として実行する。scripts/quality/run-compiled-tests.ts:44-60,81-85,98-125 が .test.js を検出し、scripts/quality/database-gate-test-paths.ts:11-13,126-151 は integration のみを除外対象にする。対象の test() に skip 条件はない。静的な実行経路の確認であり、実際のCI実行や成功の証明ではない。Dによる除外の根拠はない。
- 報告（未検証）: tests/unit/awop-09-02-C1-result-replay-stale-guard.test.ts:526 — U — outbox mapping enforces Project and delivery timestamp order。正常な ACK の日時と凍結を確認し、不正な送信時刻、送信なしACK、逆順、別Project、PENDINGの送信日時／ACK日時を拒否。Project分離と時刻不変条件には価値がある一方、他の安定した同境界テストとの一意性は未確認。ループは6入力で1ケース。
- 報告（未検証）: tests/unit/awop-09-02-C1-result-replay-stale-guard.test.ts:619 — A — stored result replay requires every identity, status and sequence to match。正常一致と10フィールド各変更時の不一致を直接検査し、偽の重複受理を防ぐ重要なidentity比較境界を検出。ループ対象は resultId、projectId、commandId、operationId、executionId、runnerSessionId、restoreGeneration、payloadDigest、resultStatus、resultSequence。1登録ケースであり、他テストとの完全な重複は確認できていない。
- 報告（未検証）: tests/unit/awop-09-02-C1-result-replay-stale-guard.test.ts:640 — A — rereads a saved Result and fails closed for stale context, expiry, duplicates, and gaps。保存済み結果の再読取APPLY・新規作成なし、generation/execution/sessionの古い状態拒否、期限超過と境界時刻、重複・順序飛び、必須入力欠落・余分フィールド拒否を検査。前半はfake repository境界、期限等の後半は純粋判定関数境界であり、個々のアサーションの重複は別途評価可能。根拠: specの implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-02-C1-result-replay-stale-guard.md:13-30。
- 報告（未検証）: tests/unit/awop-09-02-C1-result-replay-stale-guard.test.ts:771 — A — selects the current executable Execution through the current Claim。旧Claim attempt 99 と新Claim attempt 1 で旧Result拒否・新Result APPLY、旧Execution INVALIDATED後も新Result APPLYを検査。旧Claimの高attemptへの誤選択を検出する特定回帰で、specの implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-02-R3-pr9-current-claim-execution.md:24-28,47-49 と対応。
- 報告（未検証）: tests/unit/awop-09-02-C1-result-replay-stale-guard.test.ts:892 — A — Result repository rejects expired Lease on create and replay even with an old receivedAt。command記録の期限は先、実Leaseは失効、receivedAtは過去という条件で、再読取拒否とcreate認可拒否・作成なしを検査。現在のLeaseを使わず古い受信時刻に依存する故障を検出。
- 報告（未検証）: tests/unit/awop-09-02-C1-result-replay-stale-guard.test.ts:936 — A — result receipt identity is idempotent and project scope is enforced。再送が同一Resultで作成1回、Command ACK、異なるsafeSummaryのidentity conflict、Runner失効時認可拒否と監査理由、別Projectからの読取不可を検査。spec requirements/05-local-runner.md:143 の失効更新拒否・重複処理防止に対応。fake DBなので実トランザクション競合は証明しない。
- 報告（未検証）: tests/unit/awop-09-02-C1-result-replay-stale-guard.test.ts:993 — U — keeps native Error metadata and issuance separate for remaining families。3種類の発行済みError、native prototype・message・property descriptors、guardの識別、foreign/proxy/revoked proxy拒否、name/code変更後の識別、field未指定を検査。guardによるエラー識別は実用性がありうる一方、列挙順・stack descriptor等は内部実装詳細で、ケース全体の優先分類は契約と代替検査の証拠不足。例は outbox/result/replay の3種類で1ケース、foreignは11種類、各例相互3種類を反復。
- 報告（未検証）: tests/unit/awop-09-02-C1-result-replay-stale-guard.test.ts:1045 — A — Result authorization checks the matching active or released Lease。通常のHELD Lease認可と、projectId/taskId/claimId/runnerId/runnerSessionId各不一致、generation/status/releasedAt/expiry不正を拒否。CANCELでは解放済みLeaseを認可し、project/generation/status/releasedAt不正を拒否。入力配列はそれぞれ5、4、4要素で、1ケースにまとめられている。
- 報告（未検証）: tests/unit/awop-09-02-C1-result-replay-stale-guard.test.ts:1088 — U — Authorization factories return ordinary objects and reread each supplied transaction。別factory・prototype・非凍結という内部形状に加え、別transactionのpermission変更とrunner失効を再読取して認可結果が変わり、内部transactionを開始しないことを検査。後者は認可失効の価値があるが、factory形状と混在し、他の同境界テストとの一意性を確証できない。
- 報告（未検証）: tests/unit/awop-09-02-C1-result-replay-stale-guard.test.ts:1107 — U — Authorization short-circuits malformed Membership before Permission lookup。project不一致、空role、LEFTの3入力すべてで MEMBERSHIP_REVOKED とPermission未照会を検査し、Proxyでプロパティ参照順も厳密照合。認可拒否は重要だが、参照順は実装詳細であり、同じ認可拒否境界の代替・一意性未確認。反復の期待参照は順に [then,projectId]、[then,projectId,userId,roleKey,roleKey]、[then,projectId,userId,roleKey,roleKey,status]。3反復で1ケース。
- 報告（未検証）: tests/unit/awop-09-02-C1-result-replay-stale-guard.test.ts:1139 — U — transaction-bound Result receipt keeps ACK atomic and rethrows issued failures。transaction-bound createWithOutcome の CREATED→DUPLICATE、作成1回、ACKと日時、ネストtransactionなし、発行済みrepository/replay errorの同一インスタンス再送出を検査。fake transaction は tests/unit/awop-09-02-C1-result-replay-stale-guard.test.ts:461-464 の単純コールバックでrollbackを実装しないため、名称に反して実DBのatomic rollbackは検証しない。重複受付は:936と部分的に重なるが、APIとエラー経路が異なるためBとは断定しない。

## Follow-up

- Uの5ケースについて、同じ入力境界・結果・故障を検出する代替テストと、Error metadataやfactory形状の正式契約を確認する。:1139のatomicityは実DB rollback検査を別途確認する。
