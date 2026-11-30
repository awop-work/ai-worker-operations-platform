# test-audit-control-plane-batch-074 実行Summary

- Task: test-audit-control-plane-batch-074
- Worker: slot-3
- Attempt: bab6a4b2-7960-48ba-8a8a-ac770bdc0e81
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T20:08:24.001Z

## 実行結果

静的調査の結果、対象はD0が11宣言・11ケース、D2が1宣言・1ケースで、合計12宣言・12ケース。主分類はA:8、U:4、B/C/D/E/F:0。ループはテスト登録ではなく各ケース内の反復。テストは実行していない。Uは削除推奨ではなく、契約上の重要性または代替の有無を確定できないもの。

## 変更Path

- なし

## 検証

- 静的読取: 対象2ファイル、package.json、CI workflow、TypeScript設定、テストランナー、関連requirementsと実装: 完了。宣言およびケース内ループを目視確認。テスト実行・CI実績確認は未実施。

## Findings

- 報告（未検証）: 実行経路: .github/workflows/ci.yml:33-39 の通常checkは npm run check を実行し、package.json:51-53 と tsconfig.control-plane-tests.json:69 が両ファイルをコンパイルする。scripts/quality/run-compiled-tests.ts:44-60,80-86,98-122 がコンパイル済みテストを収集して実行し、scripts/quality/database-gate-test-paths.ts:11-13,126-152 の除外対象はintegrationパスのみ。両ファイルにskip条件はない。したがってCIで実行予定だが、実行実績は未確認。実行状態とテストの価値は別軸で、実行予定であることはAを意味しない。
- 報告（未検証）: 仕様根拠: requirements/03-request-contract.md:60 と requirements/10-deployment-and-quality.md:109 は失効・古いExecutionからの更新拒否を要求し、requirements/05-local-runner.md:141 は受信時の対応・最新権限確認を要求。requirements/04-workflow.md:198-202 はWorkerの直接起動禁止と提案を規定する。以下のAは個々の重要な検出境界に基づく暫定的な保持判断であり、リポジトリ全体に代替が絶対に存在しないという証明ではない。
- 報告（未検証）: tests/unit/awop-04-02-D0-active-controller-execution.test.ts:187 — U: malformed advisory resultを安全なpersistence errorに変換しstore詳細を漏らさない。外部契約上の重要性と同境界・同faultを検出する代替の有無は未確定。
- 報告（未検証）: tests/unit/awop-04-02-D0-active-controller-execution.test.ts:203 — A: valid snapshotの決定性・executionId・expiry、期限ちょうどの失効、旧executionIdおよび旧generationの拒否を一ケースで検査。期限・stale拒否は重要境界。
- 報告（未検証）: tests/unit/awop-04-02-D0-active-controller-execution.test.ts:237 — A: Project/Task/Execution/Claim/Runner/Session等の不一致でcurrent executionを拒否。内部のgetter読取回数・順序のassertionsはC相当の脆い実装詳細だが、重要なidentity拒否と同じ登録ケースに含まれるため主分類はA。
- 報告（未検証）: tests/unit/awop-04-02-D0-active-controller-execution.test.ts:291 — A: attempt 2が終了済みの場合にattempt 1へフォールバックせずEXECUTION_NOT_ACTIVEを返す。問い合わせ結果はmockであり、実DBの並び順やクエリ自体は保証しない。
- 報告（未検証）: tests/unit/awop-04-02-D0-active-controller-execution.test.ts:314 — U: 注入時計とmock transaction経由でvalid判定。clock wiringは検出できるが、独立した必須契約や同一faultを検出する代替は未確定。実DB transactionの保証ではない。
- 報告（未検証）: tests/unit/awop-04-02-D0-active-controller-execution.test.ts:331 — A: Result Authorizationで、受信時点とcommand側期限が有効でも現在Leaseが失効していればEXECUTION_MISMATCHで拒否し、他ProjectかつRELEASEDの場合も拒否。leaseReads配列のアクセス順はC相当の内部詳細で、主分類は認可境界を優先。
- 報告（未検証）: tests/unit/awop-04-02-D0-active-controller-execution.test.ts:422 — A: current restore generation不在をmismatchとしてfail closed、無効なnowを安全な入力エラーとして拒否。テスト名のtransaction unavailable自体はこのケースで直接注入されていない。
- 報告（未検証）: tests/unit/awop-04-02-D0-active-controller-execution.test.ts:452 — U: 偽の入力エラーcodeを持つtransaction例外を安全なpersistence errorへ変換し、code/causeを露出しない。エラー偽装・情報漏えいの防御は検査するが、公開契約と他テストとの差異の十分な根拠は未確認。
- 報告（未検証）: tests/unit/awop-04-02-D0-active-controller-execution.test.ts:472 — A: input failureとpersistence failure両方でmock transactionRunnerが例外を受けてabortし、安全な各エラーへ変換される。実DB rollbackを証明するものではない。
- 報告（未検証）: tests/unit/awop-04-02-D0-active-controller-execution.test.ts:508 — U: mock transactionRunnerのrollback失敗が元の入力エラーを偽装せず安全なpersistence errorになる。実DB rollbackではなく、重要度・代替の確定には追加照合が必要。
- 報告（未検証）: tests/unit/awop-04-02-D0-active-controller-execution.test.ts:531 — A: transactionRunnerが失敗したlookup後に同一operationを再試行した場合、失敗状態が残らずVALIDを返す。src/control-server/workflow/execution-management.ts:117-135 の試行ごとのfailure/abortError初期化に対応する回復境界。実際のDB retry提供は検証しない。
- 報告（未検証）: tests/unit/awop-04-02-D2-worker-launch-restart-reconcile.test.ts:15 — A: Worker提案はデータとして受け付け、proposalにexecutionIdを含めず、Project不一致のmembership/permission、欠落conflict、無効taskContract、直接child executionを拒否。getterが投げる構成は短絡評価も検査するが、それ自体は内部順序への依存。
- 報告（未検証）: 登録ではなくケース内反復: D0:238-255のmismatchesは12要素（expectedProjectId、claim.projectId、execution.taskId、lease.claimId、claim.runnerId、lease.runnerSessionId、lease.restoreGeneration、expectedTaskId、expectedExecutionId、expectedClaimId、expectedRunnerId、expectedRunnerSessionId）。D0:268-288のstopAtはundefinedと'execution'。D0:473-505のfailureは'input'と'persistence'。いずれも1つの登録済みtest内で実行され、先行assertion失敗時には後続の反復は走らない。動的test登録は見当たらない。
- 報告（未検証）: B/Eとするには入力境界・観測結果・故障が一致する具体的代替が必要だが、今回確認できていない。Dは条件上の未実行や無意味なassertionを立証できず、Fも互換性・動的参照を含む廃止の証拠がない。既存監査分類は参照していない。
- 報告（未検証）: 基準として提示されたcommitは926772ffe2e8b13644de942190671860012db6c7。開始時の提供git状態は926772fを示すが、現在HEADおよび基準との差分を独立に検証する手段は使っておらず、後続変更の有無は未確認。

## Follow-up

- なし
