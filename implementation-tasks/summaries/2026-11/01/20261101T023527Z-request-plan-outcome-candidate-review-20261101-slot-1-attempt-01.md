# request-plan-outcome-candidate-review-20261101 実行Summary

- Task: request-plan-outcome-candidate-review-20261101
- Worker: slot-1
- Attempt: 2f06cdc4-ff65-4004-9bd7-391ab5a5407a
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-01T02:35:27.618Z

## 実行結果

読み取り専用レビューでは、候補に実装上の回帰は確認されませんでした。既存ポートとworkflow成功時のCREATEDが復元され、保存層の再送・admission経路も維持されています。一方、追加されたunit testにはworkflowSourceの受け渡しを検出できない不足があります。

## 変更Path

- なし

## 検証

- 候補manifest・patch・候補ファイル・現行ファイルのSHA-256確認、差分および対象コードの静的照合: 指定されたmanifestとpatchのハッシュ、および全候補ファイルのafterハッシュが一致。storageの現行ハッシュはmanifestのbeforeと異なり、別のfollowup候補を基準とすることも確認。
- テスト・DB・ネットワーク: タスク契約に従い未実行。実行結果や統合環境での成否は確認していない。

## Findings

- 報告（未検証）: 【P2・テスト不足】候補のtests/unit/awop-09-21-c2-request-plan-control.test.ts:603付近と:666付近では、repository.createのstubがinput.workflowSourceを確認せず、毎回同じplanを返す。したがってrequest側がworkflowSourceを誤って渡さなくなっても、新しいCREATEDのassertionは通る。tests/integration/awop-04-03-r9-task-plan-proposal-graph.test.ts:329-351はworkflowSourceをrepositoryへ直接渡すため、この層間の欠落を検出しない。workflowSourceのrequesterUserId、restoreGeneration、proposalがcreateへ渡ることを既存stubで検証することを提案する。実DBによる現在の認可とadmissionの統合検証は別途必要。
- 報告（未検証）: 【観察】候補src/control-server/request/request-plan-control.ts:1970付近はworkflowでも既存のcreateポートを呼び、成功時にCREATEDを返す。追加unit testのstubにはcreateWithReplayがないため、現行コードの必須化によるUNAVAILABLEは静的に見て検出できる。ただしstubは実際の永続再送を再現していない。
- 報告（未検証）: 【観察】候補src/control-server/persistence/task-plan-repository.ts:193付近とtask-plan-repository-storage.ts:950付近では、transaction内のscope確認、既存Plan・Task・依存関係照合、およびreplayed: trueのadmission呼び出しを維持し、返却ラベル用callbackのみを除去している。非workflowのlocal／永続replayとrejectExisting分岐も差分上は維持される。
- 報告（未検証）: 【観察】既存integration testはrepositoryの再送で同一Plan IDとadmission、ID・依存関係の不一致、保存件数を確認する。requirements/03-request-contract.md:96は現在のMembership等の検査を、requirements/10-deployment-and-quality.md:112は再送時の重複防止を要求する。候補の差分からこれらの安全処理の削除は確認されないが、実行による認可・原子性の証明は行っていない。
- 報告（未検証）: 【保守性】対象範囲の参照ではcreateWithReplayと通知callbackは候補で整理され、不要な旧経路は確認されなかった。追加テストは既存ファイルの既存ケースに収まり、今回の差分から独立したファイル分割を要する負担は確認されなかった。

## Follow-up

- workflowSourceの引き渡しをunit testで検証し、許可された検証環境で対象テストと必須のDB・認可・transaction検証を実行する。
