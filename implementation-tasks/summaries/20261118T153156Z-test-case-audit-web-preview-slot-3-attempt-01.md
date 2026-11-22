# test-case-audit-web-preview 実行Summary

- Task: test-case-audit-web-preview
- Worker: slot-3
- Attempt: 53693801-bbb7-4953-8ceb-1b24f5910272
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-11-18T15:31:56.914Z

## 実行結果

現行 HEAD と main は bf75211f7c29143edc6ad84e885b56c76a5d126a で一致した。Preview fixture の12宣言と、Browser Smoke の4シナリオ、8フロー、サインアウト確認を個別に判定した。Browser Smoke は実 Next・ブラウザの配線とキーボード操作を観測する価値があるため、入口を修復して維持することを推奨する。既存 render は静的表示の一部を代替するが、hydration、実イベント、実 HTTP、画面遷移は代替しない。判定はソース照合によるもので、テスト実行結果ではない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD main && git status --short: HEAD と main は一致し、status の出力は空。
- 指定 read scope のソース、テスト、package.json、CI と指定要件・監査文書の読み取り: fixture 12宣言、Browser Smoke の main 呼出しと各入力・assertion、関連 render・interaction テストを照合。実行や外部接続は行っていない。

## Findings

- 報告（未検証）: 判定の読み方：残す＝現時点で必要な観測がある。削除可＝失うものが Preview 用固定データの自己確認にとどまる。統合後削除可＝記載した観測を代替 Gate に移してから削除。保留＝必要性または代替の成立を判断する証拠が不足する。Preview の認可応答は模擬 API の挙動であり、Control Plane の認可保証ではない。
- 報告（未検証）: fixtures.test.ts:21「preview catalog covers role and state switches for the real project screens」— 削除可。全 role/scenario の固定 ID、7状態、Task の属性や固定 PR・コメントを照合する Preview データ整合確認。製品表示は対象ごとの render、Preview の代表シナリオは Browser Smoke の :1005–1014 を代替 Gate とする。ただし全組合せの fixture 内容を守る専用保証は失う。
- 報告（未検証）: fixtures.test.ts:57「preview catalog covers the empty Project boundary, private Request detail, and saved Maps」— 削除可。空 Project、MEMBER の Request、ADMIN の空一覧、保存 Map の固定値を直接確認する。代替 Gate は Smoke :479 と :626 の画面・模擬 API 経路、および project-maps/render.integration.test.ts:73, :205。Fixture の全固定値の同一性までは代替しない。
- 報告（未検証）: fixtures.test.ts:90「preview dashboard uses Japanese approval titles and contract-aligned AI usage copy」— 削除可。固定の日本語タイトルと AI 利用文言を fixture 自体で比較する。Smoke :326 の表示確認と対象画面の render が代替 Gate。AI 利用文言の fixture 内二重一致は失う。
- 報告（未検証）: fixtures.test.ts:101「approval fixture contains multiple real Human Gate payloads with different targets」— 削除可。合成 Gate 2件の対象と evidence ID が異なるという fixture 品質の確認。代替 Gate は Smoke :842 の承認画面経路。複数対象の fixture 保有は保証しなくなる。
- 報告（未検証）: fixtures.test.ts:108「approval projections follow the selected role in detailed and dashboard task data」— 統合後削除可。3 role の awaitingCurrentUser、承認者 ID、Task 詳細と Gate の整合を確認する。Smoke :842 は VIEWER の表示しか確認しないため、admin/member/viewer の投影と詳細・dashboard の一致を Preview 契約 Gate に移すことが条件。これは製品認可の代替ではない。
- 報告（未検証）: fixtures.test.ts:135「participant fixture contains only public role data for the settings member response」— 統合後削除可。3人の公開 DTO の形と email・invite・credential 文字列の不在を確認する。Smoke :761 は2文字列の画面非表示だけで DTO 全体を確認しない。公開フィールドの許可リストを fixture または応答境界 Gate に移してから削除する。
- 報告（未検証）: fixtures.test.ts:145「empty and failure fixtures are explicit API states」— 削除可。VIEWER の EMPTY と ERROR の固定 fixture 内容を確認する。代替 Gate は Smoke :1008–1009 の空・503表示。ERROR fixture に Task が7件あるという実装用固定値は失う。
- 報告（未検証）: fixtures.test.ts:156「auth fixture exposes the C2 user identity DTO」— 削除可。合成 MEMBER の userId と displayName の固定値確認。代替 Gate は current-user/render.integration.test.ts:105 の表示・余分な DTO 情報の非表示と Smoke :1007 の identity 表示。固定 ID の一致は失う。
- 報告（未検証）: fixtures.test.ts:163「preview logout fixture drops the authenticated project selection」— 統合後削除可。合成 session を終了し、既に signed out の場合も同じ状態になることを直接確認する。current-user/interaction.integration.test.ts:246 は UI の logout と retry で、fixture session の変換を検証しない。Preview logout の session・選択破棄を API またはブラウザ Gate に移すことが条件。
- 報告（未検証）: fixtures.test.ts:173「settings fixtures expose versioned automation and one owner-scoped Runner per role」— 統合後削除可。各 role の automation version・初期値、Runner の一意 ID・接続状態、配布 URL と、生成した personal response を実 parsePersonalRunnerSettings に通すことを確認する。runner-settings/logic.test.ts:218, :243 は parser の別入力を検査するが、各 Preview 生成物と parser の接続や role 間の一意性を検査しない。各 role の生成 response を parser に渡し、ID 一意性と安全な配布 URL を確認する Gate を移設することが条件。automation の固定初期値は Preview 運用上必要なら移す。
- 報告（未検証）: fixtures.test.ts:205「project settings access is Admin-only」— 削除可。Preview の role 判定関数の3固定値だけを照合する。Smoke :802–818 の MEMBER・VIEWER 応答と :829–839 の表示が代替 Gate。模擬 API の検証に限る。
- 報告（未検証）: fixtures.test.ts:211「fixture text contains synthetic identifiers only」— 統合後削除可。catalog の JSON に特定の秘密関連語、指定例外以外の HTTP URL、二つの絶対パス接頭辞がないことを検査する。これは値の出自や未知形式の secret が合成であることを証明せず、project catalog 全体や server の全応答も対象外。Preview に実データを持ち込まないための限定的な回帰検査として、対象範囲と限界を明示した Gate を移してから削除する。
- 報告（未検証）: browser-smoke.ts:1000「signed-out settings」— 残す。ブラウザ起動前に同一 origin の模擬 settings API へ未認証 GET して401を確認する。既存 render は HTTP/session 境界を通らない。代替 Gate は修復した Preview HTTP smoke、または同じ session 条件のローカル HTTP integration。
- 報告（未検証）: browser-smoke.ts:1006「PROJECT_ADMIN dashboard」— 残す。Next 画面の hydration、承認表示、repository link、auth/projects/dashboard の実リクエストと200を確認する。render は個別の静的表示を代替できるが配線を保証しない。代替 Gate は実 Next とローカル模擬 API のブラウザ smoke。
- 報告（未検証）: browser-smoke.ts:1007「MEMBER approvals」— 統合後削除可。別 role/scenario で identity、承認導線、各 API 応答と hydration を確認する。代表 hydration を :1006 に残し、MEMBER の承認導線を対象 render または別ブラウザ経路で明示的に検証すれば個別シナリオを統合できる。
- 報告（未検証）: browser-smoke.ts:1008「VIEWER empty」— 統合後削除可。空 dashboard 表示と200応答を同時に確認する。空表示を対象 render で確認し、実 HTTP 応答から空表示へ遷移する観測を別の代表 browser Gate に移すことが条件。
- 報告（未検証）: browser-smoke.ts:1009「PROJECT_ADMIN failure」— 残す。dashboard の503後に loading を抜けて失敗を表示する実 Next・HTTP の経路。静的 error render では応答から hydration 後の状態までを保証しない。代替 Gate は同じ503を注入するブラウザ Gate。
- 報告（未検証）: browser-smoke.ts:362「inspectProjectSwitch」— 残す。メニューから別 Project に遷移して空表示を確認し、元 Project に戻る。current-user/interaction.integration.test.ts:189, :443 はメニュー操作を模擬するが Next の遷移と画面更新は確認しない。旧 Request ID の文字列不在のみでは、実データの非漏洩や遅延応答の遮断を証明しない。代替 Gate は同等の実ブラウザ切替。
- 報告（未検証）: browser-smoke.ts:479「inspectRequestFlow」— 残す。MEMBER の一覧・詳細・会話と復帰、別 user／別 Project の一覧・詳細の拒否表示を通す。request-contract-approval/scope.integration.test.ts:171, :625 は編集や scope 変更を検証するが、Next の一覧から詳細までの配線は代替しない。模擬 API の境界なので実認可は別 Gate が必要。
- 報告（未検証）: browser-smoke.ts:626「inspectMapFlow」— 残す。draft・saved・empty・503とタブ切替、実キーボード ArrowRight、各 HTTP 応答を確認する。project-maps/render.integration.test.ts:73, :205, :238, :445 は各静的状態・グラフ表示を代替できるが、実キー入力と hydration は代替できない。静的な値の重複 assertion は整理可能。代替 Gate は同等の実ブラウザ操作。
- 報告（未検証）: browser-smoke.ts:761「inspectSettingsFlow」— 残す。管理者画面の3 API と参加者表示、MEMBER／VIEWER の模擬 API status、VIEWER の拒否画面を確認する。render の文字列検査では同一 origin の fetch と画面遷移を代替できない。実サービスの認可保証とは区別する。
- 報告（未検証）: browser-smoke.ts:842「inspectApprovalProjection」— 残す。VIEWER の dashboard、Task 詳細の実承認者、dialog の無効 submit をブラウザでつなぐ。fixture :108 の値だけでは画面間の表示を検出しない。代替 Gate は同じ投影を画面間で検証するブラウザ Gate。disabled は認可の証明ではない。
- 報告（未検証）: browser-smoke.ts:418「inspectFinalizerFlow」— 残す。390px で実 Enter、単一 POST、3段階の成功表示と完了後 disabled を確認する。task-finalizer/interaction.integration.test.ts:94 は直接 onClick を2回呼び重複抑止を検証し、render.integration.test.ts:51 は順序を確認するが、実キー・HTTP・hydration は代替しない。代替 Gate は同等のブラウザ操作。
- 報告（未検証）: browser-smoke.ts:903「inspectTaskPullRequestFlow」— 統合後削除可。390・1440px の PR リンク href、target、tabIndex、Enter 後の focus-visible と、768px の PR なし表示を検査する。幅ごとの assertion は配置・はみ出しを検査しない。リンク属性・有無を対象 render に移し、実キーボード focus の観測を代表ブラウザ Gate に移すことが条件。リンク先への接続を試す必要はない。
- 報告（未検証）: browser-smoke.ts:876「inspectResponsiveRoutes」— 統合後削除可。1440px dashboard、768px Request、390px Map の3経路で文言と loading 終了を確認するだけで、重なり・横溢れ・操作可能性は測らない。各経路の hydration を代表 browser Gate に統合すれば、この幅別チェックを削除できる。レスポンシブ品質の代替 Gate としては使えない。
- 報告（未検証）: 入口の観測：browser-smoke.ts:980 は dist/preview/tests/preview/server.js を起動するが、package.json の scripts に Preview の build・実行入口はなく、指定監査文書も生成されない入口と判定している。CI :59–71 は check と収集した UI integration を実行するが、Browser Smoke の呼出しはない。server.ts:830–885 は loopback で Next と fixture API を同一 origin に置く。修復案はローカル専用の再現可能な compile・起動・終了手順と、実行対象の明示を用意し、上記の実ブラウザ固有観測を維持すること。既存 render のみを理由に全廃する根拠はない。
- 報告（未検証）: 不足の集計：① 指定範囲外の TypeScript 設定・トップレベル test 入口は読んでいないため、fixtures.test.ts が現行 CI の収集対象に実際に含まれるか未確定。② Preview 起動・Chrome 実行は行っておらず、入口修復後の成功、実行時間、環境依存は未確認。③ Scope 外の画面テスト全体や Control Plane 認可 Gate は調べておらず、各代替 Gate は記載した条件を満たす必要がある。④ secret の正規表現は合成保証の完全性を証明しない。

## Follow-up

- なし
