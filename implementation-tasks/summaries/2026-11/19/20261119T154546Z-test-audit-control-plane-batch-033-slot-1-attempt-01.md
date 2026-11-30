# test-audit-control-plane-batch-033 実行Summary

- Task: test-audit-control-plane-batch-033
- Worker: slot-1
- Attempt: 286de55f-61ac-4fd1-83f5-e1c36bf93328
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T15:45:46.319Z

## 実行結果

静的調査で9ファイルの17宣言を確認。推定登録17ケース、動的なテスト登録なし。暫定分類 A 14、U 3、B–F 0。Aの独自性について他テストおよび正式要件との網羅照合は未完了のため、最終的な削減判断には使えない。実行・変更なし。指定baseline以降の変更有無は確認できていない。

## 変更Path

- なし

## 検証

- 読み取り専用の対象ファイル・package.json・CI定義の静的調査: 部分完了。テスト実行なし。

## Findings

- 報告（未検証）: 実行条件と価値は別軸。package.json:43-45,52 と scripts/quality/run-compiled-tests.ts:44-60,98-110 により通常checkはコンパイル済みテストを収集しDB gate登録を除外。 .github/workflows/ci.yml:33-39 は通常checkでDB opt-inを0にする。 .github/workflows/ci.yml:158-199 と .github/actions/run-product-database-gates/action.yml:66-83 はworkflow_dispatchのproduct gateで09-02および09-03 I1–I5を実行し、 .github/actions/run-database-gate/action.yml:31-35,79-88 がopt-inとTAP検証を設定。PRではこれらのproduct gateは実行されない。
- 報告（未検証）: 08-09 map E2Eは .github/actions とCI workflowに対象名の登録が見つからず、通常checkでは tests/integration/awop-08-09-c1-map-domain-e2e.test.ts:270-273 のopt-in条件によりskipされる。別のCI入口は完全には調査していないためDとは断定しない。09-01 compositionはDB opt-inなしで通常checkの候補だが、実際のCI結果は未確認。
- 報告（未検証）: tests/integration/awop-08-09-c1-map-domain-e2e.test.ts:270 — A暫定: Map lifecycle、stale versionとremote mismatch拒否、Impact不一致・不正データ時の無変更、承認後のBaselineとAudit、DONEを1ケースで検証。複数の重要な実DB境界を含むが、別テストとの独自性は未検証。
- 報告（未検証）: tests/integration/awop-09-01-production-composition/production-composition.test.ts:232 — A暫定: production owner経由のRequest/Audit routes、未起動503、入力検証、閲覧認可、会話command claimを検証。DB I/Oはmockで、一部にはvalidator呼出し回数など実装詳細も含む。ループ内の3 invalid bodyは独立登録ケースではない。
- 報告（未検証）: tests/integration/awop-09-02-C0-durable-command-outbox.test.ts:226 — A暫定: claim transaction後に別repositoryで未通知commandを再読し、同一IDで異なるpayloadを拒否。DB未設定時skip。
- 報告（未検証）: tests/integration/awop-09-03-c0-i1-project-dashboard-read.test.ts:250 — A暫定: Project list、Dashboard joins、Task detail、別project拒否、legacy名fallback、退会済みapprover、read時のtask数不変を検証。
- 報告（未検証）: tests/integration/awop-09-03-c0-i1-project-dashboard-read.test.ts:547 — A暫定: taskless AnalysisBindingがDashboardに反映されTaskを作成・列挙しない。
- 報告（未検証）: tests/integration/awop-09-03-c0-i2-task-group-display-read.test.ts:260 — U: opt-in時にloopback awop_test URLを要求するテスト自身の安全条件。i4:391、i5:424にも似たassertionがあるが、それぞれ別ファイル内のローカル判定関数を使い、同一実装の代替とは確認できない。
- 報告（未検証）: tests/integration/awop-09-03-c0-i2-task-group-display-read.test.ts:270 — A暫定: Prismaでbindingの永続化、再実行の一致、Task経由読取、project境界、古いsource拒否を検証。
- 報告（未検証）: tests/integration/awop-09-03-c0-i2-task-group-display-upgrade.test.ts:240 — A暫定: migration後のlegacy groupにbindingがなくてもDashboardがID fallbackで読める互換性を検証。
- 報告（未検証）: tests/integration/awop-09-03-c0-i3-operation-cancel-cleanup-read.test.ts:410 — A暫定: 実DBのcancel cleanup観測を再読しCANCELING、失敗、AVAILABLEへの投影と状態非変更を検証。
- 報告（未検証）: tests/integration/awop-09-03-c0-i3-operation-cancel-cleanup-read.test.ts:516 — A暫定: retry、offline、順序付き観測、通知消失後の再読、復帰および別task拒否を検証。
- 報告（未検証）: tests/integration/awop-09-03-c0-i4-task-group-display-producer.test.ts:391 — U: opt-in時の専用DB URL assertion。i2:260と類似するが個別実装なのでBと断定しない。
- 報告（未検証）: tests/integration/awop-09-03-c0-i4-task-group-display-producer.test.ts:401 — A暫定: 実transactionのTask associationとbindingの同時rollback、再試行の収束と再読を検証。
- 報告（未検証）: tests/integration/awop-09-03-c0-i5-task-group-production-creation.test.ts:424 — U: opt-in時の専用DB URL assertion。i2:260と類似するが個別実装なのでBと断定しない。
- 報告（未検証）: tests/integration/awop-09-03-c0-i5-task-group-production-creation.test.ts:434 — A暫定: Group、子Tasks、bindingの永続化、再実行・再作成repository・並行replayの同一graphを検証。並行呼出しは初回commit後なので初回同時作成の競合検証ではない。
- 報告（未検証）: tests/integration/awop-09-03-c0-i5-task-group-production-creation.test.ts:546 — A暫定: Supervisor経由handoffとduplicate proposal拒否、committed reservationを検証。handoffそのものはmockであり実Task作成の検証ではない。
- 報告（未検証）: tests/integration/awop-09-03-c0-i5-task-group-production-creation.test.ts:634 — A暫定: binding処理を停止中、別読取からGroup、Tasks、bindingが見えずcommit後に見えることを検証。
- 報告（未検証）: tests/integration/awop-09-03-c0-i5-task-group-production-creation.test.ts:698 — A暫定: producer失敗時のGroup、Task、binding rollbackと復旧後の作成を検証。
- 報告（未検証）: 動的登録パラメータは発見なし。上記のinvalid bodyの配列は1宣言内部の反復であり、他の複数assertionも各1ケース内。宣言数17と推定登録数17は静的調査値であり、実行数・成功数ではない。

## Follow-up

- 正式要件・対象Ticketと関連テストを照合し、Aの独自性、B/Eの代替境界、全CI入口およびbaselineとの差分を検証して分類を確定する。
