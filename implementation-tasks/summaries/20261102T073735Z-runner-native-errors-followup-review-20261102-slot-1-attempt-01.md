# runner-native-errors-followup-review-20261102 実行Summary

- Task: runner-native-errors-followup-review-20261102
- Worker: slot-1
- Attempt: 2b3ad330-512f-4aab-8fef-6f871fc6cf83
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-02T07:37:35.848Z

## 実行結果

指定された2件のパッチと直接の呼び出し元・テストを読み取り専用でレビューし、エラーの発生元に関する回帰を2件確認した。ファイルは変更していない。

## 変更Path

- なし

## 検証

- パッチ、関連するsrc・tests、およびrequirementsの静的確認: 完了。テストや実装は実行していない。実行時の再現は未検証。

## Findings

- 報告（未検証）: [P1] CLI表示用エラーの発生元を検証する — src/runtime/runner-task-read-defaults.ts:10。公開されたSymbolをcauseに持つ任意のErrorが表示用ガイダンスと判定される。例えばtaskReadDefaultsやtaskContextの依存先がそのSymbolを使ったErrorを投げると、src/runtime/runner-cli-bridge.ts:140-143はそのmessageをCLIへそのまま出力する。変更前のWeakMapによる識別では依存先が生成したErrorは通過できなかったため、内部詳細の露出と誤った終了コード2につながる。ローカルで生成されたエラー自体の発生元を検証する必要がある。
- 報告（未検証）: [P2] 依存先のcause文字列をCoordinatorエラーとして扱わない — src/runtime/cli-task-coordinator.ts:75。任意のErrorのcauseが既知コードと一致するだけでCoordinatorエラーとして認識される。例えばfinalizer.startがcauseを"SESSION_STALE"とする別のErrorを投げると、同ファイル:800-802は本来のFINALIZER_RESULT_INVALIDへの変換を行わず、そのErrorを再送出する。decisionAnswerやexecution.stopにも同様の経路があり、失敗理由の誤分類や依存先のmessageの伝播を招く。変更前はcauseだけでは認識されなかったため、Coordinatorが生成したエラーと依存先のエラーを区別する必要がある。

## Follow-up

- なし
