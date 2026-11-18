# control-map-gate-candidate-review-20261108 実行Summary

- Task: control-map-gate-candidate-review-20261108
- Worker: slot-1
- Attempt: 3fcd6b81-36d9-455f-8135-1d25769d6be5
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-08T01:33:49.914Z

## 実行結果

読み取り専用レビューでは、指定範囲に候補パッチ固有の具体的な動作回帰を発見しませんでした。これは実装の受入れを意味しません。実DBでの競合・ロールバック検証は未実行です。

## 変更Path

- なし

## 検証

- 指定された候補・検証成果物の SHA-256 照合: 契約で指定されたハッシュはすべて一致。現行の製品ファイル3件と隣接する before ファイルは manifest の before ハッシュに一致し、after ファイルも manifest の after ハッシュに一致。
- 記録済みの unit・型検査・lint 結果の確認: 旧候補の記録は baseline 4件、candidate 8件が成功、skip なし。v4 の記録は追加DBテストの型検査と lint が成功、DB未実行。今回テストは実行していない。
- equivalence-postwrite-details.json の22組の比較: 記録された各 before／after の値、イベント、呼出しは全22組で一致。比較用ソースは Error の message を記録し、name、code、stack、identity を比較していない。生成IDは正規化されている。

## Findings

- 報告（未検証）: 要件上、Map Change Approval は例外的な更新に使い、最初の承認者を Task Assignee とし、古い Map Version を再計算する必要がある（requirements/08-maps.md:102、:148、requirements/07-conflict-and-gates.md:280、対象Ticket）。候補はその判定自体を変更していない。
- 報告（未検証）: candidate.patch と before／after の照合では、入力・Project・既存状態の検査順、reason JSON の履歴と returnRequirements、明示ID／検索による create・reuse、version と OPEN を条件にする updateMany の CAS は維持されている。P2002 は code を1回、P2034 とその他は最大2回読む従来の順序も維持される。CAS件数不一致と P2002／P2034 は conflict、その他の依存先エラーは unavailable に変換される。
- 報告（未検証）: after/src/control-server/persistence/map-change-approval-gate-repository.ts は呼出しごとに内部用 native Error を作り、transaction 内の入力不正と状態競合を参照同一性で識別する。依存先が同じ message や旧 name／code を模倣しても内部 Error として通過しない。Error に独自 metadata、class、global registry は追加されていない。旧公開 error code、型、判定関数と Error の name／stack は変わるため、message の一致を完全な外部互換性の証明とは扱えない。
- 報告（未検証）: 通常 runner は Serializable transaction の callback 内で失敗を throw し、transaction が拒否された後に分類するため、rollback の機会を保つ。bound runner は外側の transaction に例外を伝播するが、実際の rollback は外側の呼出し元が例外を処理せず transaction を失敗させることに依存する。外側 transaction の commit 時に発生するエラーは、この repository の catch の対象外である。
- 報告（未検証）: stateful-rollback-comparison.json は normal と bound の各ケースで、fake の write 後に失敗し rollback、保存 version 4 を記録する。ただし成果物には各モードにつき一つの観測しか表示されず、before／after の個別値や fake 実装はこのファイル単独では検証できない。22組の別記録の postwrite ケースも fake transaction の挙動であり、実DBの証明ではない。
- 報告（未検証）: 新しい integration test は、両 transaction が同じ既存行を読んだ後の競合について、成功1件、もう1件の conflict、保存 version 1 を確認する設計。別の bound transaction では create 後の対象不一致による例外を外側に伝播させ、作成行が残らないことを確認する。後者は更新後の合成障害や、正常返却後に外側が例外を握りつぶすケースを検証しない。実行されていないため、実際の競合・rollback は未確認。
- 報告（未検証）: src/control-server/persistence/map-change-approval-reader.ts:1214 の直接呼出し元は APPROVAL_REQUIRED の場合に repository を await し、失敗を catch せず伝播する。map-gate-consumer-trace-20261108.json は静的TS／TSX参照の記録で、削除される識別子への該当参照を対象 source と更新予定 unit test に限定している。実行時の全経路、動的参照、外部利用者の不在は証明しない。

## Follow-up

- 別途、専用テストDBで追加 integration test を実行し、skip なしの競合結果と rollback を確認する。
