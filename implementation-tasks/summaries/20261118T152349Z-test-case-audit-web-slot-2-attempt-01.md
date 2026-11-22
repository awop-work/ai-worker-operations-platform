# test-case-audit-web 実行Summary

- Task: test-case-audit-web
- Worker: slot-2
- Attempt: 227405e7-6e41-43af-9419-6a03ac92dd3e
- Outcome: partial
- Execution Repository: web
- Updated At: 2026-11-18T15:23:49.761Z

## 実行結果

固定 main bf75211f7c29143edc6ad84e885b56c76a5d126a の読み取り監査を一部実施した。個別に確認した17ケースのうち、削除可10、残す5、保留2。未調査ケースが多数あるため、これはWeb全体の候補総数ではない。ファイルは変更していない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD; git status --short; git rev-parse bf75211f7c29143edc6ad84e885b56c76a5d126a: HEADは指定コミットと一致し、statusに変更は表示されなかった。
- package.json、.github/workflows/ci.yml、対象テストと要件の読み取り: 既定testはコンパイル後にdist-test/tests/*.test.jsを実行し、CIはnpm run checkを実行する。テスト実行やブラウザー起動はしていない。

## Findings

- 報告（未検証）: 入口: package.jsonのtestは直下globを使う。tests/request-contract-approval-scope.test.ts:1はloaderを登録してtests/request-contract-approval/scope.integration.test.tsをimportする入口であり、既定testとCIに本体を直接登録してloaderを維持するまでは削除不可。入口移設後は統合後削除可。先行判定docs/audits/2026-11-18/test-retention-decisions.mdも同条件を記録している。
- 報告（未検証）: 削除可・Preview fixture自己検証10件: tests/preview/fixtures.test.ts:21「preview catalog covers role and state switches for the real project screens」、:57「preview catalog covers the empty Project boundary, private Request detail, and saved Maps」、:90「preview dashboard uses Japanese approval titles and contract-aligned AI usage copy」、:101「approval fixture contains multiple real Human Gate payloads with different targets」、:108「approval projections follow the selected role in detailed and dashboard task data」。各ケースが失敗するのは主に合成カタログ、合成表示文、合成Gateやrole別投影を変更した場合で、実製品の認可やProject分離は呼ばない。削除するとPreviewの指定サンプル構成の検査は失われるが、製品操作・Server認可を検証するGateの代替ではない。
- 報告（未検証）: 削除可・Preview fixture自己検証の続き: tests/preview/fixtures.test.ts:135「participant fixture contains only public role data for the settings member response」、:145「empty and failure fixtures are explicit API states」、:156「auth fixture exposes the C2 user identity DTO」、:163「preview logout fixture drops the authenticated project selection」、:205「project settings access is Admin-only」。それぞれ合成参加者データ、合成empty/error、固定identity、合成session、Preview専用role判定の変更で失敗する。失うのはPreviewデータと模擬sessionの保証であり、実HTTP応答、ログアウト、認可の検証ではない。特に:205のAdmin判定を実Serverの認可安全網として扱えない。
- 報告（未検証）: 保留2件: tests/preview/fixtures.test.ts:173「settings fixtures expose versioned automation and one owner-scoped Runner per role」は実製品のparsePersonalRunnerSettingsも呼ぶため、Preview値の自己検証部分を削除できても、parserの同等入力を検証する独立ケースの照合が必要。:211「fixture text contains synthetic identifiers only」はPreviewデータへの実URL・ローカルパス等の混入を検出するため、単にfixture対象という理由では削除判定できない。Previewの利用目的と同等の情報混入防止Gateは未確認。
- 報告（未検証）: 残す: tests/project-settings/api.test.ts:17「Project Settings failure classification does not invoke untrusted accessors」はmessage/causeのgetterを実行する実装変更で失敗し、副作用や例外を伴う非信頼エラーの分類を検出する。:27「Project Settings rejects ordinary Error tags and copies recognized failures safely」は一般Errorの誤分類やprivateDetailを保持した例外の再送出を検出する。両者はgetter非実行とエラーの安全な複製という異なる観測であり、片方だけでは代替できない。
- 報告（未検証）: 残す: tests/project-settings/api.test.ts:192「project settings navigation access is limited to an enabled Project Admin」は有効Admin、無効Member、403時のナビゲーション判定を観測する。削除すると利用者への設定導線の誤表示を検出しにくくなる。ただしこれは偽API応答に対するWebの表示判定であり、Control Planeの認可やProject分離を証明しない。
- 報告（未検証）: 残す: tests/request-contract-approval/scope.integration.test.ts:171「conversation and approval state refresh automatically while preserving the draft」は自動更新で質問・承認状態を更新しながら編集中の回答を保持し、承認画面を開けることを同じ操作系列で観測する。個別の静的renderやAPIテストでは更新時の入力消失を代替できない。:228「automatic refresh waits for the previous request and stops after access is revoked」は読取重複を抑止し、403後に既表示の私的会話を消してpollingを止める。:171の正常更新では権限喪失時の情報残存を検出できない。要件requirements/03-request-contract.md:132と:134はRequestおよび会話の非公開を定めるが、このWebテスト自体はServer認可の代替ではない。
- 報告（未検証）: 旧Previewの操作候補は保留: tests/preview/browser-smoke.ts:664はMapタブにArrowRightを送り選択状態を実ブラウザーで観測する。:980はdist/preview/tests/preview/server.jsを起動するが、先行判定は現行手順でdist/previewが生成されず入口修復が必要と記録している。静的表示だけではキーボード操作を代替できないため、同一操作の現行interactionテストとの比較と実行入口の確認を経ず削除可とはしない。:548–621の別ユーザー・別ProjectのRequest画面も模擬Previewに対する観測であり、実Serverの認可証明ではない。

## Follow-up

- 未調査: 初回Aファイルを含む残りのtests全体、renderとinteraction間のケース単位の重複、scope.integration.test.tsの上記2件以外、project-settings/api.test.tsの上記3件以外、およびbrowser-smoke.tsの各操作。既存の読み取りでは全候補数や削除候補の網羅性は確定できない。
- Preview fixtureの:173と:211について独立テスト・GateとPreviewの現行利用を照合する。browser-smokeの操作は現行入口と実行可能性を確認したうえで個別に判定する。
- 一部の追加検索は実行環境でrgが見つからず失敗した。検索結果の不在を根拠に未確認の代替や入口の存在を否定していない。
