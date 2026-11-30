# test-audit-control-plane-batch-041 実行Summary

- Task: test-audit-control-plane-batch-041
- Worker: slot-2
- Attempt: e84cbd18-42ae-488b-9c38-a14dcc0fada7
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T19:30:14.498Z

## 実行結果

静的調査で15宣言、展開後19ケースを確認。primary分類はA 1、D 18、B/C/E/F/U 0。Dは現行CIで実行条件が成立しないという実行状態を示し、テストの検出価値が低いという意味ではない。各ケースの他テストとの完全な重複・独自性、およびbaselineの実HEAD照合は未完了。

## 変更Path

- なし

## 検証

- 静的読取: 対象7ファイル、package.json、CI workflow、DB gate actions、compiled runner、tsconfig、関連要件: 19一意ケースを確認。テスト実行・外部接続は依頼に従い未実施。baseline 926772ffe2e8b13644de942190671860012db6c7は提供された前提であり、独立した現在HEAD確認は行っていない。

## Findings

- 報告（未検証）: CI根拠: package.json:43-45,52 のregular test runnerは scripts/quality/run-compiled-tests.ts:44-61,81-85,98-122 によりコンパイル済みテストを収集し、DB gate登録を除外する。.github/workflows/ci.yml:33-39 はRUN_DATABASE_INTEGRATION=0、同:41-105 はPRのcritical gate、同:112-151,158-199 は手動実行の追加gate。対象DBテストはこれらと .github/actions/run-{foundation,workflow,product}-database-gates/action.yml の明示リストにない。したがって対象DBケースはregularでskip、明示gateからも呼ばれない。手動で適切な専用DBとopt-inを与えれば実行可能であり、DはCIについての分類。
- 報告（未検証）: ビルド入口: tsconfig.control-plane-tests.json:141 のnested globが対象nestedファイルを含む。C8は tests/integration/awop-09-21-c8/control-manual-integration.test.ts:1-4 のwrapper経由でrootの対象をimportする。rootとwrapperの両方がコンパイル済みtestとして発見されれば、同一宣言が別テストファイルとして二度登録されうる。19は元ソースの一意な展開ケース数で、CIプロセスにおける報告件数の確定値ではない。
- 報告（未検証）: 関連要件: spec requirements/03-request-contract.md:27-29,68-70 はRequestと承認済みPlanの利用者境界、requirements/07-conflict-and-gates.md:80-96 は仕様競合と承認の区別、requirements/04-workflow.md:73-79,226-228 はWAITINGと手動統合Evidenceを規定。
- 報告（未検証）: tests/integration/awop-09-21-c16/plan-route.test.ts:442 — D: 専用loopback DBへのopt-in時、URL検証をassertする安全チェック。skip条件は同:444。検出価値はテスト環境保護であり製品機能そのものではない。
- 報告（未検証）: tests/integration/awop-09-21-c16/plan-route.test.ts:454 — D、価値面では重要なフロー: GETのPlan IDとreview可否、POSTの再送によるcommand一件、Runner/session/generationの保存、古いversionへの409を検証（同:549-615）。
- 報告（未検証）: tests/integration/awop-09-21-c16/plan-route.test.ts:619 — D、価値面では認可: Viewer、別Member、非参加者、別ProjectのGET/POSTを検証しPlanとoperation件数不変を確認（同:692-808）。内部ループのGET/POSTは別登録ではない。
- 報告（未検証）: tests/integration/awop-09-21-c2/request-plan-control.test.ts:284 — D: DB opt-in時に専用loopback URLをassert。安全上の前提チェック。
- 報告（未検証）: tests/integration/awop-09-21-c2/request-plan-control.test.ts:295 [sequential] — D、価値面では重要: 会話・承認のreplay、Plan作成、ID衝突拒否、再起動後のreplay、変更された依存グラフのconflictと行数を検証（同:442-490,547-580,619-661）。
- 報告（未検証）: tests/integration/awop-09-21-c2/request-plan-control.test.ts:295 [concurrent same] — D、価値面では競合/idempotency: 同じPlanを同時作成しCREATEDとREPLAY各1、後続replayとDB件数を確認（同:503-532,619-661）。
- 報告（未検証）: tests/integration/awop-09-21-c2/request-plan-control.test.ts:295 [concurrent different] — D、価値面では競合: 異なる依存グラフの同時作成で一方のみ作成、他方conflict。勝者によって同:538-543で早期returnするため、常に全後続assertionが実行されるわけではない。
- 報告（未検証）: tests/integration/awop-09-21-c2/request-plan-control.test.ts:295 [duplicate omitted IDs] — D、価値面ではidempotency: ID省略の重複Taskを含むPlanで同一replay、依存変更のconflict、Plan/group/task/dependency件数を検証（同:405-422,602-617）。
- 報告（未検証）: tests/integration/awop-09-21-c2/request-plan-control.test.ts:295 [historical duplicate IDs] — D、価値面では互換性: 旧形式IDのPlanを省略IDと順序変更でreplayし、依存変更はconflict、行数維持を確認（同:413-421,582-600）。5パラメータは同:294の配列。内部の再起動controlループ等は別登録ではない。
- 報告（未検証）: tests/integration/awop-09-21-c5/specification-conflict-gate.test.ts:352 — D、価値面では重要: 元Requesterをapproverとした仕様競合Gateを保存・再利用し、永続化された種別、状態、version、理由を確認（同:359-385）。
- 報告（未検証）: tests/integration/awop-09-21-c5/specification-conflict-gate.test.ts:388 — D、価値面では重要: Project Admin escalationを作成・再利用し、approver null、role、recommendationとreason codeを確認（同:398-439）。
- 報告（未検証）: tests/integration/awop-09-21-c6-d0/human-gate-route-projection.test.ts:14 — A: 認証・認可をstubしたcollection GETのHTTP応答で保存済み競合recommendation、basis、impact、currentApproverIdの公開projectionを検証（同:33-86）。tests/unit/awop-09-21-c6-d0/conflict-projection.test.ts:75-98 はserializer直接の類似検証だがHTTP routeの境界を通らないのでBの同一境界とは判定しない。
- 報告（未検証）: tests/integration/awop-09-21-c8-control-manual-integration.test.ts:317 — D、価値面では重要な実DB境界: 手動確認routeからoutbox、認証済みRunner result、Evidenceへの流れ、無効外側payload・改変・未発行操作・revoked binding・別Project・古いgenerationの拒否、再送と競合結果でEvidence一件、TaskのWAITING維持を確認（同:347-560）。同:418の2入力は内部ループで別登録ではない。
- 報告（未検証）: tests/integration/awop-09-22-c2-d1/task-read.test.ts:482 — D、価値面では認可/競合: assigned Taskのread、cross-project拒否、membership喪失、競合中のsession stale拒否、receipt関連状態の不変を実DBで確認（同:485-583）。
- 報告（未検証）: tests/integration/awop-09-22-c3-d1/control-cli-waiting-state.test.ts:473 — D、価値面では原子性と秘匿: authenticated WAITING受信後のTask、Execution、event、held Lease、historyとsafe summaryへの機微なprompt非保存を確認（同:477-532）。
- 報告（未検証）: tests/integration/awop-09-22-c3-d1/control-cli-waiting-state.test.ts:538 — D、価値面では認可/stale拒否: 別Projectと差し替え済みsessionの通知を拒否しTask状態とversionを維持（同:542-577）。
- 報告（未検証）: tests/integration/awop-09-22-c3-d1/control-cli-waiting-state.test.ts:583 — D、価値面ではidempotency: 同一WAITING再送後に同ID改変を拒否、event/historyが各1件であることを確認（同:587-618）。
- 報告（未検証）: tests/integration/awop-09-22-c3-d1/control-cli-waiting-state.test.ts:624 — D、価値面では競合: 並行通知の結果が成功1・失敗1で、状態遷移とevent/historyが一つだけであることを確認（同:628-648）。
- 報告（未検証）: tests/integration/awop-09-22-c3-d1/control-cli-waiting-state.test.ts:654 — D、価値面では重要なフロー: 未回答のdecision中にresumeを拒否し、TaskとExecutionのWAITINGおよびheld Lease維持を確認（同:658-689）。
- 報告（未検証）: 観察と提案: DBケースは重要な仕様・認可・整合性を複数検出するため、Dを根拠に削除しない。CIで守るべき保証を選び、専用DB gateへの登録または同等の実境界テストの確認を先に行う。B/Eの具体的な同一境界代替は今回確認できず、Fの到達不能・廃止も立証していない。

## Follow-up

- 全対象について同一入力境界・故障・観測結果まで一致する代替テストの有無を追加調査し、価値面のA/B/E/Uを確定する。
- 実際のコンパイル成果物と現在HEADをread-onlyで照合し、C8 wrapperによるCI報告件数の重複とbaseline一致を確認する。
