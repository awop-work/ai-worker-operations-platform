# AWOP-10-35 実行Summary

- Worker: Coordinator
- Attempt: 手動記録／明示されたテスト削除と検証結果の照合
- Outcome: partial
- Execution Repository: spec
- Updated At: 2026-10-26T06:47:00Z

## 実行結果

利用者の明示指示に従い、現在のControl PlaneにないRecovery Controllerを呼び出す2ケースを削除した。これは[05:22の記録](20261026T052200Z-owner-checkpoints-and-bounded-continuation.md)にあった「2ケースを保持する」という方針への訂正である。関連する作業コピーには過去の未追跡実装が見つかったが、利用者は現行テストの削除を選択したため、実装の復元や代替テストの追加はしていない。

自動Summaryは `summaries/2026-10/26/20261026T055040Z-decision-fix-cp-stale-recovery-tests-and-principal-fixture-slot-1-attempt-01.md` に保存済みで、保存エラーはない。Coordinatorは報告だけでなく、削除前の保存Source、現在の差分、残存テスト本文、実認証Fixture、コンパイル入力と生成物を独立に照合した。共通基盤の正式受入は条件別評価が閾値未満のため保留しており、Source修正済みという事実と区別している。

## 変更Path

- control-plane: `tests/integration/awop-04-13-result-continuation.test.ts` — Recoveryを呼ぶ2ケース、未解決Import、専用診断種別だけを削除。
- control-plane: `tests/unit/awop-09-22-c1/control-command-claim.test.ts` — 既存2ケースのPrincipalを実認証処理で生成する局所Fixtureに変更。認証の緩和やbrandの偽造はしていない。

## 検証

- 削除前SourceとのAST比較で、残るIntegration 8ケースの登録・本文が完全に維持されていることを確認した。既存Claim 2ケースの本文も、TestContextと実認証Fixtureの呼び出し以外は維持した。今回の修正をHEADとの差分に含まれる別作業と混同していない。
- TypeScript 6.0.3の実72ルート・734入力を照合した。元の69ルートはすべて含まれ、未解決Import 1件とPrincipal型不一致2件は解消され、診断は0件だった。
- 生成物の一部がImport書換えで上書きされていたため、同じ入力・設定・Compilerで追加の私有コンパイルを1回行った。`strict`・`noEmitOnError: true`、診断0件。529件のraw生成物は元の記録済みSHAと一致し、別Treeで書き換えた529件も既に実行した生成物と一致した。元のrawが保存され続けていたとは記録していない。成功済みテストの再実行はしていない。
- 関連実行は142件中86成功・53skip・3失敗、終了値1。既存Claim 2ケースと認証・R54・Module境界・Transportの対象ケースは成功した。3失敗はC11の専用DBを要求するHookであり、DB実行成功には数えない。元のIntegration 16ルートは収集に残っている。
- 対象Lintと `git diff --check` は成功した。削除した2ケースを「成功」とは数えていない。

## Findings

- 削除したのは、期限切れHELD Leaseに対する復旧safe-stopと、復旧後の直接／Safety Queue経由Lease解放時のHost receipt保存を確認していた2ケースである。この2ケースのカバレッジは取り除かれた。
- RunnerのTask実行の中継解消は別Taskで修正済み。既存実装を正本Moduleへ戻し、中継Moduleを削除した。Coordinatorは実370入力、設定8件、修正前後の生成物と各120件成功、元の334assertionを照合した。実VM・Native配布の検証成功を意味しない。
- Web設定の状態所有者修正は2ファイルで報告済み。元の58件と修正後68件が成功し、元実装に新テストを適用した場合は7件の回帰を検出した。CoordinatorはSource差分と追加Scheduleを確認したが、実Reactのkey付き破棄・FocusとProduction Buildの検証は残っている。
- Control PlaneのDomain Error 23種類の修正は実行上限で報告前に終了した。保存された修正前後Source・生成物・204件から211件のテスト結果・1426件の公開Error比較を発見し、検証を継続している。終了を実装の巻き戻しや自動受入の理由にしていない。
- Analysisの手書きコンストラクタ模倣13種類は次の限定修正として登録済み。実際の利用側・意図した生成API変更・維持するメタデータの対応を調査中で、着手前条件を満たす前に割り当てていない。手書き模倣167種類の全体Censusが完了成果という意味ではない。

## Follow-up

- 削除したテストの復元や旧C2実装の復元は行わない。
- 実DB・認証・競合・最終統合検証、WebのProduction Buildと実Browser検証、残る状態・判断所有者とコンストラクタ模倣の整理を継続する。
- 個別Sourceの修正・局所検証・共通基盤の正式受入・全体完了を分けて扱う。Commit・Push・公開・Deployは未実施。
