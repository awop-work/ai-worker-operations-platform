# test-audit-control-plane-batch-135 実行Summary

- Task: test-audit-control-plane-batch-135
- Worker: slot-1
- Attempt: 47630143-536d-4623-9a3d-d1bc7cec70ef
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-20T01:52:09.213Z

## 実行結果

静的調査で対象4ファイルの18個のtest宣言・18個の登録ケースを確認した。暫定分類はA=17、U=1、B/C/D/E/F=0。ループ内の入力は別のnode:test登録ではなく、同一ケース内の反復である。Aは要件上重要な検出を示すが、全テスト群との一意性の完全照合は未完了のため暫定。実行・変更は行っていない。

## 変更Path

- なし

## 検証

- 静的なファイル閲覧・検索のみ: 18宣言・18登録ケースを確認。テスト実行なし。分類は静的証拠に基づく暫定結果。

## Findings

- 報告（未検証）: 実行条件: .github/workflows/ci.yml:18-39 のPRおよび手動実行のcheckは RUN_DATABASE_INTEGRATION=0 で npm run check を実行。package.json:43-45,51-53 と tsconfig.control-plane-tests.json:69 は4ファイルのcompileと通常テストの入口を示す。scripts/quality/run-compiled-tests.ts:44-60,81-86,98-125 はcompiled .test.jsの探索とDB gate除外を示し、.github内に対象4ファイルのgate指定は見つからなかった。実際のCI通過・実行は未確認。実行されることと回帰検出価値は別の軸であり、重なり得る。
- 報告（未検証）: tests/unit/awop-09-05-c1-i1-dashboard-integration-confirmation-read.test.ts:119 — A: Dashboard readから候補、snapshot、evidenceを投影し、read modelとroute serializationの双方でcommitContent/remoteContent非公開を検査する。I1 ticket:48-52のsafe metadata境界。
- 報告（未検証）: tests/unit/awop-09-05-c1-i1-dashboard-integration-confirmation-read.test.ts:148 — A: 1登録ケース内の16入力: source OTHER、outcome WAITING、snapshot/project/task/repository/branch不一致、remote commit不正、integrated commit不正、method REBASEはいずれも拒否；MERGE、CHERRY_PICKは受理；PR URL省略は受理、nullとHTTPは拒否、HTTPSは受理。各evidence IDの有無を確認し、偽の相関情報や不正な公開URLを検出する。反復は失敗時に後続が実行されない。
- 報告（未検証）: tests/unit/awop-09-05-c1-i1-dashboard-integration-confirmation.test.ts:42 — U: serializerへ候補と候補IDを入力し、5反復（candidate/undefined/undefined=受理、null/null/[]=受理、false/null/[]=拒否、candidate/false/[]=拒否、null/null/[false]=拒否）で結果と導出IDを検査。一方ProxyのgetOwnPropertyDescriptor順序も固定しておりprivate実装依存が混在する。機能境界部分の他テストとの同一性未確認のためCまたはAに決めない。
- 報告（未検証）: tests/unit/awop-09-05-c1-i1-dashboard-integration-confirmation.test.ts:71 — A: envelope形式のserializerがcandidate、safe snapshot/evidence、versionを返し、evidenceの生contentを除外する公開契約を検査。read.test.ts:119も非公開を確認するが別入力・直接serializerの境界でありBと断定できない。
- 報告（未検証）: tests/unit/awop-09-05-c1-i2-integration-confirmation-lifecycle-writer.test.ts:186 — A: production composition readがserver-owned task version、WAITING、candidate、snapshotと未確定evidenceを返すことを検査。I2 ticket:28-30。
- 報告（未検証）: tests/unit/awop-09-05-c1-i2-integration-confirmation-lifecycle-writer.test.ts:204 — A: HUMAN_GATEによるWAITINGをIntegration Confirmationとして返さないことを検査し、操作対象の誤認を防ぐ。
- 報告（未検証）: tests/unit/awop-09-05-c1-i2-integration-confirmation-lifecycle-writer.test.ts:225 — A: persistence surfaceが揃ったcompositionでconfirmがSerializable transactionに到達し、注入失敗をUNAVAILABLEに変換することを確認。実DBの成功・transaction原子性そのものは検証しない。
- 報告（未検証）: tests/unit/awop-09-05-c1-i2-integration-confirmation-lifecycle-writer.test.ts:249 — A: 古いversionおよび別candidateに対し、それぞれversion conflict、candidate mismatchを返す。writer不在の条件下で入力を先に拒否する。
- 報告（未検証）: tests/unit/awop-09-05-c1-i3-implementation-fact-lifecycle-port.test.ts:370 — A: 1ケース内の9反復はschemaVersion=2、outcome=REJECTED、taskState=DONE、integrationConfirmed=false、doneConditionsRechecked=false、reconfirmationRequired=true、nextAction=INVALID、confirmation=null、evidence=null。各invalid入力を理由code/field付きで拒否し、更新・audit・historyがないことを確認。
- 報告（未検証）: tests/unit/awop-09-05-c1-i3-implementation-fact-lifecycle-port.test.ts:398 — A: finalizer未完了のconfirmationがWAITINGからREVIEWになり、version、既存条件、auditとstate historyを保つことを検査。
- 報告（未検証）: tests/unit/awop-09-05-c1-i3-implementation-fact-lifecycle-port.test.ts:421 — A: 1ケース内の6反復はverifierPassed、evaluatorPassed、verifiedChangeMatchesCommit、verifiedChangeMatchesRemote、finalizerCompleted、noUnresolvedHumanGateをそれぞれfalseとし、REVIEW維持と他factを検査。
- 報告（未検証）: tests/unit/awop-09-05-c1-i3-implementation-fact-lifecycle-port.test.ts:436 — A: 1ケース内の2反復WAITING/REVIEWから全条件成立時にDONE、完了時刻、状態履歴、監査、各期待versionを検査。baselineMapUpdated=falseも含む。
- 報告（未検証）: tests/unit/awop-09-05-c1-i3-implementation-fact-lifecycle-port.test.ts:460 — A: 同一ケース内でforeign project、非IMPLEMENT、別assignee、RUNNING、stale version、OFFLINE、別execution、別candidate、別evidence、確認済み重複の10拒否を個別storeで検査。assigneeとstale/offlineは無更新も検査。error identity/freezeは付随する内部的アサーション。
- 報告（未検証）: tests/unit/awop-09-05-c1-i3-implementation-fact-lifecycle-port.test.ts:539 — A: fact writerのassignee拒否がWeb境界でACCESS_DENIEDとactorUserId fieldに変換され無更新となることを検査。:460はrepository直接境界なので同一ではない。
- 報告（未検証）: tests/unit/awop-09-05-c1-i3-implementation-fact-lifecycle-port.test.ts:551 — A: browser側のdoneEligible改ざんをconfirmation mismatchとして拒否し、versionとintegrationConfirmedを維持する。
- 報告（未検証）: tests/unit/awop-09-05-c1-i3-implementation-fact-lifecycle-port.test.ts:565 — A: audit失敗とstate history失敗の2経路でpersistence errorとfake transaction rollback後のfact/state/historyを確認。ただしrollback自体はtests/unit/awop-09-05-c1-i3-implementation-fact-lifecycle-port.test.ts:327-347のfake runnerが実装しており、実DBのatomicity証明ではない。
- 報告（未検証）: tests/unit/awop-09-05-c1-i3-implementation-fact-lifecycle-port.test.ts:588 — A: 同一versionの2並行persistで成功1、version conflict 1、最終versionを確認。fake store上のoptimistic競合であり実DB隔離の証明ではない。
- 報告（未検証）: tests/unit/awop-09-05-c1-i3-implementation-fact-lifecycle-port.test.ts:626 — A: OPEN Human Gate時のDONE拒否と無更新、gate解消後のDONEを検査する回復フロー。
- 報告（未検証）: 比較上の注意: tests/integration/awop-09-05-c1-i3-implementation-fact-lifecycle-port.test.ts:346,382,452,501には実PrismaのREVIEW、DONE、rollback、競合テストがあるが、mock repository直呼びとの入力境界・観測事項・故障注入が一致するか未照合でありB/E根拠にはしない。実DB境界をunitで代替できると推定しない。
- 報告（未検証）: 要件根拠: spec側 implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-05-C1-I1-dashboard-integration-confirmation-contract.md:48-54、AWOP-09-05-C1-I2-integration-confirmation-lifecycle-writer.md:40-45、AWOP-09-05-C1-I3-implementation-fact-lifecycle-port.md:40-46。これらは安全な投影、server-owned検証、理由付き拒否、lifecycleと競合を要求する。
- 報告（未検証）: baseline 926772ffe2e8b13644de942190671860012db6c7 は依頼で指定されたもの。提供された開始時git statusは短縮hash 926772fを示すが、完全なHEADや調査中の変更は独立に検証していない。

## Follow-up

- Aの厳密な一意性について、同一入力境界・観測結果・故障を持つ代替ケースを対象外テスト群と照合する。特にserializer反復の機能アサーションとProxy順序の分離を検討する。
- 実際のCI実行結果、対象snapshotの完全HEAD、動的gate除外の全経路を別途検証する。
