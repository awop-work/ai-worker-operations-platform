# AWOP-10-35-C6: Finalizerの安全停止結果分類を一箇所にする

- 状態：DONE
- 優先度：P1
- 見積もり：1人日
- 対応要件：AWOP-10-35の元計画3-D、`requirements/04-workflow.md` 7.7のFinalizer順序・停止・再送
- 対応AC：該当なし（利用者依頼）
- 依存：なし。C5と同じRunnerでの検証は順番に行う。

## 目的

同じ安全停止理由からJournal結果を決める重複規則を一つにし、Commit／Push／Draft PRで分類を同期修正する負担を減らす。

## Write Scope

所有Repositoryは `runner`。

- `src/finalizer/git-finalizer.ts`
- `tests/finalizer/git-finalizer.test.ts`

## 対象

- [x] 既存の `reason === REMOTE_STATE_UNKNOWN ? UNKNOWN : FAILED` を使う結果構築だけをprivate helperへ集約する。既存のresult生成・postState・freezeを同じ順序で行う。
- [x] 公開Finalizerを通じた理由・Journal分類・副作用の観測を確認し、不足する正負例だけ既存Testへ追加する。

## 対象外

固定FAILED／UNKNOWNの分岐の統合、binding解決失敗の規則変更、操作ごとの観測やcatch範囲、Journal永続化形式、UNKNOWN復旧の既知潜在バグ、CLI Finalizer wiring、外部GitHub操作、Native・配布、依存、CI収集設定の変更。

## 受け入れ条件

- [x] 動的reasonからSAFE_STOPPEDのresult・Journal状態・postStateを構築する規則が一箇所になる。REMOTE_STATE_UNKNOWNだけUNKNOWN、それ以外はFAILEDという既存規則を維持する。固定状態の異なる分岐はそのまま残す。
- [x] 入力検証・branch／scope／predecessor／snapshotの優先順、I/O・Commit→Push→Draft PR・再観測・保存・通知の順序と回数、NEW／DUPLICATE／REPLAY、result ID・error priorityを維持する。公開API・永続化形式・既知潜在バグの挙動は変更しない。
- [x] 型検査・Testコンパイル、Finalizer／Transport、C11のUnit／Integration、Runner workflowの実Git内容binding Integration、diff checkが成功する。Journal UNKNOWN／FAILEDと副作用の観測を公開入口から確認し、不要な重複Testは増やさない。
- [x] 最終差分を独立レビューし、所有者・責務が改善した根拠と未実行範囲を記録する。既存Node／CI／C5差分は保持する。新Module・export・汎用frameworkを追加しない。

## 検証

- [x] `npm run typecheck`、`npm run test:compile`、`git diff --check`。
- [x] `.test-dist/tests/finalizer/git-finalizer.test.js`、`.test-dist/tests/transport/finalizer-transport.test.js`、C11 production-sessionのUnit／Integration、`awop-04-13-runner-workflow` Integrationを明示実行する。
- [x] 元コードの動的分類箇所がすべて同値に置換され、固定分類と操作・Journal・通知の本体が保持されたことを比較する。外部GitHub、実署名・配布、全体Suiteはこの局所変更の証拠に含めない。

## 実装メモ

[既存調査](../../summaries/2026-10/22/20261022T152834Z-lifecycle-refactor-design-20261022-slot-1-attempt-01.md)を手がかりに、現Sourceの動的分類12箇所を確認した。各操作の観測・recoveryの規則は異なるため統合しない。既存の `postState` の近傍へ、現在と同じ入力・出力のprivate関数を置く最小変更とする。実Git検証は使い捨てRepositoryだけで行い、ユーザーRepositoryにCommit／Pushしない。

2026-10-23: 12箇所の厳密な置換、実行済み生成物と現Sourceの一致、対象33 Test、型・差分検査、独立レビュー、既存差分の保持を確認し正式受入。[受入記録](../../summaries/tickets/10-deployment-and-quality/AWOP-10-35-C6/20261023T045231Z-coordinator-acceptance.md)を参照。既知潜在バグと親の最終統合は別に追跡する。
