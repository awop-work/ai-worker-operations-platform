# test-audit-control-plane-batch-048 実行Summary

- Task: test-audit-control-plane-batch-048
- Worker: slot-3
- Attempt: 07e98cc4-e6c4-4a1f-a341-8773e20023b8
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T19:38:08.808Z

## 実行結果

静的調査でテスト宣言16件、登録されるランタイムケース16件を確認。主分類はA 15、U 1、B/C/D/E/Fは各0。ループ内の検証は独立したnode:testケースではない。実行状態と検出価値は別軸で、通常CIではDBテストが除外・スキップ対象でも、PRの専用DBゲートに実行入口がある。テスト実行はしていない。

## 変更Path

- なし

## 検証

- 静的読取: 対象2ファイル、package.json、CI workflowとDB gate action、該当要件およびavailability unit test: 完了。テスト・CI・DBは実行せず、実行結果は未確認。

## Findings

- 報告（未検証）: 前提・根拠: requirements/05-local-runner.md:44-48,56-62 はcredential失効、初期設定・手動停止・復旧・Cancel整理を規定。requirements/07-conflict-and-gates.md:362 も整理完了前のAVAILABLE禁止を規定。個々のAは確認した境界・故障に対する判断であり、全リポジトリに同等テストが存在しないことの完全な証明ではない。
- 報告（未検証）: CI: .github/workflows/ci.yml:33-39 の通常checkはRUN_DATABASE_INTEGRATION=0、package.json:45,52 はDB gate除外付きのregular実行。一方PR専用のcritical_database_gatesはcheck成功後、両対象を明示指定（.github/workflows/ci.yml:41-79）。.github/actions/run-database-gate/action.yml:31-35,70-88はフラグ1で実行・TAP検証し、setup-database-integration/action.yml:90-145は専用DB設定とmigrationを確認する。workflow_dispatchではこのPR専用gateは実行されない。実行履歴や成功は未確認、Dと断定しない。
- 報告（未検証）: tests/integration/runner-availability.test.ts:115 — A: DBのUNCONFIGURED default・非null、初期OFFLINE/SETUP_REQUIREDと未設定RESUME 409、setup後PAUSED、current-session reconcileでAVAILABLE、setup/reconcileリプレイの収束、およびroute no-storeを一連で検出。
- 報告（未検証）: tests/integration/runner-availability.test.ts:139 — A: 実DBのPAUSED読み取りでcurrent-generation sessionの時刻・状態条件、reason/intent保持、runner/session無変更を検査。3 intent×9 session条件=27反復だが登録ケースは1。intent/reasonは ENABLED/NOT_READY、MANUALLY_PAUSED/MANUAL_PAUSE、UNCONFIGURED/SETUP_REQUIRED。session条件は now、29,999ms前、30,000ms前、30,001ms前、未来1ms、旧generation、OFFLINE、CLOSED、missing。unitの tests/unit/runner-availability.test.ts:18 は同じ意図をmock queryで扱うが、実DBの境界値・session行・無変更を同一境界で保証しない。
- 報告（未検証）: tests/integration/runner-availability.test.ts:184 — A: 手動停止がサービス再作成・setup再送・repository追加・再接続を越えて残り、RESUME後もreconcileまでNOT_READYである復旧フローを検出。
- 報告（未検証）: tests/integration/runner-availability.test.ts:210 — A: 外部ownerのread/change 404、stale version 409、旧generation・missing session・heartbeat 30秒境界・旧session拒否を同時に検出。
- 報告（未検証）: tests/integration/runner-availability.test.ts:227 — A: revoke後のsetup/reconcile 403とPAUSED維持、runner revoke後401/404、credential期限切れ・revoke後401を検出。1登録内で5 mutationを反復: repositoryRunnerBinding revoke、runnerBinding revoke、repository disable、membership LEFT、TASK_EXECUTE permission削除。さらにrunner revoke、credential expiry、credential revokeの独立検証が続く。
- 報告（未検証）: tests/integration/runner-availability.test.ts:254 — A: 同一versionのRESUME競合で成功1件・409を検出し、PAUSE後reconcileが手動停止を保つことを確認。ただし最初の競合はPromise.allSettledの結果を検査せず、停止未成立時に再実行するため、タイトルの『競合中にmanual intentを失わない』こと自体は証明しない。スケジュール強制もない。
- 報告（未検証）: tests/integration/runner-availability.test.ts:268 — A: removalとdevice reconcileを並行実行した後、以後のreconcile 401とDBのREVOKEDを検出。両操作の実際の重なりはbarrierで強制されず、device側の成功/失敗は検証されない。
- 報告（未検証）: tests/integration/runner-availability.test.ts:508 — A: PAUSE先行ならClaim/Lease/Reservation/Execution/Outboxが全0、Claim側のbarrier到達後にPAUSEなら各1とSTARTING executionを保持し最終的にmanual pauseとなる、実DBの受領原子性・順序を検出。後者はPAUSE開始後のDB lock待ちを直接観測していない。
- 報告（未検証）: tests/integration/runner-availability.test.ts:543 — A: Cancel済みtaskを持つexecutionでRESUME後のRECONCILEがPAUSED/NOT_READYに留まることを実DBで検出。整理完了後の解除や全段階はこのケースでは検証しない。
- 報告（未検証）: tests/integration/runner-availability.test.ts:566 — U: 10回の同時readが成功しversionを維持、runner行を変更しないことを実DBで検出。tests/unit/runner-availability.test.ts:18 は単発readの無書込をmockで確認するが、実DB同時性・競合の同一故障を検出しない。重要な独自保証か削減可能な重複かを判定する証拠は不足。
- 報告（未検証）: tests/integration/runner-availability.test.ts:575 — A: heartbeat更新をbarrierで止めreconcileを挟み、実DBのP2034後にheartbeatがACCEPTEDとなり時刻が保存される復旧を検出。P2034の観測も要求しており競合を起こせなければ失敗する。
- 報告（未検証）: tests/integration/runner-registration-removal.test.ts:114 — A: 実cookie session DELETEのanonymous 401、origin/CSRF 403、他owner・missing 404と変更なし、並行削除の204、全project binding/credential/session失効、他owner不変、settingsから非表示、旧credentialの認証・接続不可を検出。fixtureは2 project、応答・bindingのループは追加の登録ケースではない。
- 報告（未検証）: tests/integration/runner-registration-removal.test.ts:162 — A: repositoryRunnerBinding.updateManyの注入失敗でrunner、credential、session、bindingの実DB snapshotがrollbackされることを検出。最後のverifyRequestは戻り値をassertしておらず、認証継続を検証したとは言えない。
- 報告（未検証）: tests/integration/runner-registration-removal.test.ts:174 — A: credential issuanceのtransactionをbarrierで保持し、removal後に発行済みcredential全失効・利用不可、削除済みidentityへの再発行拒否を検出。removalが待機したこと自体は直接assertしていない。
- 報告（未検証）: tests/integration/runner-registration-removal.test.ts:196 — A: connectSessionとremovalの並行後、REVOKED・全session CLOSED・principal/credential無効を検出。両者が実際に競合したかはbarrierで保証しない。
- 報告（未検証）: tests/integration/runner-registration-removal.test.ts:213 — A: pairing再認証とremovalの並行後、旧identityの失効・再認証拒否と、fresh registrationが新IDを得ることを検出。競合の実際の重なりは保証しない。
- 報告（未検証）: ケース数の補足: どちらの対象ファイルにもループ内でtest()を登録する箇所はなく、availability 11宣言=11ケース、registration-removal 5宣言=5ケース。fixture作成、複数assert、Promise.all、通常のfor反復は個別の登録ケースではない。入力配列以外の反復は availability:566 の10 read、registration-removal:74 の2 projects、:114 の2 DELETE応答と各binding。
- 報告（未検証）: 基準commit 926772ffe2e8b13644de942190671860012db6c7 は依頼で指定されたもの。提供された開始時git statusは短縮ID 926772fを示すが、現在のHEAD・差分はコマンド実行不可のため独立確認していない。後続変更を示す証拠は今回見ていない。

## Follow-up

- なし
