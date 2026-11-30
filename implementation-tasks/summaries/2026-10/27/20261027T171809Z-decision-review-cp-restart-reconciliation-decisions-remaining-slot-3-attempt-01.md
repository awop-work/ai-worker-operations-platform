# decision-review-cp-restart-reconciliation-decisions-remaining 実行Summary

- Task: decision-review-cp-restart-reconciliation-decisions-remaining
- Worker: slot-3
- Attempt: 47fa9e18-6837-4fc2-8a3d-ae1ef45aef3d
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-10-27T17:18:09.044Z

## 実行結果

静的レビューの結果、指定された判断軸の整理に未完了箇所が2件あります。挙動の回帰は差分から確認されていませんが、実行時動作とDB上の競合は未検証です。Target acceptanceの判定は別扱いとします。

## 変更Path

- なし

## 検証

- shasum -a 256（指定された前後のsourceとunit test）: 指定された全6個のSHA-256接頭辞に一致。D2 unit testは前後で同一。
- diff -u（指定された前後のsourceとR7 unit test）: sourceの判断条件と共通result helperへの変更、およびfence getterとreceiverを確認するunit testの追加を確認。
- 静的確認: Ticket、対象source、共有reservation-result owner、対象unit／integration testの範囲を確認。契約に従い、test、build、DB、ネットワークは実行していない。

## Findings

- 報告（未検証）: [要対応] src/control-server/workflow/controller-restart-reconciliation.ts:359 — targetのProject／Task、Execution／Claim、Runner／sessionは分かれていますが、restore generation、attempt、statusは同じOR条件に残っています。これらは別の変更理由を持つ判断軸であり、指定された各軸の独立した確認を満たしていません。既存の値の読み取り順と受理・拒否を保ちつつ、各軸を独立したguardにすることを提案します。
- 報告（未検証）: [要対応] src/control-server/workflow/controller-restart-reconciliation.ts:455 および :572 — reservation fenceでは2つのID listを一つの条件にまとめ、その内側にstatusとwrite permissionの条件を置いています。外部書込み判定でもstatusとpermissionを一緒に判定し、pending ExecutionとReservationを入れ子にしています。指定された『混在やnested conditionalに隠れない』整理は未完了です。各判断を平坦に分け、入力propertyの先行読み取り、undefined配列の従来の扱い、拒否結果を維持することを提案します。これは保守性と依頼された整理範囲の指摘であり、実行時の安全性欠陥を確認したものではありません。
- 報告（未検証）: [観察] reservationFenceResultはstartとreconcileAllで共有され、resultのfenceを2回読む動作を維持しています。追加testはその読み取り順、live fence、注入portのreceiverを検査しています。共有reservation-result ownerのresolvedMutation／currentMutationも確認しました。
- 報告（未検証）: [限界] 差分上、aliasの先行読み取り、許容値、targetの並べ替え・重複排除、in-flight／retry、generationおよび外部書込みfenceの周辺処理は変更されていません。ただし静的比較は実行時の等価性やDBの原子性を証明せず、専用DB integration testの成功・skip状態も確認していません。

## Follow-up

- 上記2箇所の判断軸を整理した後、既存の読み取り順と副作用を保ったまま、対象unit testと必須の専用DB integration testを別途検証してください。
