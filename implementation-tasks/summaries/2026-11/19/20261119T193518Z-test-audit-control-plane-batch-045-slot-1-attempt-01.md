# test-audit-control-plane-batch-045 実行Summary

- Task: test-audit-control-plane-batch-045
- Worker: slot-1
- Attempt: 922da4ec-9360-44f5-99d5-ed4c124f92e7
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T19:35:18.065Z

## 実行結果

静的調査で18件の宣言を確認。一次分類はA 1、D 15、U 2、B/C/E/F 0。実行時はトップレベル17件と、親が実行され到達した場合に登録される子1件。CI未実行と検出価値は重複するため、Dを削除推奨とは扱わない。Aの唯一性とUの重複調査は完了していないため部分報告。基準コミット926772ffe2e8b13644de942190671860012db6c7について、提示された開始時HEADは同じ短縮IDだが、独立したGit確認はしていない。テスト実行・ファイル変更なし。

## 変更Path

- なし

## 検証

- 静的ファイル閲覧・検索のみ: テスト、ビルド、外部接続は実行していない。CI状態は設定の静的分析であり実行ログによる確認ではない。

## Findings

- 報告（未検証）: CI根拠: package.json:43-45,51-53、scripts/quality/run-compiled-tests.ts:44-60,71-125により、checkはコンパイル済み.test.jsを収集しDB gate登録分を除外する。.github/workflows/ci.yml:33-39はRUN_DATABASE_INTEGRATION=0。CIのPRおよび手動DB gate一覧には対象5ファイルがない（同workflow:68-105,143-151,189-199、および.github/actions/run-{foundation,workflow,product}-database-gates/action.yml）。
- 報告（未検証）: github-oauth.test.tsとinvite-confirmation-code-route.test.tsはtsconfig.control-plane-tests.json:38-160、tsconfig.repository-remaining.json:33-104、tsconfig.repository-maintenance.jsonの明示的入口に見当たらず、対象testファイル名への静的参照検索も一致なし。したがって現行のclean buildベースのCIで未実行と判定。ただし未追跡の生成物や外部CIは調査対象外。
- 報告（未検証）: initial-analysis-progress.test.ts:17は明示的にコンパイルされる（tsconfig.control-plane-tests.json:45）がRUN_DATABASE_INTEGRATION=1が必要。regular CIは0で、他のCI gateに登録されていない。:131の子は親の実行時にだけ登録され、親skipまたは途中失敗では登録されない。Dは現行CI上の状態であり、専用DBを設定した手動実行が不可能という意味ではない。
- 報告（未検証）: tests/integration/github-oauth.test.ts:247 D — start: 302、transaction bindingのState入力、Cookie属性、provider URLとStateを検証。OAuthログイン契約の価値は残る。
- 報告（未検証）: tests/integration/github-oauth.test.ts:283 D — 2回のstartでbindingとStateが異なることを検証。ただしState素材の生成自体はfixture実装。
- 報告（未検証）: tests/integration/github-oauth.test.ts:319 D — 別ブラウザーbindingでState消費を拒否し401、後続処理なし。binding照合はモックによる検証でDB消費そのものの検証ではない。
- 報告（未検証）: tests/integration/github-oauth.test.ts:353 D — 正常callbackの303、遷移先、セッション・CSRF Cookie属性および処理順を検証。外部契約とセキュリティ順序を含む。
- 報告（未検証）: tests/integration/github-oauth.test.ts:391 D — State拒否時の固定401と後続処理停止。
- 報告（未検証）: tests/integration/github-oauth.test.ts:405 D — State欠落で固定401、State storeとprovider未呼出し。
- 報告（未検証）: tests/integration/github-oauth.test.ts:414 D — 1登録の内部ループ6入力: Cookieなし、空、invalid、末尾=extra、同名重複、値付きと名前のみ重複。各々401と下流呼出しなし。別々のruntime test登録ではない。
- 報告（未検証）: tests/integration/github-oauth.test.ts:439 D — code欠落時、State消費後に401でprovider未呼出し。
- 報告（未検証）: tests/integration/github-oauth.test.ts:446 D — 1登録内3入力: access_deniedのみ、code付き、codeと重複error付き。いずれもState消費後401、後続処理なし。
- 報告（未検証）: tests/integration/github-oauth.test.ts:475 D — 1登録内3障害: authenticateFailure、upsertFailure、sessionFailure。固定401と各障害地点までの呼出し順。
- 報告（未検証）: tests/integration/github-oauth.test.ts:499 D — runtime composition取得失敗で固定401、OAuth処理なし。
- 報告（未検証）: tests/integration/initial-analysis-progress.test.ts:17 D — 実PostgreSQLとproduction transportでscope、古いcommit/map、期限、replay、同一・競合concurrency、phase順序、terminal fencing、権限失効、credential期限、legacy draft projectionを一括検証。:75の内部6入力はprojectId、repositoryId、runnerId、analysisBindingId、sessionId、restoreGenerationの不一致であり独立登録ではない。実DBでしか保証しにくい競合と永続化の検出価値は高い。
- 報告（未検証）: tests/integration/initial-analysis-progress.test.ts:131 D — 条件付き子test: SAFE_STOPPED result受信後のFAILED表示維持、binding失効、再報告拒否とrepository binding失効後の非表示を検証。実行状況は親のskip・失敗に依存し、価値とDは重複する。
- 報告（未検証）: tests/integration/invite-confirmation-code-route.test.ts:333 D — production registrationで注入されたinvite bridgeがPOSTに接続され、200 SENTとissue呼出しを返す。登録・wiring検証はDB使用なしでも現在CI入口から外れている。
- 報告（未検証）: tests/integration/invite-confirmation-code-route.test.ts:470 D — DB opt-inと専用loopback awop_test DB必須（fixtures.ts:73-75,92-113）。永続化された宛先、再発行による旧generation失効、新旧コード受諾、再使用拒否、auditを一括検証。現行CI未実行だが重要な招待フローの価値がある。
- 報告（未検証）: tests/integration/migration-recovery.test.ts:56 U — migration名・ファイル、空baseline、PostgreSQL schemaを確認。baselineの空チェックはprisma-baseline.test.ts:458にもあるが、名前形式と各migration存在など全assertionが同一ではなく、Bと断定できない。regular CI入口はtsconfig.repository-maintenance.json:35。
- 報告（未検証）: tests/integration/migration-recovery.test.ts:84 U — recovery手順文書の9個の固定markerと接続URL・秘密値風文字列不在を確認。意味的に復旧できるかは検証せず、単なる文言一致に依存するが、運用上の価値や完全な代替の有無は未確認。regular CI入口あり。
- 報告（未検証）: tests/integration/prisma-baseline.test.ts:458 A（暫定） — Prisma空schema diffとforward migrationのtable、column、constraint、index、foreign keyを比較し、baseline空、削除済みtable、replay snapshot、削除前安全チェックも確認。migration整合と既存データ保護を検出するが、他testとの完全な唯一性は未調査。regular CI入口はtsconfig.repository-maintenance.json:36。
- 報告（未検証）: 要件根拠: spec requirements/02-project-access.md:50-63 はOAuth・招待先確認コード・sessionを、requirements/12-acceptance-scenarios.md:267 は招待参加を、requirements/10-deployment-and-quality.md:140 はmigration状態・互換性を確認する安全な復旧判断を定める。

## Follow-up

- Aの唯一性およびUの重複・価値を、他の対象テストと要件を追加照合して確定する。CI未実行のDについては削除ではなく、必要なテストのコンパイル入口・適切なDB gate登録を検討する。
