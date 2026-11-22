# test-audit-control-plane-batch-016 実行Summary

- Task: test-audit-control-plane-batch-016
- Worker: slot-1
- Attempt: e4b531f7-e9d9-44c4-aee1-560f204f1625
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T15:12:29.361Z

## 実行結果

静的調査: 4ファイルに17宣言・17登録ケース。主分類 A=4、D=12、U=1、B=C=E=F=0。ループはテスト本体内の複数入力であり、追加の登録ケースではない。DはCI実行上の分類であり、対象の検出価値が低いという意味ではない。指定baselineは提供情報であり、現在のHEADを独立に検証する手段は使用していない。

## 変更Path

- なし

## 検証

- 静的なファイル閲覧・検索のみ: テスト、ビルド、外部接続は未実施。CI実行結果およびHEADは未検証。

## Findings

- 報告（未検証）: 実行経路: package.json:43-45,51-53 の通常 check はコンパイル済みテストを収集しDBゲート対象を除外する。scripts/quality/database-gate-test-paths.ts:4-9,109-123,141-153 と .github/actions/run-workflow-database-gates/action.yml:64-73 により awop-04-12 の2ファイルは通常checkから除外され、.github/workflows/ci.yml:158-195 の workflow_dispatch のworkflow DBゲートでは登録される。実行actionは .github/actions/run-database-gate/action.yml:31-44 でopt-inする。PRのcritical gate一覧には当該2ファイルはない。
- 報告（未検証）: 実行経路: awop-04-13-assigned-self-receipt と checkpoint-receipt は tsconfig.control-plane-tests.json:38-160 の直接includeにも他のbuild対象 tsconfig.repository-maintenance.json:28-37、tsconfig.repository-remaining.json:33-105 にもなく、参照文字列検索でも登録なし。ci.yml および3つのDBゲートactionにも登録なし。従って現行CIに実行入口が見当たらず、その12ケースはD。ただしTSの動的importや生成物の残留など実行環境の独立検証はしていない。個別実行なら enabled と専用DBで実行可能であり、コード自体が到達不能という意味ではない。
- 報告（未検証）: tests/integration/awop-04-12/finalizer-restart-snapshot-faults.test.ts:719 — A: outbox PENDING→SENT、UNKNOWN result保存、別Prisma clientからACKNOWLEDGEDとresult/payload復元、再構築したcommandのinspectionでAPPLIED、commit試行1回を確認。実DB永続化を使うが実プロセス再起動・実Runnerは再現しない。DB opt-in時のみ。
- 報告（未検証）: tests/integration/awop-04-12/finalizer-restart-snapshot-faults.test.ts:865 — A: Commit/Push/Draft PRのUNKNOWNをWAITINGとし、再送禁止フラグと検査結果APPLIEDを検証。実Runnerやremoteの副作用を検証するものではなくmock inspectionの範囲。
- 報告（未検証）: tests/integration/awop-04-12/finalizer-restart-snapshot-faults.test.ts:932 — A: remote head更新時WAITING/no retry、および別snapshot IDでWAITING/no retryを確認する2つの異なる障害。remote自体はmock。
- 報告（未検証）: tests/integration/awop-04-12/finalizer-restart-snapshot-faults.test.ts:958 — A: Code=currentContentIdentifier変更、Contract=contentDigest変更、Verified Impact=taskImpactId変更の3入力を同一ケース内で反復し、各理由、外部書込み禁止、command factory未呼出しを確認。3件の登録ではない。requirements/04-workflow.md:176,190 の検証一致・外部書込み制限に対応。
- 報告（未検証）: tests/integration/awop-04-12/stale-duplicate-workflow-faults.test.ts:460 — U: protocol関数が重複・逆順を拒否し正常順を受理、手書きSQLの重複ID挿入が失敗して1行残り、旧generationを別途検証する。拒否イベントを実際のDB取込口へ渡しておらず、タイトルにある拒否前後のDB状態連動は実証しない。DB opt-inなしではt.skip。価値と代替の同等性は未確定でありD/B/Eと断定しない。
- 報告（未検証）: tests/integration/awop-04-13-assigned-self-receipt.test.ts:86 — D（価値A候補）: Admin割当はFIFO/decision維持かつ実行なし、stale version拒否、自分のHTTP受領ACCEPTEDと再送DUPLICATE、execution/outbox各1を確認。
- 報告（未検証）: tests/integration/awop-04-13-assigned-self-receipt.test.ts:130 — D（価値A候補）: 他queue entryのrevision 10から対象version 11へ再検証しFIFO sequence 1を維持、受領成功を確認。
- 報告（未検証）: tests/integration/awop-04-13-assigned-self-receipt.test.ts:147 — D（価値A候補）: map version変更後、割当でstale conflict decisionを勝手に更新せず、受領拒否時にtask version/audit/実行資源が変わらないことを確認。
- 報告（未検証）: tests/integration/awop-04-13-assigned-self-receipt.test.ts:162 — D（価値A候補）: 2件の並行admin割当と2件の並行self receiptで少なくとも一件成功し、task version 8、executionとactive claim各1を確認。Promise.allの[1,2]は登録ケース生成ではない。
- 報告（未検証）: tests/integration/awop-04-13-assigned-self-receipt.test.ts:174 — D（価値A候補）: 不正audit actorの失敗で割当、queue、decisionおよび実行資源をrollbackすることを確認。
- 報告（未検証）: tests/integration/awop-04-13-checkpoint-receipt.test.ts:144 — D（価値A候補）: 初回保存、同一内容の冪等再送、checkpointDigest/worktreeStateDigestの各変更によるCONFLICT、verified metadataと証拠1件を確認。2入力は1ケース内のループ。
- 報告（未検証）: tests/integration/awop-04-13-checkpoint-receipt.test.ts:163 — D（価値A候補）: [1,2] の同時取引で両者SAVED、metadataとevidenceが各1。2件の登録ではない。
- 報告（未検証）: tests/integration/awop-04-13-checkpoint-receipt.test.ts:172 — D（価値A候補）: 呼出側transactionの例外でmetadataとevidence双方がrollback。
- 報告（未検証）: tests/integration/awop-04-13-checkpoint-receipt.test.ts:184 — D（価値A候補）: 未知のcompleted command/operationでUNCONFIRMED、metadata/evidenceなし。タイトルはforeignも言及するが独立した既存の他者operationは試していない。
- 報告（未検証）: tests/integration/awop-04-13-checkpoint-receipt.test.ts:193 — D（価値A候補）: Viewer、承認取消、repository base branch driftを順に独立回復しながら試し、各UNCONFIRMED、metadataなしを確認。
- 報告（未検証）: tests/integration/awop-04-13-checkpoint-receipt.test.ts:219 — D（価値A候補）: 1ケース内でforeign project、foreign session、generation 1、foreign branch、completedOperation null、foreign stop operationの6入力を反復しUNCONFIRMED、更にweak stop proofを試しmetadata/evidenceなし。7登録ケースではない。
- 報告（未検証）: tests/integration/awop-04-13-checkpoint-receipt.test.ts:241 — D（価値A候補）: 初回保存後にViewerへ権限失効でUNCONFIRMED、権限復帰後にevidence digest改変でCONFLICT、metadata維持・evidence1件を確認。
- 報告（未検証）: 代替試験の境界・入力・期待値の完全一致は確認できずB/Eは付与しない。Aは対象内で保持すべき重要な契約・障害検出という暫定判断で、リポジトリ全体での唯一性を証明するものではない。Dの12件はCI未登録と検出価値が重複するため削除推奨ではない。

## Follow-up

- awop-04-13 の12ケースについてCI登録と必要なDBゲート運用を調整するか検討する。実行入口を追加する前に個別ケースの動作と所要時間を専用DBで検証する。
- stale-duplicateケースは実際のResult/Event取込境界に拒否入力を与え、DB無変更を検出できる別テストの有無を比較してから分類を確定する。
