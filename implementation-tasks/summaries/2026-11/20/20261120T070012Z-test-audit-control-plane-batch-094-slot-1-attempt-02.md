# test-audit-control-plane-batch-094 実行Summary

- Task: test-audit-control-plane-batch-094
- Worker: slot-1
- Attempt: 22287f2b-4b57-4c46-abb1-7ab287953a06
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T07:00:12.532Z

## 実行結果

静的監査: テスト宣言17箇所、登録される実行時ケース36件。主分類はA 29件、U 7件、B/C/D/E/F各0件。実行はしていない。Aは対象境界と異なる障害を検出する重要なケースとして分類し、調査で同一境界・同一結果・同一障害を検出する安定した代替は確認できなかったという範囲の判断であり、全リポジトリに代替が存在しない証明ではない。

## 変更Path

- なし

## 検証

- 静的読取りのみ（テスト実行禁止）: 両対象ファイル、CI/コンパイル/発見・除外経路、関連要件を確認。開始時の提示git statusはbaseline 926772fに一致するが、現在のHEADを独立に検証していない。

## Findings

- 報告（未検証）: 実行経路と価値は別軸。両ファイルは tsconfig.control-plane-tests.json:69 でコンパイル対象、package.json:43-45,51-53 と .github/workflows/ci.yml:18-39 により通常CIの check が実行対象にする。scripts/quality/run-compiled-tests.ts:44-60,71-85,119-125 はコンパイル済みテストを発見して起動し、scripts/quality/database-gate-test-paths.ts:11-13,126-153 の除外は integration パスに限定される。両ファイルにskipや環境条件はない。ただしCI成功・実行実績は未確認。Dと価値分類は重なり得るが、本件ではDの根拠なし。
- 報告（未検証）: 要件根拠: requirements/04-workflow.md:180,192,206-251 はFinalizerの順序、再開時照合、Remote統合、Human Gate、およびDraft PR後のREVIEW維持を定める。requirements/07-conflict-and-gates.md:280-311 はHuman Gateの待機・未解決維持を定める。以下の tests/ パスはcontrol-plane、requirements/ はspecを指す。
- 報告（未検証）: tests/unit/awop-04-13-review-integration-observation.test.ts:84 A — accepted Commit/Pushからの観測を2回呼び、outbox 1件、fact 1件、未統合のDONE条件、COMMIT対象、digest、REVIEW維持を検査。再実行時の冪等性と重要フロー。fixtureのtransactionはmockであり、実DB競合や再起動自体は実行しない。
- 報告（未検証）: tests/unit/awop-04-13-review-integration-observation.test.ts:108 A — Draft PR設定時、未受理状態では発行せず、受理後はPR番号13のPULL_REQUEST対象を作りREVIEWを維持。
- 報告（未検証）: tests/unit/awop-04-13-review-integration-observation.test.ts:121-149 — 1宣言から20件登録。各ケースの共通観測はコマンド0件かつfact書込み0件。各パラメータと分類:
- 報告（未検証）: 同:122/143 A unaccepted Git result — PushがCLAIMED。
- 報告（未検証）: 同:123/143 A unresolved human gate — Task waitingInfoがHUMAN_GATE。
- 報告（未検証）: 同:124/143 A inactive snapshot — SnapshotがINVALIDATED。
- 報告（未検証）: 同:125/143 A wrong Task kind — EXPLORE。
- 報告（未検証）: 同:126/143 A inactive Execution — ExecutionがCOMPLETED。
- 報告（未検証）: 同:127/143 A different Execution Runner — ExecutionのRunner不一致。
- 報告（未検証）: 同:128/143 A different Execution Session — ExecutionのSession不一致。
- 報告（未検証）: 同:129/143 A different Execution generation — Executionの世代不一致。
- 報告（未検証）: 同:130/143 A changed Assignee — Task担当者が変更済み。
- 報告（未検証）: 同:131/143 A different Task — 受理Git行のTask不一致。
- 報告（未検証）: 同:132/143 A different Execution — 受理Git行のExecution不一致。
- 報告（未検証）: 同:133/143 A different Snapshot — 受理Git行のSnapshot不一致。
- 報告（未検証）: 同:134/143 A different generation — 受理Git行の世代不一致。
- 報告（未検証）: 同:135/143 A restored server — 現在のRestore Generationが増加。
- 報告（未検証）: 同:136/143 A stale Execution — Execution versionが増加。
- 報告（未検証）: 同:137/143 A different Runner — Push行のRunner不一致。
- 報告（未検証）: 同:138/143 A different Session — Push行のSession不一致。
- 報告（未検証）: 同:139/143 A different contract — ExecutionのContract Version不一致。
- 報告（未検証）: 同:140/143 A WAITING manual path — TaskがWAITING。
- 報告（未検証）: 同:141/143 A tampered result digest — Push結果digest不一致。
- 報告（未検証）: tests/unit/awop-04-13-review-integration-observation.test.ts:152 A — 正しいdigestに更新したSAFE_STOPPED Push結果から観測を発行せず、REVIEWを維持。
- 報告（未検証）: tests/unit/awop-04-13-review-integration-observation.test.ts:169 A — 整合するcommand/result/digestを持つ別CommitのPushを対象に使わない。
- 報告（未検証）: tests/unit/awop-04-13-review-integration-observation.test.ts:185 A — OPEN Human Gateでfactと観測を両方止め、閉じた後に各1件を作成。waitingInfoの検査とは別のGate読取り境界。
- 報告（未検証）: tests/unit/awop-04-task-state-repository-guards.test.ts:16 U — 1実行時ケース内の6反復: P2034、40001、40P01、P2010/meta 40001、P2010/meta 40P01、deadlockをcauseに持つError。caller-owned transactionで同一例外を1回で伝播することを検査。競合処理は重要だが各コードと例外識別の独自性・契約範囲を未確定。
- 報告（未検証）: 同:29 U — standalone resumeでP2034を3つの新transactionで試行後、公開されるpersistence errorに変換。復旧価値はあるが固定回数と同一障害の代替検査を未確認。
- 報告（未検証）: 同:43 U — 1ケース内でP2002と通常Errorを反復し、bound resumeがretryせずpersistence errorに変換。必須の外部契約か、より適切な代替があるか未確定。
- 報告（未検証）: 同:53 U — custom transactionRunnerでもP2034を3回試しpersistence errorにする。caller-owned区別の価値と固定retry回数の必要性を未確定。
- 報告（未検証）: 同:63 U — 1ケース内で3フィールド executionId/actorUserId/conflictDecisionId × 10値 undefined、空、空白、先頭空白、内部空白、改行、スラッシュ、バックスラッシュ、513文字、数値を検査。さらにconflictDecisionId null拒否、executionId nullのtransaction到達、各512文字と通常入力の到達を確認。入力境界は有意だが、この内部repositoryの各識別子境界が独自の公開契約か未確認。
- 報告（未検証）: 同:90 U — executionId accessorを実行せず拒否し、それ以前のproperty descriptor取得順を検査。getter非実行の境界と内部走査順の詳細が混在し、独自性が不明。
- 報告（未検証）: 同:108 A — 1ケース内の6入力: Taskなし、foreign project、foreign task、DONE、version -1、version 0.5。restore時にエラーとTask/Execution無書込みを検査。復旧時のscope・状態・version安全性。mockであり実DB原子性は検証しない。
- 報告（未検証）: 同:121 A — 1ケース内の7入力: assignee null/変更、actor変更、previousExecutionId変更、waiting reason/action変更、nextOperator変更、releaseCondition変更。resume拒否コードと無書込みを検査。担当者・古い実行・解除条件の境界。
- 報告（未検証）: 同:148 U — native Error prototype/message/cause、凍結metadata、コピーしたErrorからmetadataを再取得できないことを検査。metadata識別の外部利用価値とprototypeなど内部詳細が混在し、代替や契約根拠は未確定。
- 報告（未検証）: 同:163 A — DEPENDENCYに別reasonのWAIT_FOR_TURNを与えreleaseAction拒否、revoked Proxyの拒否、parse時TypeErrorを検査。待機解除条件の不正組合せを防ぐ。
- 報告（未検証）: 同:175 A — 1ケース内の14サンプル: Taskなし、DONE、foreign project、foreign task、taskKind null、version -1/0.5、Executionなし、foreign task、RUNNING、INVALIDATEDで世代0/null/1、WAITING正常。null/error/target、project/task query、読取り順と無書込みを検査。復旧世代・待機再開対象のscopeと状態を守るが、一部の読取り順assertionは実装詳細。
- 報告（未検証）: B/Eは同一入力境界・観測結果・障害を検出する特定の安定代替を確認できず付与しない。Fも互換性や動的参照を含む廃止・到達不能の証拠なし。内部ループの反復は別のnode:test登録ではなく、途中失敗時は残りが実行されない。

## Follow-up

- なし
