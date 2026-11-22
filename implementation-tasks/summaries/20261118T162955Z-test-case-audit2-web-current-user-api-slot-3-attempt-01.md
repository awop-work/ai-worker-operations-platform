# test-case-audit2-web-current-user-api 実行Summary

- Task: test-case-audit2-web-current-user-api
- Worker: slot-3
- Attempt: 755ddb93-6e98-4654-9af8-c1dc6885409b
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-11-18T16:29:55.674Z

## 実行結果

固定コミット bf75211f7c29143edc6ad84e885b56c76a5d126a の指定25宣言をそれぞれ判定した。残す18件、削除可4件、必要な検証を移してから削除可3件。読み取り専用で照合し、テストは実行していない。

## 変更Path

- なし

## 検証

- CASE|tests/current-user/api.test.ts|17|削除可|登録削除時のIDエンコードとCSRF伝達が壊れると誤った対象への要求や削除失敗につながるが、31行が同じID・tokenを使い実transportまで検証する|tests/current-user/api.test.ts:31; src/app/current-user/current-user-api.ts:425: 判定済み
- CASE|tests/current-user/api.test.ts|31|残す|登録削除の既定client接続が壊れると画面からDELETEできない。adapterから既定fetchまで、対象・メソッド・cookie・CSRFを通して検証する|src/app/current-user/RunnerRegistrationRemoval.tsx:64; src/app/current-user/current-user-api.ts:425; tests/api-client.test.ts:91: 判定済み
- CASE|tests/current-user/api.test.ts|52|残す|削除要求の401・403・404・障害や通信例外を誤分類すると、認証や再試行の案内が誤る|src/app/current-user/current-user-api.ts:425; src/app/current-user/RunnerRegistrationRemoval.tsx:70; tests/api-client.test.ts:121: 判定済み
- CASE|tests/current-user/api.test.ts|69|残す|CSRF tokenが不正またはtransportがない場合、削除成功を装わず要求を止める必要がある。31行の正常経路では検出できない|src/app/current-user/current-user-api.ts:425; src/app/current-user/RunnerRegistrationRemoval.tsx:74: 判定済み
- CASE|tests/current-user/api.test.ts|83|残す|本人情報の正常応答からIDまたは表示名が欠落・誤変換されると本人表示や利用者に紐づく処理に影響する|src/app/current-user/current-user-api.ts:207; src/app/current-user/CurrentUser.tsx:53; tests/current-user/api.test.ts:117: 判定済み
- CASE|tests/current-user/api.test.ts|94|残す|本人IDや表示名が欠落・空・不正な応答を正常扱いすると、表示や本人識別に不正な値が渡る|src/app/current-user/current-user-api.ts:207; src/app/current-user/CurrentUser.tsx:53: 判定済み
- CASE|tests/current-user/api.test.ts|108|削除可|不正なuserIdを持つオブジェクトのgetterを特定順序で読むこと自体は利用者に必要な振る舞いではない。実transportのJSONにはgetterがなく、不正値の拒否は94行が検証する|src/browser/api-client.ts:79; src/app/current-user/current-user-api.ts:207; tests/current-user/api.test.ts:94: 判定済み
- CASE|tests/current-user/api.test.ts|117|残す|本人取得先や401・403・障害の変換が壊れると、表示できないか、認証切れと別の障害を混同する|src/app/current-user/current-user-api.ts:230; src/app/current-user/current-user-api.ts:473; src/app/current-user/CurrentUser.tsx:53: 判定済み
- CASE|tests/current-user/api.test.ts|153|統合後削除可|通信例外を認証切れと誤認するとログイン誘導される。getterを持つ成功JSONや結果は実transportでは生じないが、fetch例外は実際に起こり得るため、117行に例外時UNAVAILABLEのassertionを移してから削除する|src/browser/api-client.ts:57; src/browser/api-client.ts:79; src/app/current-user/current-user-api.ts:473; src/app/current-user/CurrentUser.tsx:62: 判定済み
- CASE|tests/current-user/api.test.ts|171|残す|failureの判定を誤ると認証切れや再試行可否の表示が変わる。正常な構造化failureの認識と、例外やaccessorをfailureと誤認しない境界を検証する|src/app/current-user/current-user-api.ts:146; src/app/current-user/CurrentUser.tsx:152; src/app/current-user/CurrentUser.tsx:165: 判定済み
- CASE|tests/current-user/api.test.ts|179|削除可|200の不正JSONはINVALID_RESPONSEになるが、そのstatus 200は確認した製品利用箇所で表示や認証切れ判定に使われない。transport側の不正JSON処理と画面側の失敗処理は別途存在する|src/browser/api-client.ts:79; src/app/current-user/current-user-api.ts:230; src/app/current-user/CurrentUser.tsx:96; tests/api-client.test.ts:261: 判定済み
- CASE|tests/current-user/api.test.ts|184|削除可|例外メッセージがCONFLICTという人工的な条件の読み取りは製品のHTTP経路にない。実際の409は498行、通信例外時の画面回復は画面側で扱う|src/browser/api-client.ts:67; src/app/current-user/current-user-api.ts:395; src/app/current-user/RunnerAvailabilityControl.tsx:173; tests/current-user/api.test.ts:498: 判定済み
- CASE|tests/current-user/api.test.ts|191|残す|本人Runnerの取得先、project照合、非許可フィールド拒否が壊れると別projectの状態を表示したり不正なprojectionを受け入れる。別adapterのテストだけではこのadapterの接続を保証しない|src/app/current-user/current-user-api.ts:443; src/app/runner-settings/runner-settings-logic.ts:522; tests/runner-settings/api.test.ts:33; tests/runner-settings/logic.test.ts:243: 判定済み
- CASE|tests/current-user/api.test.ts|283|統合後削除可|本人Runner設定の401・403・不正応答・通信例外の変換が壊れると適切な失敗表示ができない。getterの読み取り順は不要なので、各通常データ値の結果と通信例外を191行へ移してから削除する|src/app/current-user/current-user-api.ts:237; src/app/current-user/current-user-api.ts:443; tests/current-user/api.test.ts:191: 判定済み
- CASE|tests/current-user/api.test.ts|310|残す|ログアウト時にCSRF tokenが渡らない、欠落時に進む、例外を成功扱いする場合、ログアウト失敗や誤った状態表示につながる|src/app/current-user/current-user-api.ts:303; src/app/current-user/current-user-api.ts:482; tests/current-user/interaction.integration.test.ts:246: 判定済み
- CASE|tests/current-user/api.test.ts|338|残す|Pairing Codeの発行先・body・CSRFや応答の検証が壊れると登録できない、または不正な接続先を利用者に提示する|requirements/05-local-runner.md:40; src/app/current-user/current-user-api.ts:344; src/app/current-user/current-user-api.ts:451; src/app/runner/setup/RunnerSetupActions.tsx:203: 判定済み
- CASE|tests/current-user/api.test.ts|376|残す|発行要求の認証・CSRF・障害の変換が壊れると登録画面の回復案内が誤る。token欠落時も要求を進めず失敗を返す必要がある|src/app/current-user/current-user-api.ts:243; src/app/current-user/current-user-api.ts:451; src/app/runner/setup/RunnerSetupActions.tsx:216: 判定済み
- CASE|tests/current-user/api.test.ts|395|統合後削除可|削除404やPairingの400・不正応答の変換が壊れると失敗の案内が誤る。getterの読み取り順は不要なので、通常のfailure値による結果を52行と376行へそれぞれ移してから削除する|src/app/current-user/current-user-api.ts:243; src/app/current-user/current-user-api.ts:425; tests/current-user/api.test.ts:52; tests/current-user/api.test.ts:376: 判定済み
- CASE|tests/current-user/api.test.ts|425|残す|Runnerの意思・実効状態・理由の組合せを誤って受け入れると、未準備や停止中を利用可能と表示し得る|requirements/05-local-runner.md:58; requirements/05-local-runner.md:60; src/app/current-user/current-user-api.ts:54; src/app/current-user/RunnerAvailabilityControl.tsx:174: 判定済み
- CASE|tests/current-user/api.test.ts|447|削除可|接続状態の矛盾を受け入れるとRunner状態を誤表示するが、同じparser・全組合せ・返却値・凍結をrunner-settings側が検証する|tests/runner-settings/logic.test.ts:218; src/app/runner-settings/runner-settings-logic.ts:315: 判定済み
- CASE|tests/current-user/api.test.ts|470|残す|本人Runnerへの取得・更新先、versionまたはCSRFが誤ると状態取得や競合を考慮した停止・再開ができない。520行は実transportを確認するがAPIの戻り値をassertしていない|src/app/current-user/current-user-api.ts:395; src/app/current-user/RunnerAvailabilityControl.tsx:187; tests/current-user/api.test.ts:520: 判定済み
- CASE|tests/current-user/api.test.ts|485|残す|別Runnerの応答、不正version、未知状態、余分な秘密フィールドを受け入れると誤表示や誤った更新につながる。425行の状態組合せ以外の境界も含む|src/app/current-user/current-user-api.ts:69; src/app/current-user/RunnerAvailabilityControl.tsx:187; tests/current-user/api.test.ts:425: 判定済み
- CASE|tests/current-user/api.test.ts|498|残す|取得・更新のHTTP状態を誤変換すると認証案内や競合時の再取得が機能しない。409は自動再送せず状態を再取得する分岐に直結する|src/app/current-user/current-user-api.ts:99; src/app/current-user/RunnerAvailabilityControl.tsx:202; tests/current-user/interaction.integration.test.ts:949: 判定済み
- CASE|tests/current-user/api.test.ts|508|残す|CSRF欠落や不正versionで更新要求を送ると安全な失敗と競合防止の前提が崩れる。このケースは送信されないことも確認する|src/app/current-user/current-user-api.ts:406; src/app/current-user/RunnerAvailabilityControl.tsx:193: 判定済み
- CASE|tests/current-user/api.test.ts|520|残す|Availability adapterと実Browser API Clientの接続が壊れると、正しいadapter単体結果でもcookie・CSRF・version付きの要求が届かない|src/app/current-user/current-user-api.ts:395; src/browser/api-client.ts:52; tests/current-user/api.test.ts:470: 判定済み

## Findings

- 報告（未検証）: 観測: 447行は tests/runner-settings/logic.test.ts:218 と同じ入力組合せと結果を検証する。
- 報告（未検証）: 提案: 153、283、395行は、各CASEに示した実際に起こり得る失敗のassertionを既存ケースへ移してから削除する。getterの読み取り順の維持は代替条件に含めない。
- 報告（未検証）: 未解決事項: なし。仕様への参照は依頼で指定された requirements の範囲で照合した。

## Follow-up

- なし
