# test-audit-control-plane-batch-120 実行Summary

- Task: test-audit-control-plane-batch-120
- Worker: slot-1
- Attempt: 90816ffa-aadc-4cc6-8d78-6bbf2e61ed66
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T01:37:30.465Z

## 実行結果

静的調査のみ。対象は3ファイル、test宣言14件・登録時ランタイムケース14件（mapping 3、snapshot 5、store 6）。ループはすべてテスト本体内であり、追加のtest登録はしない。主分類はA 8、U 6、B/C/D/E/F各0。Aは重要な境界を直接検知することを示し、全リポジトリ中での絶対的な唯一性を証明するものではない。実行状態と検出価値は別軸であり重なり得る。

## 変更Path

- なし

## 検証

- 静的閲覧: 対象3テスト、package.json、CI workflow、tsconfig、compiled test runnerとdatabase-gate filter、関連正式Ticket: 完了。テスト・コマンド実行および外部接続なし。

## Findings

- 報告（未検証）: CI入口: tsconfig.control-plane-tests.json:69 が3ファイルを含み、package.json:43-45,51-53 と .github/workflows/ci.yml:33-39 の通常checkから compiled test runner に渡る。scripts/quality/run-compiled-tests.ts:44-53,81-86,98-122 は .test.js を収集し、scripts/quality/database-gate-test-paths.ts:11-13,126-151 はintegrationのみ除外対象にする。対象にskip条件は見当たらず、静的にはPRおよび手動CIの通常checkで実行予定。ただし実際のCI成否は未確認で、Dの根拠にはならない。
- 報告（未検証）: 仕様根拠: spec/implementation-tasks/08-maps/tickets/AWOP-08-04-R9-pr78-review-analysis-binding.md:38-41,50-56 は対象・担当者・Runner・期限・基準snapshotの検証と副作用なしの拒否を要求し、spec/implementation-tasks/08-maps/tickets/AWOP-08-04-R19-pr78-analysis-binding-review-lifecycle.md:32-36,45-49 はACTIVE期限とCLAIMED後の境界を区別する。
- 報告（未検証）: tests/unit/awop-08-04-analysis-binding-mapping-guard.test.ts:21 — U: valid active and claimed rows。凍結、null正規化、capabilities、Dateコピー、claimed状態を直接検査するが、内部mapperの出力各項目について公開境界上の必要性または同一の代替検知は未確認。
- 報告（未検証）: tests/unit/awop-08-04-analysis-binding-mapping-guard.test.ts:37 — U: identity/type/baseline/identifier mismatches。nullと複数不正行が通常Errorで拒否されることを検査するが、個々の内部永続化不変条件について公開契約上の唯一性や代替を確認できない。ループ値: projectId=other; analysisBindingId/repositoryId/repositoryRunnerBindingId/taskId/runnerId/analystUserId/baseCommitSha=1またはbad id; analysisMode=OTHER; baseMapRootVersion=文字列0/-1/1.5; baseMapVersionIdとbaseSourceDigest=undefined/bad id/それぞれmap-aまたはdigest-a; version=-1/1.5/文字列0; capabilities=空配列または逆順。これらは1登録内の反復。
- 報告（未検証）: tests/unit/awop-08-04-analysis-binding-mapping-guard.test.ts:52 — U: dates/status/claimed state。日付5例のエラーコード、期限同値、ACTIVEのclaimedAt、CLAIMEDのnull、無効statusの拒否とEXPIREDの受理を検査。値: issuedAt=文字列、expiresAt=Invalid Date、claimedAt=undefined、createdAt/updatedAt=null; expiresAt=issued、claimedAt=issued、status=CLAIMEDかつclaimedAt=null、status=INVALID。mapper単独での必要性・代替は未確定。
- 報告（未検証）: tests/unit/awop-08-04-analysis-binding-snapshot-guard.test.ts:46 — U: null/present taskとmap versionの結果、draft取得、各DB mock読取順を検査。順序assertionは内部詳細だが、結果assertionも含むため全体をCとは断定しない。
- 報告（未検証）: tests/unit/awop-08-04-analysis-binding-snapshot-guard.test.ts:59 — A: 対象や認可状態の不一致はissue側STATE_CONFLICT、draft側INVARIANT_VIOLATION、書込みなし。さらにMap差分をVERSION_CONFLICT、versionNumber不正を不変条件違反として検査。反復パラメータは repository.repositoryId=other、task.taskKind=OTHER、taskRepository.repositoryId=other、runner.status=REVOKED、runnerBinding.status=INACTIVE、repositoryRunnerBinding.status=DENIED、membership.leftAt=now、mapRoot.versionNumber=-1。
- 報告（未検証）: tests/unit/awop-08-04-analysis-binding-snapshot-guard.test.ts:76 — A: REVOKEDまたはexpiresAt=nowのdraft/delegation拒否、別actor拒否と正常claimを検査。mock呼出順のassertionも含むが主要価値は失効・担当者境界。
- 報告（未検証）: tests/unit/awop-08-04-analysis-binding-snapshot-guard.test.ts:89 — A: retryFirst=false/trueの2順序でclaim後の条件付きinvalid­ationと再claim拒否またはIN_FLIGHTを検査。これは状態を持つmockでの逐次順序テストであり、実DBの並行実行・transaction原子性を証明しない。
- 報告（未検証）: tests/unit/awop-08-04-analysis-binding-snapshot-guard.test.ts:117 — A: Map versionの各フィールドとsnapshotの不一致拒否・書込みなし。issue側の反復: projectId=other、mapVersionId=空、repositoryId=other、mapKind=OTHER、status=RETIRED、baseCommitSha=other、sourceDigest=空、versionNumber=-1/1。draft側: projectId/mapVersionId/repositoryId/baseCommitSha/sourceDigest=other、mapKind=OTHER、status=RETIRED、versionNumber=1。異なる入力境界・エラー分類があるため:59とBにしない。
- 報告（未検証）: tests/unit/awop-08-04-analysis-binding-store-guard.test.ts:52 — A: 偽造codeをretryせずUNAVAILABLE、本物のPrisma P2034/P2002を3回試行してそれぞれVERSION_CONFLICT/STATE_CONFLICTに変換する回復・障害分類。5パラメータは plain {code:P2034}、nested meta P2002、Errorに偽P2002、Prisma既知エラーP2034、同P2002。
- 報告（未検証）: tests/unit/awop-08-04-analysis-binding-store-guard.test.ts:69 — U: clockとbindingIdFactoryの各例外が本物のPrisma型でもDB競合と誤認されずUNAVAILABLE、書込みなし。障害分類として有益だが、注入factoryの故障と本番境界の重要性・代替検知は未確認。
- 報告（未検証）: tests/unit/awop-08-04-analysis-binding-store-guard.test.ts:79 — A: CLAIMED bindingの再発行で対象不一致を拒否し書込みせず、同一対象は既存IDを返す冪等性。反復対象はrepositoryId、repositoryRunnerBindingId、taskId、runnerId、analystUserIdの各不一致。
- 報告（未検証）: tests/unit/awop-08-04-analysis-binding-store-guard.test.ts:91 — U: 保存済みversion=-1をUNAVAILABLEで拒否し書込みなし。fail-closedは有用だが、故障した内部保存行を直接mockした単独例の独自性は未確認。
- 報告（未検証）: tests/unit/awop-08-04-analysis-binding-store-guard.test.ts:97 — A: ACTIVE binding再発行で古いcommit snapshotを拒否し、現行snapshotなら既存bindingを返し、両者で書込みなし。
- 報告（未検証）: tests/unit/awop-08-04-analysis-binding-store-guard.test.ts:107 — A: FAILED報告による失効前にmissing row、phase=RESOLVING、別project/repository/analysisBinding/runner、generation=1nまたは欠落を拒否し書込みなし。正常例はupdate要求の件数、where.status=ACTIVE、data.status=REVOKED、FAILED保存を検査。ただしfixture行はCLAIMEDでupdateManyは常にcount=1を返すため、実際にその行が更新されることやDB条件・原子性は検証しない。
- 報告（未検証）: B/Eを採用するには同一入力境界・観測結果・検出故障の具体的な代替テストが必要だが、静的に確証したものはない。CやFも重要なassertionを含む宣言単位で除去可能と判断できず採用しない。開始時提供のHEADは926772fで指定baselineと整合するが、gitコマンドを実行していないため現時点の完全なHEADや差分は独立検証していない。

## Follow-up

- なし
