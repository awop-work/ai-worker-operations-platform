# test-case-audit2-web-immediate-deletion-01 実行Summary

- Task: test-case-audit2-web-immediate-deletion-01
- Worker: slot-3
- Attempt: 3ebec141-71e4-4ead-abf0-f224236c950a
- Outcome: partial
- Execution Repository: web
- Updated At: 2026-11-19T05:17:53.309Z

## 実行結果

固定コミットとHEADの一致、前回台帳、対象宣言、関連実装およびCI入口を静的に確認した。30項目のうち、Previewの一部などは実行可能な代替と要件上の必要性の照合が不足しているため未判定とした。ファイル変更、テスト実行、外部接続は行っていない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD; git status --short; git rev-parse bf75211f7c29143edc6ad84e885b56c76a5d126a: HEADは指定コミットと一致し、作業ツリーに変更は表示されなかった。
- 静的照合: CASE|tests/console-navigation/navigation.render.test.tsx|148|残す|設定拒否時の展開状態にリンクと名称が出ないことを確認する。折り畳み側はリンクを確認するが展開状態の名称不在は確認しない|tests/console-navigation/sidebar.interaction.test.tsx:211; src/app/projects/[projectId]/layout.tsx:338; .github/workflows/ci.yml:62
- 静的照合: CASE|tests/console-navigation/navigation.render.test.tsx|157|残す|/projectsが会員Project入口に接続されなければ利用者が入口へ到達できない。単独コンポーネントのrenderはルート接続を保証しない|tests/console-navigation/navigation.render.test.tsx:157; tests/project-dashboard/project-entry.render.integration.test.ts; .github/workflows/ci.yml:62
- 静的照合: CASE|tests/console-navigation/navigation.render.test.tsx|203|残す|Request一覧と詳細からTask一覧への正しいフォーカス可能リンクが失われる故障を検出する。182行は選択状態のみを確認する|tests/console-navigation/navigation.render.test.tsx:182; tests/console-navigation/navigation.render.test.tsx:203; .github/workflows/ci.yml:62
- 静的照合: CASE|tests/current-user/api.test.ts|153|残す|取得例外をログイン切れでなくUNAVAILABLEにする観測が必要。117行の503応答は例外経路を通らない|src/app/current-user/current-user-api.ts:473; src/browser/api-client.ts:57; tests/current-user/api.test.ts:117; .github/workflows/ci.yml:62
- 静的照合: CASE|tests/current-user/api.test.ts|283|残す|本人Runner設定の401・403・不正応答や通信例外の分類が壊れると復帰案内が誤る。191行は正常DTO中心で同じ失敗入力を確認しない|src/app/current-user/current-user-api.ts:237; src/app/current-user/current-user-api.ts:443; tests/current-user/api.test.ts:191; .github/workflows/ci.yml:62
- 静的照合: CASE|tests/current-user/api.test.ts|395|残す|Pairingの400と不正応答を誤分類すると失敗案内が変わる。52行は削除404を既に検証するが、376行はPairingの400とINVALID_RESPONSEを検証しない|src/app/current-user/current-user-api.ts:243; tests/current-user/api.test.ts:52; tests/current-user/api.test.ts:376; .github/workflows/ci.yml:62
- 静的照合: CASE|tests/display-version.test.ts|5|残す|保存版0と1を表示版1と2へ変換する観測を失う。既存renderは版1と3を確認するが入力1から表示2への同一条件を確認していない|src/lib/display-version.ts:1; src/app/project-maps/project-maps.tsx:383; tests/project-maps/render.integration.test.ts:124; tests/project-maps/render.integration.test.ts:426; package.json:16
- 静的照合: CASE|tests/human-gates/api.test.ts|133|残す|別Gateの操作応答を採用すると別対象の判断結果を表示し得る。getterの読取順は通常JSONで不要だが、別GateをINVALID_RESPONSEとする同じAPI観測は87行にない|src/app/human-gates/human-gates-api.ts:476; tests/human-gates/api.test.ts:87; .github/workflows/ci.yml:62
- 静的照合: CASE|tests/human-gates/api.test.ts|320|残す|一覧取得の通信例外を競合等と誤分類すると復帰案内が変わる。157行のHTTP応答は取得自体の例外を代替しない|src/app/human-gates/human-gates-api.ts:420; tests/human-gates/api.test.ts:157; .github/workflows/ci.yml:62
- 静的照合: CASE|tests/preview/browser-smoke.ts|1007|未判定|Memberの承認シナリオ入口と表示を観測するが、同等の実ブラウザー代替とPreview起動成果物の生成入口を確認できていない|tests/preview/browser-smoke.ts:302; tests/preview/browser-smoke.ts:979; tests/preview/browser-smoke.ts:1007; package.json:11
- 静的照合: CASE|tests/preview/browser-smoke.ts|1008|未判定|Viewerの空表示を観測するが、同じroleと空状態を通る実ブラウザー代替および起動成果物の生成入口を確認できていない|tests/preview/browser-smoke.ts:302; tests/preview/browser-smoke.ts:979; tests/preview/browser-smoke.ts:1008; .github/workflows/ci.yml:59
- 静的照合: CASE|tests/preview/browser-smoke.ts|876|未判定|3 viewportで各画面の読み込み完了を観測する。現行の実行可能なブラウザー代替と起動成果物の生成入口を確認できていない|tests/preview/browser-smoke.ts:876; tests/preview/browser-smoke.ts:979; package.json:11
- 静的照合: CASE|tests/preview/browser-smoke.ts|903|未判定|幅別にPRリンクの有無、宛先、別タブ、フォーカスとキー操作を観測する。同等の実ブラウザー代替と起動成果物の生成入口を確認できていない|tests/preview/browser-smoke.ts:903; tests/preview/browser-smoke.ts:941; tests/preview/browser-smoke.ts:979; tests/project-dashboard/render.integration.test.tsx:471
- 静的照合: CASE|tests/preview/fixtures.test.ts|21|未判定|role×scenario生成とDashboardの複数状態を確認する。全組合せが現在必要なPreview操作に結び付くか、実行可能な同等の画面代替があるか確認不足|tests/preview/fixtures.test.ts:21; tests/preview/fixtures.ts:997; tests/preview/browser-smoke.ts:1005; .github/workflows/ci.yml:62
- 静的照合: CASE|tests/preview/fixtures.test.ts|57|未判定|空Project、MemberのRequest、保存Mapの生成を確認する。smokeには各操作があるが同等入口として実行可能か確認できていない|tests/preview/fixtures.test.ts:57; tests/preview/fixtures.ts:1021; tests/preview/browser-smoke.ts:362; tests/preview/browser-smoke.ts:479; tests/preview/browser-smoke.ts:626
- 静的照合: CASE|tests/preview/fixtures.test.ts|101|未判定|異なる承認対象とEvidenceを持つ2件の生成を確認する。対象切替のsmokeが同一の入力と観測を実行できるか確認できていない|tests/preview/fixtures.test.ts:101; tests/preview/browser-smoke.ts:842; tests/preview/browser-smoke.ts:979
- 静的照合: CASE|tests/preview/fixtures.test.ts|108|未判定|role別のTask詳細と一覧の承認対象の整合を確認する。同じ3 roleの同条件を実行する代替を確認できていないが、現在のPreview要件との照合も不足している|tests/preview/fixtures.test.ts:108; tests/preview/fixtures.ts:997; tests/preview/browser-smoke.ts:842
- 静的照合: CASE|tests/preview/fixtures.test.ts|135|未判定|Preview参加者の公開フィールドと秘密らしい名称の不在を確認する。製品DTOの代替検査がこのfixture自体を通るか確認できていない|tests/preview/fixtures.test.ts:135; tests/preview/fixtures.ts:179; .github/workflows/ci.yml:62
- 静的照合: CASE|tests/preview/fixtures.test.ts|145|未判定|Viewerの空と障害fixtureを区別する。smokeの空と503は別入口であり、現状その起動成果物を生成できる入口を確認できていない|tests/preview/fixtures.test.ts:145; tests/preview/browser-smoke.ts:1008; tests/preview/browser-smoke.ts:1009; tests/preview/browser-smoke.ts:979
- 静的照合: CASE|tests/preview/fixtures.test.ts|163|未判定|Previewの認証済みSessionがログアウトでSIGNED_OUTに変わる。実製品のログアウトテストはこの模擬Sessionを通らず、Previewの現在の利用経路の照合が不足している|tests/preview/fixtures.test.ts:163; tests/preview/fixtures.ts:171; tests/preview/fixtures.ts:175; .github/workflows/ci.yml:62
- 静的照合: CASE|tests/preview/fixtures.test.ts|173|未判定|Preview生成のrole別Runner DTOを実parserに渡す。実製品用fixtureのparserテストはPreview生成値を保証せず、現在のPreview利用経路の必要性を確認できていない|tests/preview/fixtures.test.ts:173; tests/preview/fixtures.ts:1064; tests/runner-settings/logic.test.ts:243; .github/workflows/ci.yml:62
- 静的照合: CASE|tests/preview/fixtures.test.ts|205|未判定|Preview専用のAdmin・Member・Viewerの設定アクセス判定を確認する。製品認可テストはこの関数を通らず、同等の実行可能なPreview画面・HTTP代替を確認できていない|tests/preview/fixtures.test.ts:205; tests/preview/fixtures.ts:1060; tests/preview/browser-smoke.ts:761
- 静的照合: CASE|tests/preview/fixtures.test.ts|211|未判定|Previewカタログ中のURL、ローカルパス、秘密を示す文字列を検出する。既存の同じカタログ検査と、このPreview資産の現在の配布経路を確認できていない|tests/preview/fixtures.test.ts:211; tests/preview/fixtures.ts:1086; .github/workflows/ci.yml:62
- 静的照合: CASE|tests/project-dashboard/render.integration.test.tsx|433|残す|Task詳細でHuman Gateの種類が表示されなければ確認者に対象の種別が伝わらない。近接する他の統合確認文字列は同じ種類欄を検証しない|tests/project-dashboard/render.integration.test.tsx:433; tests/project-dashboard/render.integration.test.tsx:940; src/app/project-dashboard/project-dashboard.tsx:1842; .github/workflows/ci.yml:62
- 静的照合: CASE|tests/project-dashboard/render.integration.test.tsx|548|残す|空Dashboardで担当Taskなしとリポジトリ未連携を区別し、承認一覧への導線を示す観測がある。既存コメントテストだけではこの空入力を代替しない|tests/project-dashboard/render.integration.test.tsx:548; tests/project-dashboard/render.integration.test.tsx:541; src/app/project-dashboard/project-dashboard.tsx:362; .github/workflows/ci.yml:62
- 静的照合: CASE|tests/project-dashboard/render.integration.test.tsx|786|残す|単一状態に4件あるとき4件目が消える故障を検出する。734行の複数状態入力は1状態4件を再現しない|tests/project-dashboard/render.integration.test.tsx:734; tests/project-dashboard/render.integration.test.tsx:786; src/app/project-dashboard/project-dashboard.tsx:455; .github/workflows/ci.yml:62
- 静的照合: CASE|tests/project-maps/api.test.ts|358|削除可|対象固有の必須フィールドgetterはJSON transportから生成されず、getterの非実行と呼出順は通常入力の製品観測ではない。通常DTOの不整合によるAPIのINVALID_RESPONSEは既存テストが同じgetAnalysisOptions入口で確認する|src/browser/api-client.ts:79; src/app/project-maps/project-maps-api.ts:334; tests/project-maps/api.test.ts:333; tests/project-maps/logic.test.ts:368; .github/workflows/ci.yml:62
- 静的照合: CASE|tests/project-maps/api.test.ts|382|残す|選択Runnerと内側IDの欠落・null・不一致をAPIが受理すると異なるRunnerの解析条件を表示し得る。logic側はparser単体でありAPI結果への変換を確認しない|tests/project-maps/logic.test.ts:349; tests/project-maps/api.test.ts:382; src/app/project-maps/project-maps-api.ts:344; .github/workflows/ci.yml:62
- 静的照合: CASE|tests/project-maps/api.test.ts|434|残す|解析条件取得の通信例外を不正DTOと誤分類すると復帰案内が変わる。351行の503は例外を通らず、439行は別のmutation経路|src/app/project-maps/project-maps-api.ts:340; tests/project-maps/api.test.ts:351; tests/project-maps/api.test.ts:439; .github/workflows/ci.yml:62
- 静的照合: CASE|tests/project-maps/api.test.ts|471|残す|Map取得の通信例外をアクセス拒否と誤分類すると権限不足と誤案内する。通常取得例外のUNAVAILABLEを同じAPI入口で確認する固定代替を確認できていない|src/app/project-maps/project-maps-api.ts:295; tests/project-maps/api.test.ts:471; tests/project-maps/render.integration.test.ts:238; .github/workflows/ci.yml:62

## Findings

- 報告（未検証）: 対象30宣言を各1回報告した。削除可1件、残す19件、未判定10件。
- 報告（未検証）: CIはnpm run checkに加え、ネストされた*.test.jsを収集する。Preview browser smokeはその収集対象ではなく、dist/preview/tests/preview/server.jsを起動するが、確認したpackage.jsonにその生成コマンドはない。
- 報告（未検証）: 削除可とした358行の代替に、今回の他の削除候補は使用していない。
- 報告（未検証）: 前回台帳の移設条件は参照したが、未判定のPreview項目については要件と実行可能な代替の照合を完了していない。

## Follow-up

- Previewの現行要件、server成果物の生成・実行入口、および同じrole・状態・画面操作を観測する固定代替を確認し、未判定10件を再判定する。
