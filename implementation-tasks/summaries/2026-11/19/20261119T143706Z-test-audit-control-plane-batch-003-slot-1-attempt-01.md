# test-audit-control-plane-batch-003 実行Summary

- Task: test-audit-control-plane-batch-003
- Worker: slot-1
- Attempt: 987d6d29-8103-4749-9647-f0c810cf5764
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T14:37:06.345Z

## 実行結果

静的調査で6ファイルの18宣言・登録時18ケースを確認。一次分類は A 15、U 3、B/C/D/E/F 0。CI実行状況として別途13ケースにD相当の未実行が重なる。全リポジトリにわたる同等テスト・要件照合は完了しておらず、Aの唯一性は暫定。テスト実行・変更なし。

## 変更Path

- なし

## 検証

- 静的ファイル閲覧・検索のみ: 18宣言を確認。テスト・コマンド実行なし。CI結果は設定からの推論であり実行記録ではない。

## Findings

- 報告（未検証）: 件数: taskless-correlation 5、application-session 5、auth-security 5、automatic-initial-analysis 1、project-scope 1、version-guard 1。各test呼び出しは固定1ケースで、登録を増やすループ・データ駆動パラメータはない。本文内の複数入力は別runtime testではない。
- 報告（未検証）: tests/baseline-analysis-api/taskless-correlation.test.ts:26 U — STARTED、taskId非公開・bindingでnull・delegationに欠如、二度目のdelegation抑止を確認。複数境界を束ね、同一の入力・故障を検出する代替の有無は未確定。
- 報告（未検証）: tests/baseline-analysis-api/taskless-correlation.test.ts:119 U — 認可結果と要求からbindingのRunner ID・analyst IDが導かれることを検査。セキュリティ上の意義はあるが、同一境界の代替・唯一性は未確認。
- 報告（未検証）: tests/baseline-analysis-api/taskless-correlation.test.ts:165 A — 異なる認証RunnerをDENIEDとしbinding発行を抑止する認可境界。
- 報告（未検証）: tests/baseline-analysis-api/taskless-correlation.test.ts:300 A — CLAIMED correlationは既存DraftをRESUMABLEで返し再委譲しない、復旧・冪等性。
- 報告（未検証）: tests/baseline-analysis-api/taskless-correlation.test.ts:338 U — 2 instanceの共有delegation失敗前に両結果が確定せず、失敗後両方DENIED。単一Runner実行はfakeが共有Promiseを作るため、実際の配送重複抑止の証明ではない。代替との関係も未確認。
- 報告（未検証）: tests/integration/application-session.test.ts:137 A、CI状況D — Prisma保存のdigestがmaterialと異なり、rotation後の旧material拒否、新materialの認証、revoke後拒否を確認。名前のreload・expiredはテスト本文で独立した再生成・期限切れを検証しない。
- 報告（未検証）: tests/integration/application-session.test.ts:169 A、CI状況D — idle期限ちょうどで認証拒否し永続状態がEXPIRED。
- 報告（未検証）: tests/integration/application-session.test.ts:197 A、CI状況D — OAuth Stateの5分有効期限、1回消費、replay拒否、期限境界での拒否。
- 報告（未検証）: tests/integration/application-session.test.ts:254 A、CI状況D — provider、callback、transactionそれぞれの不一致でconsumeがnull、DB状態がREVOKED。3入力は同一runtime case内。
- 報告（未検証）: tests/integration/application-session.test.ts:306 A、CI状況D — 独立した2 storeの並行consumeで成功1件、DB CONSUMED、replay拒否。
- 報告（未検証）: tests/integration/auth-security.test.ts:147 A、CI状況D — CSRF cookie欠如、header欠如、不正header、別originの4入力を1ケースで検査し、403固定body、cookie不変更、revoke無し。
- 報告（未検証）: tests/integration/auth-security.test.ts:173 A、CI状況D — logout成功時204空body、revoke呼出し、セキュア属性付き2 cookie消去。
- 報告（未検証）: tests/integration/auth-security.test.ts:185 A、CI状況D — session欠如時204、nullでrevoke、2 cookie消去。名前にあるinvalid sessionを別入力としては検査していない。
- 報告（未検証）: tests/integration/auth-security.test.ts:197 A、CI状況D — revoke例外で503空body、cookie保持。
- 報告（未検証）: tests/integration/auth-security.test.ts:208 A、CI状況D — runtime利用不可で503空body、revoke無し、cookie保持。
- 報告（未検証）: tests/integration/automatic-initial-analysis.test.ts:26 A、CI状況D — PostgreSQLとproduction compositionで登録認可・CSRF・audit、未設定/一時停止/revoked binding/stale session/権限失効時の非配送、並行runの一回配送、再起動後replay抑止、SAFE_STOPPED記録、foreign progress拒否、既存/新規repositoryのmigration defaultを1ケースで確認。tests/unit/automatic-initial-analysis.test.ts:65,83,92,104は一部のworker規則をfakeで検査するが、これらのDB・production境界全体の代替ではなくEには分類しない。
- 報告（未検証）: tests/integration/awop-01-04-project-scope.test.ts:180 A、CI状況D — 異なるprojectのrepository/binding関係についてアプリのscope拒否とDB制約拒否を両方確認。DB拒否のhelperは実際の違反statementの失敗を確認する。
- 報告（未検証）: tests/integration/awop-01-04-version-guard.test.ts:260 A、CI状況D — stale、future、missingの各version操作がVERSION_CONFLICTで、既存rowのversion/name/updated_atが変わらない。3入力は1ケースであり、並行性のテストではない。
- 報告（未検証）: CI根拠: package.json:43-45,51-53、scripts/quality/run-compiled-tests.ts:71-123はコンパイル済みテストを探索し、.github/workflows/ci.yml:18-39は通常checkでRUN_DATABASE_INTEGRATION=0を指定する。taskless 5件はtsconfig.control-plane-tests.json:78に含まれ、regular探索対象。
- 報告（未検証）: CI根拠: automatic-initial-analysisはtsconfig.control-plane-tests.json:38-40でコンパイルされるが、tests/integration/automatic-initial-analysis.test.ts:25-26で通常checkはskip。明示的なPR/手動database gateにも対象の指定は見当たらず、tests/fixtures/pr-integration-database.ts:12-20の別途実行リストにもない。
- 報告（未検証）: CI根拠: application-session、auth-security、project-scope、version-guardは3つのrepositoryコンパイル設定のincludeに見当たらず、直接test importの検索でも発見されず、明示database gateにも未登録。したがって現行CI経路上の12ケースは未実行と判断。ただし環境固有の追加実行や未来のworkflowは未検証。Dはテスト価値の欠如ではなく、上記A/Uとは独立した実行状態。
- 報告（未検証）: 要件根拠: requirements/02-project-access.md:50-63はOAuth後の独自Session、同:111-115は送信Project IDだけに依存しないScopeを規定。分類は観測されたassertionと照合した暫定評価であり、仕様全体や全代替テストの網羅的な唯一性証明ではない。
- 報告（未検証）: baselineは依頼で示された926772ffe2e8b13644de942190671860012db6c7を前提とした。実際のHEAD・作業差分は利用可能な読み取りツールでは確認していないため、同一snapshotを検証したとは主張しない。

## Follow-up

- U 3件とAの唯一性について、関連するテスト群・正式Ticket/要件を追加照合する。
- 13件のCI未実行について、保持すべき実境界の実行先を調整し、実際のCI結果を別途確認する。
- 実際のHEADと作業差分を確認し、指定baselineとの一致を検証する。
