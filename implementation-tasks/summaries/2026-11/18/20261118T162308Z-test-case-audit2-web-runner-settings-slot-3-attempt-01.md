# test-case-audit2-web-runner-settings 実行Summary

- Task: test-case-audit2-web-runner-settings
- Worker: slot-3
- Attempt: 409ffbc6-f7cb-4db5-aecc-b1e21e56ecc4
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-11-18T16:23:08.023Z

## 実行結果

固定コミット bf75211f7c29143edc6ad84e885b56c76a5d126a の指定28宣言を照合した。製品経路のない旧Runner設定コンポーネントとAPIのテスト、HTTP JSONでは発生しない入力を前提とするテスト、完全重複のテストは削除可能と判断した。ファイルの変更やテスト実行は行っていない。

## 変更Path

- なし

## 検証

- CASE|tests/runner-settings/api.test.ts|33,51,63|削除可|旧APIは旧PersonalRunnerSettings専用でsrc内に実際の呼び出し元がない。現在の設定取得は別APIを使い、これらの故障は現行画面に到達しない|src/app/runner-settings/runner-settings-api.ts:30、src/app/runner-settings/runner-settings.tsx:201、src/app/current-user/current-user-api.ts:443、tests/current-user/api.test.ts:191: 判定済み
- CASE|tests/runner-settings/logic.test.ts|26|統合後削除可|現行導入画面が利用するのはOSのfallbackであり、他のpolicy文字列は画面から参照されない。配布情報なしの場合の対応OS表示をsetupの240行のケースに追加してから削除する|src/app/runner/setup/RunnerSetupActions.tsx:98、tests/runner-setup/interaction.integration.test.ts:240、spec/requirements/05-local-runner.md:34: 判定済み
- CASE|tests/runner-settings/logic.test.ts|49|残す|正常な配布メタデータの受理とchecksum正規化が壊れると取得可能な配布が拒否されるか不正な値が伝播する。setup画面のテストは検証済みDTOを直接注入するためparserの代替にならない|src/app/runner-settings/runner-settings-logic.ts:389、src/app/runner/setup/RunnerSetupActions.tsx:102、tests/runner-setup/interaction.integration.test.ts:133: 判定済み
- CASE|tests/runner-settings/logic.test.ts|58|残す|外部URL、ZIP、path traversal、不正checksumや未対応OSを含む配布情報を受理すると不適切な配布物を案内し得る。107行はURL中心でchecksum等を網羅しない|src/app/runner-settings/runner-settings-logic.ts:365、src/app/runner-settings/runner-settings-logic.ts:389、tests/runner-settings/logic.test.ts:107、spec/requirements/13-decisions.md:117: 判定済み
- CASE|tests/runner-settings/logic.test.ts|85|残す|対応CPU、OS、runtime、署名、notarizationの検証が壊れると未対応または未確認の配布物を提示し得る。58行のWindowsと署名の例だけでは各条件を確認できない|src/app/runner-settings/runner-settings-logic.ts:400、tests/runner-settings/logic.test.ts:58、spec/requirements/05-local-runner.md:34: 判定済み
- CASE|tests/runner-settings/logic.test.ts|107|残す|エンコードされた移動先や不正なURLが配布リンクへ通ると不適切な場所へ誘導し得る。58行は複数のraw・decoded経路を網羅しない|src/app/runner-settings/runner-settings-logic.ts:360、tests/runner-settings/logic.test.ts:58、spec/requirements/13-decisions.md:117: 判定済み
- CASE|tests/runner-settings/logic.test.ts|136|削除可|accessor、継承property、Proxyは通常のHTTP JSON応答として到達しない。実際に取得するメタデータの値検証は別ケースで確認される|src/app/current-user/current-user-api.ts:443、src/app/runner-settings/runner-settings-logic.ts:389、tests/runner-settings/logic.test.ts:58: 判定済み
- CASE|tests/runner-settings/logic.test.ts|156|削除可|組込みdecodeURIComponentを差し替えて偽の例外を送出する条件は通常の配布応答では発生しない。不正エンコードの実際の失敗は107行で確認される|src/app/runner-settings/runner-settings-logic.ts:373、tests/runner-settings/logic.test.ts:107: 判定済み
- CASE|tests/runner-settings/logic.test.ts|167|削除可|対象ラベル関数の使用先は現行画面から参照されない旧RunnerSettingsコンポーネントに限られ、同名のdashboard関数は別実装である|src/app/runner-settings/runner-settings.tsx:42、src/app/project-dashboard/project-dashboard-logic.ts:1359、src/app/current-user/CurrentUserMenu.tsx:113: 判定済み
- CASE|tests/runner-settings/logic.test.ts|175|残す|CLI状態と理由の不整合や余分な情報を受け入れると、本人のRunner応答が誤った状態や不要な情報を含んで通る。正常な設定済み値だけを確認する近接テストでは異常組合せを代替できない|src/app/runner-settings/runner-settings-logic.ts:227、src/app/runner-settings/runner-settings-logic.ts:468、tests/current-user/api.test.ts:191: 判定済み
- CASE|tests/runner-settings/logic.test.ts|218|削除可|接続状態の全組合せを同じparserと同じ入力で検証するテストがあり、矛盾した状態の誤受理を引き続き検出できる|src/app/runner-settings/runner-settings-logic.ts:313、tests/current-user/api.test.ts:447: 判定済み
- CASE|tests/runner-settings/logic.test.ts|243|統合後削除可|project範囲とRunner projectionは現行API側で確認されるが、有効な配布metadataがprojectionを通過する確認は同テストにない。tests/current-user/api.test.ts:191に有効配布metadataの入力とreleaseの検証を追加してから削除する|src/app/runner-settings/runner-settings-logic.ts:506、tests/current-user/api.test.ts:191、tests/current-user/api.test.ts:244: 判定済み
- CASE|tests/runner-settings/render.integration.test.ts|18,36|削除可|対象RunnerSettingsコンポーネントは現行画面から参照されない。現行導入画面の接続状況と取得導線は別のコンポーネントで表示される|src/app/runner-settings/runner-settings.tsx:106、src/app/help/runner/setup/page.tsx:24、src/app/runner/setup/RunnerSetupActions.tsx:132: 判定済み
- CASE|tests/runner-settings/interaction.integration.test.ts|57,85|削除可|対象の再取得とProject切替は現行画面から参照されない旧PersonalRunnerSettingsの独立したhookを対象とする。現行画面は別hookを使用する|src/app/runner-settings/runner-settings.tsx:153、src/app/runner/setup/personal-runner-resource.ts:30、tests/runner-setup/interaction.integration.test.ts:569: 判定済み
- CASE|tests/runner-setup/interaction.integration.test.ts|133|残す|導入画面で明示操作前にコードを発行せず、取得リンク・コード・接続状況更新を利用できることを確認する。故障すると導入操作が成立しない|src/app/runner/setup/RunnerSetupActions.tsx:102、src/app/runner/setup/RunnerSetupActions.tsx:203、src/app/runner/setup/RunnerSetupActions.tsx:285、spec/requirements/05-local-runner.md:34: 判定済み
- CASE|tests/runner-setup/interaction.integration.test.ts|223|残す|Project指定がない、または不正な場合にAPI呼出しを抑止し選択へ誘導する。294行はページの案内を確認するがAPI未呼出しを検証しない|src/app/runner/setup/RunnerSetupActions.tsx:297、tests/runner-setup/interaction.integration.test.ts:294: 判定済み
- CASE|tests/runner-setup/interaction.integration.test.ts|240|残す|発行失敗後の再試行、二重発行防止、期限切れコードの消去が壊れると登録をやり直せない、または期限切れの値を使わせる|src/app/runner/setup/RunnerSetupActions.tsx:183、src/app/runner/setup/RunnerSetupActions.tsx:203: 判定済み
- CASE|tests/runner-setup/interaction.integration.test.ts|294|残す|URLのProject指定が欠落・重複・不正でも導入手順と戻り先を表示する。223行は子コンポーネントを直接呼ぶためページのsearchParams処理を代替しない|src/app/help/runner/setup/page.tsx:13、src/app/runner/setup/RunnerSetupActions.tsx:303、tests/runner-setup/interaction.integration.test.ts:223: 判定済み
- CASE|tests/runner-setup/interaction.integration.test.ts|359|残す|コピー操作で選択した接続先またはコードを渡し、権限拒否時に手動コピーを案内する。壊れると誤った値を貼り付けるか登録を進められない|src/app/runner/setup/RunnerSetupActions.tsx:232、src/app/runner/setup/RunnerSetupActions.tsx:263: 判定済み
- CASE|tests/runner-setup/interaction.integration.test.ts|406|残す|再発行中の古いコピーや複数コピーの完了順が逆転すると、現在の値について誤った成功・失敗通知を表示し得る|src/app/runner/setup/RunnerSetupActions.tsx:203、src/app/runner/setup/RunnerSetupActions.tsx:232、tests/runner-setup/interaction.integration.test.ts:359: 判定済み
- CASE|tests/runner-setup/interaction.integration.test.ts|452|残す|期限到来や画面離脱とコピー完了が競合すると期限切れ値のコピーや古い成功通知が残り得る。406行の再発行競合とは無効化条件が異なる|src/app/runner/setup/RunnerSetupActions.tsx:166、src/app/runner/setup/RunnerSetupActions.tsx:183、src/app/runner/setup/RunnerSetupActions.tsx:232、tests/runner-setup/interaction.integration.test.ts:406: 判定済み
- CASE|tests/runner-setup/interaction.integration.test.ts|521|残す|オンライン・一時停止・切断とProject接続の組合せで接続結果を表示する。故障すると実際の接続状況を誤認し、確認結果の読み上げも失われ得る|src/app/runner/setup/RunnerSetupActions.tsx:125、src/app/runner/setup/RunnerSetupActions.tsx:132、spec/requirements/05-local-runner.md:58: 判定済み
- CASE|tests/runner-setup/interaction.integration.test.ts|569|残す|初回取得と更新中、取得失敗、利用不可、空一覧、復旧を区別する。古い成功表示を残すと接続を誤認し、失敗後の再確認も妨げられる|src/app/runner/setup/RunnerSetupActions.tsx:132、src/app/runner/setup/personal-runner-resource.ts:40: 判定済み
- CASE|tests/runner-setup/interaction.integration.test.ts|633|残す|Project切替後に前の取得が遅れて完了しても現在の接続表示を上書きしないことを確認する。ただしテストはshimの制約でkey付き再mountを手動再現し、Reactの実際のreconciliation自体は検証しない|src/app/runner/setup/RunnerSetupActions.tsx:311、src/app/runner/setup/personal-runner-resource.ts:40、tests/runner-setup/interaction.integration.test.ts:643: 判定済み

## Findings

- 報告（未検証）: 指定28宣言をそれぞれ1回報告した。旧Runner設定の削除可能という判断は、固定コミットのsrc内で現行の利用元が見つからなかったことに基づく。
- 報告（未検証）: 配布形式について、spec/requirements/13-decisions.md:117 と requirements/05-local-runner.md:34 はDMGを指定する一方、requirements/12-acceptance-scenarios.md:317 と requirements/11-release-plan.md:39 にはZIPの記載が残る。形式の最終整合は本監査では未解決。
- 報告（未検証）: テストは実行していない。契約は読み取り専用で、隔離環境の準備なしの実行を禁止している。

## Follow-up

- 配布形式に関する要件文書間の不一致を仕様所有者が解消する。
- 統合後削除可のケースは、記載した代替assertionを追加・確認してから削除する。
