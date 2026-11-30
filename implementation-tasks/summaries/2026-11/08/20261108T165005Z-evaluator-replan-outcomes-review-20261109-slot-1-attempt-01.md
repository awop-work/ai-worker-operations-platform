# evaluator-replan-outcomes-review-20261109 実行Summary

- Task: evaluator-replan-outcomes-review-20261109
- Worker: slot-1
- Attempt: 135ffd88-a6be-4115-8130-0ab04a96fb2c
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-08T16:50:05.198Z

## 実行結果

指定された候補は、本番の replan 拒否で診断コードとトランザクションのロールバックを維持する設計です。一方、独自 map を持つ入力配列では互換性差があります。現在の本番呼出元からその差には到達しません。実DBおよび最終 cross-boundary テストは未実行のため、完了判定は保留します。

## 変更Path

- なし

## 検証

- 指定された candidate.patch、validation.json、比較結果、前回 report の SHA-256 照合: 4件とも契約の指定値と一致。
- validation.json の manifest と before/after の6ファイルの SHA-256 照合: 12ファイルすべて一致。読み取り時に Node の環境初期化が一時ファイルを作成できない警告を出したが、ハッシュ照合自体は完了した。
- 候補差分、指定された実装・テスト・要件・比較生成器の読み取り: 実施。テスト、DB、外部接続は実行していない。validation.json は unit 49件成功、対象型検査・lint 成功を記録するが、実DB実行は false。

## Findings

- 報告（未検証）: 互換性差: candidate の after/src/control-server/workflow/evaluator-replan/evaluator-replan-contract.ts:283-294 では、不正 ID の callback が投げる Error は従来の name、code、field、message を持つ Error ではなく、code のない通常の Error。独自 map が callback の例外を捕捉して code を調べる場合、従来は捕捉後に代替配列を返せても、候補では再送出するなど異なる結果になり得る。map が例外を捕捉・変換・再送出する場合の観測可能な挙動は完全には保存されない。通常の Array.prototype.map では先頭の不正値で停止し、後続 getter の予期せぬ例外は再送出される。現在の本番呼出元 after/src/control-server/workflow/task-workflow-production-continuation.ts:442-445 は新しい空配列を渡すため、独自 map の差はこの経路から到達しない。契約が任意の独自 map の互換性も要求するなら、この差を解消し回帰例を追加する必要がある。
- 報告（未検証）: 契約差: classifyEvaluatorResult は成功値を {ok:true,value} に包み、検証失敗を Error throw から {ok:false,code,field} に変更し、createEvaluatorReplanError と isEvaluatorReplanError の export を削除する。指定範囲の本番呼出元は continuation の1箇所で更新されているが、範囲外の利用者や公開契約は確認できない。成功 payload の内容、stale・不正入力のコードと field は確認した範囲で維持される。
- 報告（未検証）: 処理順序: candidate の evaluator-replan-contract.ts:368-420 は Result 検証、現在 identity の解析、project／task／execution／contract の照合、resultId、processed IDs、重複、PASS、分類の順に処理する。identity の各フィールドは先行する不正値で停止し、validateEvaluatorResult 内の例外は従来どおり汎用 Result 不正に変換される。その他の予期せぬ例外は原則として伝播する。
- 報告（未検証）: ロールバックと診断: after/src/control-server/workflow/task-workflow-production.ts:277-302 では Result と Evidence の書込み後、continuation の失敗を transaction callback 内で Error として送出し、その同じ Error のみ transaction 外で failure に戻す。通常の Serializable transaction ではこれらの書込みはロールバックされ、replan 失敗は after/src/control-server/workflow/task-workflow-production-continuation.ts:445 の Supervisor Command 追加より前に返る。src/control-server/runner-transport/task-transport.ts:2835-2856 は failure.code を RESULT_WORKFLOW 診断へ渡すため、従来の EVALUATOR_REPLAN_FAILURE_CLASSIFICATION_REQUIRED は維持され、raw cause は公開されない。DB実行による確認は未了。
- 報告（未検証）: pending retry: src/control-server/workflow/task-workflow-production-continuation.ts:596-623 は既存の pending Result を transaction 内で再処理し、continuation 失敗時に throw してロールバックした後、例外を捕捉して pending のまま残す。新規受信で replan が拒否された場合は Result と Evidence がロールバックされるため、この pending 探索には載らず、送信側の再送が必要となる。
- 報告（未検証）: 比較とテストの限界: 10件の比較は PASS、重複、2種類の stale、必須値欠落、通常の配列 getter と identity の読取順を扱う。生成器 compare-evaluator-replan-20261109.mts は新旧の成功 wrapper と検証エラーを正規化するため、throw と return、Error の属性、独自 map の例外処理の違いは検出しない。新しい unit test は模擬 transaction 自身が配列と command 状態を手動で戻すため、実DBの原子性を証明しない。追加された integration test は Result、Evidence、Command と診断を確認する設計だが、実DBおよび最終 cross-boundary テストは未実行。

## Follow-up

- 専用テストDBで追加された integration test を実行し、最終 snapshot の cross-boundary 検証を行う。
- 独自 map を含む互換性の要否と、指定読取範囲外の export 利用者を確認する。
