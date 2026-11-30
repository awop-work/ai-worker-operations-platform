# test-case-audit2-web-immediate-deletion-02 実行Summary

- Task: test-case-audit2-web-immediate-deletion-02
- Worker: slot-3
- Attempt: 3d820d87-ef67-42fd-8fa9-c79812af6def
- Outcome: partial
- Execution Repository: web
- Updated At: 2026-11-19T05:20:19.697Z

## 実行結果

固定コミット bf75211f7c29143edc6ad84e885b56c76a5d126a を確認し、指定された25宣言を報告した。21件を残す、3件を削除可、1件を未判定とする。未判定はリスナー登録数の検査が実際の操作失敗を検出するか、既存の親メニュー試験で代替できるかの照合が不足している。前回台帳の移設条件は、現時点で追加・移設が必要な場合には削除可と扱っていない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: bf75211f7c29143edc6ad84e885b56c76a5d126a
- 読み取り専用の静的照合: CASE|tests/project-maps/interaction.integration.test.ts|415|削除可|Adminに表示されない提出propの直接呼出しで、旧Draftの読取件数だけを確認する。実際の確認操作や書込みの不発は観測していない|src/app/project-maps/project-maps.tsx:391,1002,1155; .github/workflows/ci.yml:62
- 読み取り専用の静的照合: CASE|tests/project-maps/logic.test.ts|206|残す|一覧に存在しない選択と要求Repositoryとの不一致を受理すると誤対象を表示し得る。近接190行は選択なしの内容を検査し、この2入力を検査しない|src/app/project-maps/project-maps-logic.ts:623; tests/project-maps/logic.test.ts:190; .github/workflows/ci.yml:62
- 読み取り専用の静的照合: CASE|tests/project-maps/logic.test.ts|296|残す|空・不正形式などの開始結果のbinding IDを拒否しないと進捗を正しく照会できない。Proxyによる読取順以外に通常値の拒否も含む|src/app/project-maps/project-maps-logic.ts:880; tests/project-maps/logic.test.ts:304; .github/workflows/ci.yml:62
- 読み取り専用の静的照合: CASE|tests/project-maps/logic.test.ts|368|残す|条件表示の4つのnullable文字列が明示nullのとき受理されることを確認する。340行の近接試験はこの4値の組合せを確認しない|src/app/project-maps/project-maps-logic.ts:708; tests/project-maps/logic.test.ts:340,371; .github/workflows/ci.yml:62
- 読み取り専用の静的照合: CASE|tests/project-maps/logic.test.ts|409|残す|安全でないdisabledReasonを受理すると内部情報を条件画面へ表示し得る。近接340行の不正入力表にはこの値がない|src/app/project-maps/project-maps-logic.ts:708,723; tests/project-maps/logic.test.ts:340,423; .github/workflows/ci.yml:62
- 読み取り専用の静的照合: CASE|tests/project-maps/render.integration.test.ts|133|残す|ViewerがRepositoryを選べることと管理者向け条件を取得しないことを同じ表示経路で検査する。削除候補には選択導線の観測がある|tests/project-maps/render.integration.test.ts:153; tests/project-maps/interaction.integration.test.ts:1005; .github/workflows/ci.yml:62
- 読み取り専用の静的照合: CASE|tests/project-maps/render.integration.test.ts|328|残す|options側の進捗に不正な識別子、時刻、状態、内部情報風failureCodeを与えて拒否を確認する。Map側の類似入力だけではoptions側の呼出しを保証しない|src/app/project-maps/project-maps-logic.ts:674,726; tests/project-maps/logic.test.ts:459; .github/workflows/ci.yml:62
- 読み取り専用の静的照合: CASE|tests/project-maps/render.integration.test.ts|350|残す|期限切れを生のEXPIREDコードや手動開始ボタンとして表示する退行を検出する。304行は期限切れラベルを確認するが、この非表示を確認しない|tests/project-maps/render.integration.test.ts:304,363; .github/workflows/ci.yml:62
- 読み取り専用の静的照合: CASE|tests/project-maps/render.integration.test.ts|460|残す|選択RepositoryのImpact Map versionが変更履歴に現れることを確認する。異なるRepositoryの注入は通常parserが拒否するが、正常な選択対象の描画観測は残る|src/app/project-maps/project-maps-logic.ts:632; tests/project-maps/render.integration.test.ts:464; .github/workflows/ci.yml:62
- 読み取り専用の静的照合: CASE|tests/project-maps/render.integration.test.ts|541|削除可|注入された例外の人工的なmessage getterの読取回数を固定する。実APIの取得例外は結果へ変換され、通常例外の安全な画面表示は238行にある|src/app/project-maps/project-maps-api.ts:299,360; tests/project-maps/render.integration.test.ts:238; .github/workflows/ci.yml:62
- 読み取り専用の静的照合: CASE|tests/project-settings/api.test.ts|892|残す|削除確認snapshotのGETとDELETEの対象path、送信version・名前・CSRFを検査する。988行の競合試験はこれら全てを確認しない|tests/project-settings/api.test.ts:899,926,988; src/app/project-settings/project-settings-api.ts:1446; .github/workflows/ci.yml:62
- 読み取り専用の静的照合: CASE|tests/project-settings/api.test.ts|1132|残す|共通fallbackのDELETEにおけるcookie・CSRFと不正JSON時の失敗分類を検査する。既存のRepository解除試験1050行はdeletePayloadを注入しておりfallbackを通らない|tests/project-settings/api.test.ts:1050,1132; src/browser/api-client.ts:86; .github/workflows/ci.yml:62
- 読み取り専用の静的照合: CASE|tests/project-settings/render.integration.test.ts|298|残す|Adminの設定画面の見出しが失われる退行を検出する。1052行はカテゴリと未設定状態を確認するが見出しを確認しない。317行は同時削除候補である|tests/project-settings/render.integration.test.ts:308,317,1052; .github/workflows/ci.yml:62
- 読み取り専用の静的照合: CASE|tests/project-settings/render.integration.test.ts|317|残す|Adminに参加者名と招待入口が表示され、招待詳細が不用意に現れないことを確認する。298行は同時削除候補で、これらの観測を代替しない|tests/project-settings/render.integration.test.ts:298,325,329,331,345; .github/workflows/ci.yml:62
- 読み取り専用の静的照合: CASE|tests/project-switcher/interaction.integration.test.ts|145|未判定|standaloneと埋込みでpointerdownリスナー数を確認するが、重複時の実際の開閉・focus故障をこのassertionがどこまで検出するか、親メニューの既存操作試験が代替するかを確認しきれていない|tests/project-switcher/interaction.integration.test.ts:145,154; src/app/project-switcher/ProjectSwitcher.tsx:278; src/app/current-user/CurrentUserMenu.tsx:225; .github/workflows/ci.yml:62
- 読み取り専用の静的照合: CASE|tests/request-center/logic.test.ts|30|削除可|Project・本人・承認前状態の絞り込みは画面試験が同じ入力区分で確認する。更新日時順については対象試験の入力自体が新しい順なので、並替え処理を除去してもこのassertionは通る|tests/request-center/logic.test.ts:31; tests/request-center/render.integration.test.ts:244,277; src/app/request-center/request-center-logic.ts:38; .github/workflows/ci.yml:62
- 読み取り専用の静的照合: CASE|tests/request-contract-approval/scope.integration.test.ts|838|残す|初回propが許可でも現在のPlan応答が拒否ならレビュー入口を隠す。862行は異なる応答タイミングであり、この初回propとPlan拒否の組合せを直接確認しない|tests/request-contract-approval/scope.integration.test.ts:841,848,856,862; .github/workflows/ci.yml:62
- 読み取り専用の静的照合: CASE|tests/request-contract-approval/scope.integration.test.ts|1183|残す|保存された確認事項が回答フォームより前に表示されることを確認する。1204行の会話順序試験はフォームとの順序を確認しない|tests/request-contract-approval/scope.integration.test.ts:1196,1200,1204; .github/workflows/ci.yml:62
- 読み取り専用の静的照合: CASE|tests/runner-settings/logic.test.ts|26|残す|配布情報がない場合の導入画面はpolicyのOS値へフォールバックする。対象試験は承認済みOS文字列の消失を検出し、配布metadataありの導入試験182行はfallbackを通らない|src/app/runner/setup/RunnerSetupActions.tsx:98; tests/runner-settings/logic.test.ts:27; tests/runner-setup/interaction.integration.test.ts:182,240; .github/workflows/ci.yml:62
- 読み取り専用の静的照合: CASE|tests/runner-settings/logic.test.ts|243|残す|有効な配布metadataを含む本人Runner projectionからOS情報を取り出せなくなる退行を検出する。current-user APIの191行はmetadata unavailableを入力する|tests/runner-settings/logic.test.ts:262,274; tests/current-user/api.test.ts:191,215; src/app/runner-settings/runner-settings-logic.ts:506; .github/workflows/ci.yml:62
- 読み取り専用の静的照合: CASE|tests/task-assignment/api.test.ts|207|残す|構文不正な409 JSONでも通常のHTTP競合へ復帰することを確認する。182行は不完全な拒否envelopeを検査するが、構文不正JSONの入力は含まない|tests/task-assignment/api.test.ts:182,215; src/app/project-dashboard/task-assignee-api.ts:144; .github/workflows/ci.yml:62
- 読み取り専用の静的照合: CASE|tests/task-comments/api.test.ts|122|残す|コメントPOSTの503を安全な利用不可エラーへ変換することを検査する。139行はGETだけを実行するため、POSTがmapperへ接続されなくなる故障を検出しない|tests/task-comments/api.test.ts:122,139; src/app/project-dashboard/project-dashboard-api.ts:282,1352; .github/workflows/ci.yml:62
- 読み取り専用の静的照合: CASE|tests/task-comments/logic.test.ts|63|削除可|不正日時は製品のコメントparserが拒否し、正常日時についてのassertionは年を含むことだけなので元のISO文字列をそのまま返す退行も検出できない|src/app/project-dashboard/project-dashboard-api.ts:159,1077; src/app/task-comments/task-comments-logic.ts:53; src/app/task-comments/TaskComments.tsx:257; .github/workflows/ci.yml:62
- 読み取り専用の静的照合: CASE|tests/task-finalizer/api.test.ts|77|残す|CSRF付き開始POSTの409をCONFLICTとして返すことを検査する。93行はGETの409、画面試験は変換済みの結果を注入している|tests/task-finalizer/api.test.ts:77,93; tests/task-finalizer/interaction.integration.test.ts:183; src/app/task-finalizer/task-finalizer-api.ts:224,250; .github/workflows/ci.yml:62
- 読み取り専用の静的照合: CASE|tests/task-finalizer/logic.test.ts|38|残す|再試行可能な失敗を許可し、安全停止を拒否する判定を検査する。画面試験74行は状態表示を確認するが両状態で開始可否を確認しない|tests/task-finalizer/logic.test.ts:38,46,54; tests/task-finalizer/render.integration.test.ts:74; src/app/task-finalizer/task-finalizer-logic.ts:89; .github/workflows/ci.yml:62

## Findings

- 報告（未検証）: CIは npm run check に加え、コンパイル済みのサブディレクトリ内テストを収集して実行する。今回は読み取り専用の調査であり、テスト実行はしていない。.github/workflows/ci.yml:59-71
- 報告（未検証）: request-centerの対象試験は、台帳が移設対象とした更新日時順について、逆順入力を与えていないため並替えの故障を検出できない。削除後に並替えを保証する追加試験が必要かは、この宣言の即時削除判定とは別の未検証事項である。

## Follow-up

- project-switcherの145行について、親メニュー内外の実クリックとfocusを既存テスト本体で照合し、リスナー数の差が検出する利用者向け故障を確定する。
