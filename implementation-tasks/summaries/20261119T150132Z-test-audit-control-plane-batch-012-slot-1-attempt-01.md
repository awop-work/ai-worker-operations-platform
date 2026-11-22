# test-audit-control-plane-batch-012 実行Summary

- Task: test-audit-control-plane-batch-012
- Worker: slot-1
- Attempt: ce65c3bc-1665-41ce-823f-086fec5c1302
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T15:01:32.229Z

## 実行結果

静的調査で8ファイルの18個のトップレベルtest宣言を確認し、各ケースを暫定分類した。A=13、C=1、U=4、B/D/E/F=0。実行・ファイル変更はしていない。代替テストの網羅的照合と基準コミットの独立確認は未完了のため部分結果。実行状況とテスト価値は独立しており、AやUでも通常のPR CIでは実行されないものがある。

## 変更Path

- なし

## 検証

- 静的なファイル読取・検索: 対象8ファイル、package.json、CI workflow、DB gate action、compiled test runner、および関連要件を確認。テスト実行なし。

## Findings

- 報告（未検証）: CI: package.json:43-45,52 と scripts/quality/run-compiled-tests.ts:98-110 は通常checkからDB gate登録ファイル全体を除外する。.github/actions/run-foundation-database-gates/action.yml:59-60 および .github/actions/run-workflow-database-gates/action.yml:7-31 に8ファイルすべてが登録され、.github/workflows/ci.yml:158-199 のworkflow_dispatch時に実行される。PRでは同workflow:41-87 のcritical gateがR1ファイルのみ対象。gateは .github/actions/run-database-gate/action.yml:31-35 でDB integrationを有効化する。手動実行可能なので、PRで実行されない事実だけをDとはしない。
- 報告（未検証）: 宣言数18、登録されるトップレベル実行ケース18。ループによるtest登録やtest.eachは対象8ファイル内にない。awop-04-01-R1-task-lifecycle-mutation.test.ts:574-586 のfixturesループは一つのtest内でEXPLORE（supervisorAccepted=false）とIMPLEMENT（verifierPassed=false）を順に検証し、2個の独立testは登録しない。
- 報告（未検証）: tests/integration/awop-03-08-reapproval.test.ts:240 — C: Request APIから注入PortへrequestIdを渡し戻り値をそのまま返す内部配線を検査する。公開経路の実動作というより注入境界の委譲詳細。
- 報告（未検証）: tests/integration/awop-03-08-reapproval.test.ts:262 — A: caller指定affectedTaskIdsをREQUEST_API_INPUT_INVALIDとして拒否する入力境界。
- 報告（未検証）: tests/integration/awop-03-08-reapproval.test.ts:280 — A: WAITING event conflictを安定したRequest API conflictに変換する契約。
- 報告（未検証）: tests/integration/awop-03-08-reapproval.test.ts:300 — A: サービス発行WAITING eventを契約parserに通し、reason、version、task、resume policy、再計画、操作担当と解除操作、およびin-memory replayを確認。
- 報告（未検証）: tests/integration/awop-03-08-reapproval.test.ts:343 — A: 旧executionIdを持つ再承認WAITING eventの拒否を検査。
- 報告（未検証）: tests/integration/awop-03-08-reapproval.test.ts:372 — A: 実DBの標準Request APIで複数active Taskへのイベント、version・audit数、異なるcaller event IDやID省略時のreplayを確認。RUN_DATABASE_INTEGRATION=1が必要。
- 報告（未検証）: tests/integration/awop-04-01-D1-transition-guard-history.test.ts:149 — U: 実DBでREADY→CANCELING→CANCELEDのversionとstateHistoryIdを確認。ただし両履歴をDBから読まずprocessHistoryIdは最初nullのみ、直列操作で同時競合も試さない。他の実DBテストとの同一障害検出性は未確定。
- 報告（未検証）: tests/integration/awop-04-01-D2-waiting-done-lifecycle.test.ts:8 — A: WAITING再開時に古いTask versionと古いexecutionをそれぞれ拒否する合成lifecycle境界。R1実DBケースは関連するが異なる入力・境界なので同一視しない。
- 報告（未検証）: tests/integration/awop-04-01-R1-task-lifecycle-mutation.test.ts:322 — A: DBのWAITING metadata・execution状態、旧executionと古いversionの拒否時の状態／履歴不変、新executionによる再開、およびmetadata欠落時の不変性を確認。PR critical gate対象。
- 報告（未検証）: tests/integration/awop-04-01-R1-task-lifecycle-mutation.test.ts:569 — A: EXPLOREとIMPLEMENTそれぞれで不完全DONE条件拒否と状態・履歴不変、完全条件でDONE、DB WAITING制約を確認。1 test内で2シナリオ。PR critical gate対象。
- 報告（未検証）: tests/integration/awop-04-01-R2-waiting-migration-upgrade.test.ts:350 — A: migration 31より前のデータを実移行し、legacy WAITINGのbackfill、READYの非変更、execution/history保持、DB制約を確認。互換性に関わる。
- 報告（未検証）: tests/integration/awop-04-03-d0-supervisor-proposal-schema.test.ts:43 — U: RUN_DATABASE_INTEGRATION要求時に専用DB設定が妥当かを検査する設定ガードのみ。製品schemaの挙動は検査しないが、ガードとしての価値や同等な別ガードによる代替可能性は未確定。
- 報告（未検証）: tests/integration/awop-04-03-d1-supervisor-routing-validation.test.ts:74 — U: 上記と同様に、このファイル固有のDB設定ガード。別ファイルの同名ガードは単独実行時の代替とは限らない。
- 報告（未検証）: tests/integration/awop-04-03-d1-supervisor-routing-validation.test.ts:113 — A: Claim前Requester／後Task Assigneeへのルーティング、runner mismatch、現行proposal受理とstale拒否を検査。:158のローカルtaskState不変assert自体は実変異を検出しないが、他のassertには意味がある。requirements/04-workflow.md:96-100 と関連。
- 報告（未検証）: tests/integration/awop-04-03-d1-supervisor-routing-validation.test.ts:195 — A: 実DBから得たClaim・参照に対する不正runner、解放Claim、他Project、古いRequest version、参照不存在などの拒否と受理を検査。ただしsnapshot／referenceReaderはテスト内で構築され、production wiringそのものの証明ではない。
- 報告（未検証）: tests/integration/awop-04-03-d2-worker-task-proposal-integration.test.ts:80 — U: このファイル固有のDB設定ガード。製品挙動ではないが単独gate時の安全性と重複の扱いは未確定。
- 報告（未検証）: tests/integration/awop-04-03-d2-worker-task-proposal-integration.test.ts:178 — A: 非productionの統合構成でWorker proposal受理と同一proposalの逐次duplicate拒否を確認。
- 報告（未検証）: tests/integration/awop-04-03-d2-worker-task-proposal-integration.test.ts:202 — A: DB参照で同時・逐次replay、permission変更、stale version、解放Claim、foreign projectを検査。snapshot readerはテスト構築であり、DB永続予約やproduction ingressそのものの証明とはしない。
- 報告（未検証）: 分類は暫定: B/Eには同じ入力境界・観測結果・障害を持つ具体的な代替の照合が必要だが、今回その証拠は確定していない。D/Fも不能・廃止を裏付ける証拠なし。Aは重要な検出対象に基づく保持候補で、全repository内での厳密な唯一性の証明ではない。
- 報告（未検証）: 基準926772ffe2e8b13644de942190671860012db6c7に対する独立したHEAD／差分検証はしていない。提示された開始時情報では短縮HEADが926772fだが、調査中の変更有無は確定できない。

## Follow-up

- A候補について関連するunit・integration・production ingressテストとの障害単位の重複を照合し、B/Eへの再分類可否を決定する。
- DB設定ガード3件の単独実行要件と共通gateの保証を確認してUを解消する。
- 基準コミットと調査対象スナップショットの一致を読み取り専用で検証する。
