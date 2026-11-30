# runner-task-error-native-review-r2-20261102 実行Summary

- Task: runner-task-error-native-review-r2-20261102
- Worker: slot-1
- Attempt: 3daf87e8-1e98-4024-81b2-49ad1e2cc1e8
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-02T11:16:36.676Z

## 実行結果

指定候補を現行ソースと先行レポートに照合した。55件の直接throwとメッセージは維持され、本番の分類関数は削除されている。セッション、認可、再送の制御フローに差分はない。一部の依存先例外は正規化されず伝播するため、テスト用のメッセージ分類は例外の発生元を証明できない。

## 変更Path

- なし

## 検証

- baseline.jsonとのSHA-256照合: 現行の対象4ファイルはすべてbaselineと一致した。
- 現行コードの55件を機械的に直接throwへ置換し候補と比較: 55件すべてで登録コードとメッセージ参照が一致し、分類関数の削除を加えた変換結果は候補ファイルと完全一致した。メッセージ表にも変更はない。
- 指定されたRunner、Control Plane、Web、ProtocolのソースとRunnerテストで分類関数の参照を検索: 現行の消費先は対象のunit testとintegration harnessのみ。候補ではそれらがtest fixtureへ移行され、本番分類関数は削除されている。
- 要件および例外、session、Finalizer、journal、再送経路の静的確認: 差分による認可または再送制御の回帰は確認されなかった。テストや実装は実行していない。

## Findings

- 報告（未検証）: 観察: 候補のsrc/runtime/cli-task-coordinator.tsでは、Finalizer実行、認可コールバック、decision answerなどの既存catchは固定メッセージのErrorへ正規化する。一方、journal.read、journal.write、journal.markSentやwaiting.setWaitingなどには依存先例外がそのまま伝播する経路がある。すべての依存先例外が正規化されるわけではなく、この挙動は現行から変わっていない。
- 報告（未検証）: 観察: 候補のtests/fixtures/runner-cli-task-error.ts:22は、Errorのown messageから診断コードを推定し、発生元を証明しないと明記している。同じメッセージを持つ依存先ErrorはCoordinatorの診断コードに一致し、発行後にmessageが変更されると分類が変わるか失われる。tests/integration/parent-cli-task-gate/parent-cli-runner-http.ts:490ではこの推定が失敗reasonCodeに使われるため、診断やテストassertionが誤った原因を示し得る。確認した範囲では本番の認可や再試行判断には使われていない。
- 報告（未検証）: 観察: セッション照合、古いセッションでの停止、Finalizer認可、journal replayおよびdecision answerの分岐は変更されていない。requirements/05-local-runner.md:143の重複防止とrequirements/04-workflow.md:176の手動Finalizer認可に関し、この差分による実行経路上の回帰は確認されなかった。
- 報告（未検証）: 提案: メッセージ診断の限界を受け入れる場合、同一メッセージの依存先Errorとmessage変更後の挙動をテストで明示すると、診断コードを発生元の証明と誤解しにくい。

## Follow-up

- なし
