# control-map-gate-candidate-review-20261108 実行Summary

- Task: control-map-gate-candidate-review-20261108
- Worker: slot-1
- Attempt: 31b1a7ce-cd56-449c-ad38-ac66f52fe0ac
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-07T22:55:17.175Z

## 実行結果

静的レビューでは、候補パッチによる具体的なトランザクション安全性の回帰は確認できなかった。実DBでの競合・ロールバック検証は未実行であり、21シナリオの比較記録には両バージョンの個別観測が含まれていないため、独立した完全な再照合はできなかった。

## 変更Path

- なし

## 検証

- SHA-256照合: 候補patch、v4 validation、probe、旧validation、equivalence-detailsは指定ハッシュと一致。現行の3製品ファイルと候補beforeはmanifestのbefore値に一致し、候補afterもmanifestに一致。v4と旧候補のsource・unitファイルは同一。
- 保存済み検証結果の確認: 旧validationはbaseline 4件、candidate 8件の成功を記録。v4 validationは追加DBテストのtypecheckとlint成功、DB未実行を記録。テストは依頼どおり実行していない。
- 21シナリオの定義・観測記録の確認: equivalence.jsonは21件一致と記録。equivalence-details.jsonの21件の結果・イベント・呼出しを確認したが、同ファイルは各シナリオにつき1組の観測しか保持しておらず、beforeとafterの個別結果を独立に比較できない。観測はErrorのmessageを比較し、code・nameの変更は比較対象外。

## Findings

- 報告（未検証）: 観測事実: 候補のsrc/control-server/persistence/map-change-approval-gate-repository.tsは入力・project・状態の検査順、reason JSON生成、明示IDと検索によるcreate/reuse、versionを条件にしたCASを維持する。P2002ではcodeを1回、P2034では2回読む順序も維持する。直接callerのsrc/control-server/persistence/map-change-approval-reader.tsは削除されるError型やcodeを参照していない。
- 報告（未検証）: 観測事実: transaction内で発生する入力不正と状態競合には呼出しごとに別のnative Errorを用意し、参照同一性で再送出する。依存側が同じname、message、旧codeを持つ別オブジェクトを投げても内部Errorとは認識されない。P2002/P2034は競合、それ以外はstore unavailableへ変換する。旧カスタムname・codeとexportは削除されるため、messageのみを比較する21件の結果はその契約変更の互換性を証明しない。
- 報告（未検証）: 観測事実: 通常runnerはSerializableトランザクションの拒否後にエラーを変換する。transaction-bound runnerは同じtransaction内でエラーを投げ続け、外側のtransaction callbackまで伝播すればロールバックされる。外側の呼出し側がエラーを捕捉して正常終了する場合までロールバックを保証するものではない。
- 報告（未検証）: 観測事実: 候補のtests/integration/awop-08-09-c0-map-change-approval-version.test.tsの新テストは、同一versionの読取りを同期させて2更新中1成功・1競合と保存versionを確認し、別の外側transactionで作成後の競合を伝播させて作成が巻き戻ることを確認する。後者はbound runnerでのロールバックを検証するが、正常runnerでの後続失敗によるロールバックや全競合パターンを証明しない。
- 報告（未検証）: 未解決: DBテストは実行されていないため、実際のPostgreSQL競合結果、Prismaのエラー変換、ロールバックは未検証。保存済みunit結果もこのレビュー中には再実行していない。

## Follow-up

- 専用テストDBで追加integration testを実行し、skipなしで競合とロールバックを確認する。
- 21シナリオのbeforeとafterの個別観測をそれぞれ保存した証拠が必要なら提示する。
