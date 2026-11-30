# native-error-evaluator-design-review-20261102 実行Summary

- Task: native-error-evaluator-design-review-20261102
- Worker: slot-1
- Attempt: fd16b643-cc33-4bc6-ae8e-3c683a8dfd1a
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-01T23:12:02.847Z

## 実行結果

Evaluator Input のカスタム Error factory は、内部検証を明示的な型付き結果に変更し、外側の同期 API 境界で組み込み Error を直接生成することで除去できる。既存の診断コード、wire 応答、fail-closed 検証、transaction rollback を維持でき、ユーザー判断が必要な仕様上の衝突は確認されなかった。ファイル変更とテスト実行は行っていない。

## 変更Path

- なし

## 検証

- shasum -a 256 対象3ファイル: Evaluator Input owner、task transport、production continuation の SHA-256 接頭辞は、それぞれ指定された 50b25c34eeca8683、c401b73cf11a3c5f、46a652ecd410eb17 と一致した。
- src と tests の参照検索および該当コードの読み取り: validateEvaluatorInput、isEvaluatorInputError、generic code/cause 診断、production continuation と関連テストを確認した。DB テストを含む実行検証は依頼の制約により行っていない。

## Findings

- 報告（未検証）: 観測事実: src/control-server/workflow/evaluator-input/evaluator-input-contract.ts:86-105 の factory は固定メッセージ、code、field、name を付けた Error を発行し、src/shared/error-family.ts:1-16 の WeakSet で発行元の identity を判定する。同 contract.ts:974 の最外 catch は自分が発行した Error だけをそのまま再送出し、予期しない例外は汎用 INPUT_INVALID に変換する。isEvaluatorInputError の runtime 利用はこの catch だけで、tests/unit/awop-04-07-d0-evaluator-input-result-contract.test.ts:311-316 は identity 判定と code を検証する。isEvaluatorInput は同 contract.ts:979 に定義されるが、src/tests 内に呼び出しはない。
- 報告（未検証）: 観測事実: src/control-server/workflow/evaluator-result/evaluator-result-acceptance.ts:228-238 は入力検証の失敗を一律 EVALUATOR_RESULT_ACCEPTANCE_INPUT_INVALID に変換し、evaluator-result/evaluator-result-contract.ts:504-512 は EVALUATOR_RESULT_INPUT_CONTRACT_INVALID に変換する。後者を使う acceptance.ts:259-265、verification-snapshot/verification-snapshot-binding-contract.ts:653-666、evaluator-replan/evaluator-replan-contract.ts:397-403 もそれぞれ上位の失敗へ変換するため、元の入力エラーの field、message、name、identity はこれらを通過しない。
- 報告（未検証）: 観測事実: task-workflow-production.ts:127-130 は結果内の input を結果 validator 経由で検証した後、発行済み input を直接検証する。acceptTaskWorkflowResult の検証は同ファイル:226 で transaction 開始前に行われ、完全 replay の検証失敗は :178-181 と :215-217 で false になる。task-workflow-production-continuation.ts:173 は保存済み input を直接検証し、:416-420 は VALIDATION 合格後に構築した input を直接検証する。:191 は acceptance 経由で、:424 と :482 は result validator 経由で検証する。resume 処理 :589-599 は認可後に再検証・継続し、:600-603 で失敗を捕捉して未処理の Result を残す。
- 報告（未検証）: 観測事実: task-transport.ts:227-236 は全 Evaluator Input code を診断許可リストに含め、:317-331 は直接の code、または continuation step Error の cause.code を抽出する。continuation.ts:40-42 の workflowStep は cause を保持し、:171-182 の保存済み input 検証に TASK_WORKFLOW_SAVED_VALIDATION_FAILED を付ける。したがって直接失敗では入力 code が failureCode、同 step 内の失敗では step code が failureCode、入力 code が causeCode になり得る。:191 の acceptance 経由では入力 code が acceptance code に置き換わる。task-transport.ts:2770-2789 はこれらを RESULT_WORKFLOW 診断に変換し、transaction conflict 等だけを unavailable と分類する。tests/unit/awop-04-13-result-continuation.test.ts:447-460 は許可済みコードの安全な診断と private 内容の除去を確認する。
- 報告（未検証）: 観測事実: src/app/api/runner/v1/messages/route.ts:61-91 は transport code を 400、409、503 に写像し、入力 Error の field、message、name、identity や diagnostic を wire に返さない。production で入力 code は上記の内部診断に使用されるが、入力 Error の field、message、name、発行 identity を直接消費する箇所は検索範囲内では確認できない。例外が検証時に同期送出されることと transaction 内の失敗が外へ伝播することは、拒否・rollback のタイミングに関係する。
- 報告（未検証）: 提案: evaluator-input/evaluator-input-contract.ts の内部 parser と各 helper を、成功値または固定 code・任意 field を持つ discriminated union に変更する。各分岐は Error を投げず失敗値を返し、呼び出し側は直ちに同じ失敗を伝播する。既存の外部 validator 呼び出しや proxy 操作の catch は従来と同じ範囲と優先順位で固定失敗値に変換し、最外の予期しない例外は汎用 INPUT_INVALID にする。特に implementationResult と validationResult の catch によるコード上書き、および read/arrayItems の catch 範囲を維持する。これにより外部から投入された Error の code や形を信用せず、WeakSet、偽装可能な構造判定、throw wrapper を使わずに失敗を区別できる。
- 報告（未検証）: 提案: 同ファイルの公開 validateEvaluatorInput は同期 API のまま内部結果を受け、失敗時にその場で Object.assign(new Error(既存の固定メッセージ), { code, field }) を直接 throw する。必要なら既存 name も同じ地点で設定する。成功値の正規化と freeze を維持する。入力 code は直接および workflowStep の cause として残り、task-transport と wire の写像は変更不要。transaction 内では結果値を返して処理を継続せず、この API の例外を transaction の外へ伝播させる。既存の parser 呼び出し側と acceptance の変換は維持できる。
- 報告（未検証）: 互換性境界: createEvaluatorInputError と isEvaluatorInputError は現状 export されているが、src/tests での外部参照は後者の単体テストのみ。削除は内部 TypeScript API の変更なので、そのテストを固定 code と同期例外の確認へ更新する。発行済み Error の独自 identity を公開 API として維持することは提案の対象外であり、指定された範囲外の利用者は確認できない。既存の name、message、field を保持するのは低コストの互換策であり、wire の変更やデータ移行は不要。
- 報告（未検証）: 必要な検証: 既存の evaluator input/result 単体テストに加え、各 code と field、複数の不正条件が重なる場合の優先順位、nested validator 例外の既存マッピング、getter・symbol・追加 key・疎配列・throwing proxy・外部から投げられた偽の code を検証する。acceptance/result/replan/snapshot の上位コードを確認する。production の直接 input 失敗と workflowStep cause の双方で正確な安全診断、409/503 の既存区分、raw cause 非公開を確認する。専用 test DB の integration test では transaction 内失敗時に Result、Evidence、次 Command、認可・安全キューの変更が rollback され、再開時は既存 Result が pending のまま他候補を阻害しないことを確認する。検証前失敗と replay の false も確認する。

## Follow-up

- なし
