# test-case-audit2-web-dashboard-residual 実行Summary

- Task: test-case-audit2-web-dashboard-residual
- Worker: slot-3
- Attempt: 03c9cae2-fa5f-4846-a450-bcf202dbaac6
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-11-18T17:20:19.570Z

## 実行結果

指定された37宣言を固定コミット bf75211f7c29143edc6ad84e885b56c76a5d126a で照合した。残す23件、削除可14件。製品経路と近接テストを静的に確認し、テスト実行やファイル変更はしていない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: bf75211f7c29143edc6ad84e885b56c76a5d126a と一致
- 静的照合: 指定37宣言を各1回判定。テストは実行していない。
- CASE|tests/project-dashboard/dashboard.integration.test.ts|26|削除可|Role別fixture自体のoperation値を確認するだけで製品処理を通らない。権限別表示が壊れる場合は代替のTaskDetail描画テストで観測できる|tests/project-dashboard/fixtures.ts:407; tests/project-dashboard/render.integration.test.tsx:376; spec/requirements/02-project-access.md:74: fixture値の検査は代替テストの入力として重複
- CASE|tests/project-dashboard/dashboard.integration.test.ts|42|削除可|全状態とWAITING情報をfixtureから直接読むだけで表示や変換を通らない。状態表示と再開不可の故障は近接する描画テストで確認できる|tests/project-dashboard/fixtures.ts:427; tests/project-dashboard/render.integration.test.tsx:597; spec/requirements/09-interface-and-artifacts.md:52: 製品経路を通らないfixture検査
- CASE|tests/project-dashboard/dashboard.integration.test.ts|57|削除可|再接続とCancel Reviewの値をfixtureから直接確認するだけ。実際の待機・再開不可表示は同じfixtureを使う描画テストが検査する|tests/project-dashboard/fixtures.ts:462; tests/project-dashboard/render.integration.test.tsx:628; spec/requirements/12-acceptance-scenarios.md:239: 製品表示の代替あり
- CASE|tests/project-dashboard/dashboard.integration.test.ts|72|削除可|B-03の値と秘密文字列の不在を手製fixture上で確認しており、描画や外部入力の安全性を検査しない。主要な安全表示と操作は描画テストが通す|tests/project-dashboard/fixtures.ts:503; tests/project-dashboard/render.integration.test.tsx:1212; spec/requirements/12-acceptance-scenarios.md:99: 最終試行時刻等の実表示や悪意ある入力の安全性は、この宣言でも検証できない
- CASE|tests/project-dashboard/dashboard.integration.test.ts|96|削除可|他Project判定関数以外は取消済みfixtureの値を直接検査する。他Projectの判定と範囲不一致時の表示停止は近接テストが製品処理を通す|tests/project-dashboard/logic.test.ts:84; tests/project-dashboard/render.integration.test.tsx:1252; tests/project-dashboard/fixtures.ts:560: 取消済みの再開不可はこの宣言でもサーバー判断を検証できない
- CASE|tests/project-dashboard/decision-modal.interaction.test.ts|119|削除可|手動入力の送信と取消後の入力消去を確認するが、同じ操作に加えてCommitとPR両方の送信内容を確認する代替がある|tests/manual-integration-confirmation/interaction.integration.test.ts:113; src/app/project-dashboard/project-dashboard.tsx:1565: 送信・取消・再入力の代替あり
- CASE|tests/project-dashboard/decision-modal.interaction.test.ts|154|残す|判断モーダルでTabが端に達する、またはEscapeで閉じるとき、フォーカスが外へ逃げたり元の操作へ戻らなかったりするとキーボード利用者が操作を続けにくい|src/app/project-dashboard/project-dashboard.tsx:134; src/app/project-dashboard/project-dashboard.tsx:172: Tab循環、Escape、フォーカス復帰を操作経路で検証
- CASE|tests/project-dashboard/login-page.render.integration.test.ts|18|残す|ルートへアクセスしたときログイン画面への接続が壊れると利用者はログイン入口に到達できない。LoginPage単体の検査ではルートの接続を検知できない|src/app/page.tsx:3; tests/project-dashboard/login-page.render.integration.test.ts:26; spec/requirements/02-project-access.md:50: ルートとログイン画面の接続を検証
- CASE|tests/project-dashboard/login-page.render.integration.test.ts|26|残す|ログイン画面のGitHub OAuthリンクや同一タブ遷移が失われると認証を始められない、または操作が分断される。ルートの検査は全ての表示条件を検査しない|src/app/login/page.tsx:34; tests/project-dashboard/login-page.render.integration.test.ts:18; spec/requirements/02-project-access.md:50: ログイン入口の表示と遷移を検証
- CASE|tests/project-dashboard/login-page.render.integration.test.ts|38|削除可|静的な紹介文の正確な文言・順序と装飾上の属性を固定する。ログイン経路自体は別テストが確認しており、提示された要件にこの紹介文の固定条件はない|src/app/login/page.tsx:12; tests/project-dashboard/login-page.render.integration.test.ts:26; spec/requirements/02-project-access.md:50: 仕様上必要な操作の回帰を追加で観測しない
- CASE|tests/project-dashboard/project-entry.render.integration.test.ts|27|残す|所属Projectが複数あり記憶した行き先がないとき、最初のProjectへの遷移やIDのエンコードが壊れると利用画面に入れない|src/app/project-entry/project-entry.tsx:84; spec/requirements/09-interface-and-artifacts.md:31: 通常の入口と遷移先を検証
- CASE|tests/project-dashboard/project-entry.render.integration.test.ts|44|残す|所属なしと取得失敗を混同すると、新規Project作成や再試行への復帰ができない。両状態で不要な遷移を起こさないことも検証する|src/app/project-entry/project-entry.tsx:36; src/app/project-entry/project-entry.tsx:88: 空状態と失敗状態の回復経路を検証
- CASE|tests/project-dashboard/project-entry.render.integration.test.ts|74|残す|所属取得が未認証を返したときログインへ戻れないと利用者が作業を再開できない|src/app/project-entry/project-entry.tsx:88; tests/project-dashboard/api.test.ts:467: 未認証の表示と遷移を検証
- CASE|tests/project-dashboard/project-entry.render.integration.test.ts|91|残す|利用者情報の取得失敗時にログアウト手段が失われるとアカウント切替による復帰が困難になる|src/app/project-entry/project-entry.tsx:141; tests/project-dashboard/project-entry.render.integration.test.ts:91: 失敗時のログアウト入口を検証
- CASE|tests/project-dashboard/project-entry.render.integration.test.ts|134|残す|再ログイン時に有効な記憶済みProjectが無視されると、利用者が直前と異なるProjectへ移動する|src/app/project-entry/last-project.ts:2; tests/project-dashboard/project-entry.render.integration.test.ts:134: 本人の有効な記憶先を検証
- CASE|tests/project-dashboard/project-entry.render.integration.test.ts|144|残す|記憶済みProjectが削除済みまたは所属取消済みの場合、所属を再確認せず遷移すると利用不能な行き先に送られる|src/app/project-entry/last-project.ts:2; tests/project-dashboard/project-entry.render.integration.test.ts:144; spec/requirements/02-project-access.md:119: 記憶先が現在の所属にない場合の代替先を検証
- CASE|tests/project-dashboard/project-entry.render.integration.test.ts|152|残す|別アカウントで再ログインした際に前利用者の記憶先を流用すると、意図しないProjectが選ばれる|src/app/project-entry/last-project.ts:2; tests/project-dashboard/project-entry.render.integration.test.ts:152: 利用者ごとの記憶分離を検証
- CASE|tests/project-dashboard/project-entry.render.integration.test.ts|160|残す|所属一覧が本人情報より先に届いた場合、本人確定前に遷移すると記憶済みProjectを無視して誤った行き先を選ぶ|src/app/project-entry/project-entry.tsx:36; tests/project-dashboard/project-entry.render.integration.test.ts:160: 非同期の到着順による誤遷移を検証
- CASE|tests/project-dashboard/task-assignee-api.test.ts|6|残す|担当者読取・変更時に対象パス、version、Cookie、CSRFまたはcache指定が壊れると誤対象への送信や変更失敗につながる。近接テストは変更時の一部を確認するが読取パスとcacheを確認しない|src/app/project-dashboard/task-assignee-api.ts:157; tests/task-assignment/api.test.ts:12: 読取と変更のHTTP境界を検証
- CASE|tests/project-dashboard/task-assignee-api.test.ts|20|削除可|別Taskの応答、不正version、重複候補を受理すると誤った担当者情報を表示しうる。代替は同じAPI境界で対象不一致、不正version、重複候補を個別に拒否する|tests/task-assignment/api.test.ts:109; tests/task-assignment/api.test.ts:135; src/app/project-dashboard/task-assignee-api.ts:117: 指定した3種類の不正応答に代替あり
- CASE|tests/project-dashboard/task-assignee-api.test.ts|26,36|削除可|getter付きの人工オブジェクトでフィールド読取順を固定するが、通常のHTTP JSONにはgetterがない。不正な本人・担当者・候補・受領情報の拒否は近接するAPI境界テストで観測できる|src/app/project-dashboard/task-assignee-api.ts:78; tests/task-assignment/api.test.ts:109; tests/task-assignment/api.test.ts:135; tests/task-assignment/api.test.ts:145: 実際のJSON入力の拒否を維持し、人工getterの評価順を外せる
- CASE|tests/project-dashboard/task-assignee-api.test.ts|50|残す|409競合や403権限不足に汎用または誤った案内が出ると、利用者は再読込や権限確認による復帰方法を判断しにくい。描画テストは409を通すが403を同時には確認しない|src/app/project-dashboard/task-assignee-api.ts:129; tests/project-dashboard/task-assignee.render.test.tsx:51: 競合と権限不足の案内を検証
- CASE|tests/project-dashboard/task-assignee.render.test.tsx|35|残す|受領解除を伴う他人への担当変更で説明、version付き保存、二重送信防止、更新が壊れると意図しない状態や古い表示を生む|src/app/project-dashboard/task-assignee.tsx:69; spec/requirements/06-task-assignment.md:37: 担当変更の利用者操作を検証
- CASE|tests/project-dashboard/task-assignee.render.test.tsx|51|残す|保存時に409競合が返った場合、選択が消えたり再読込の案内が表示されなかったりすると利用者が変更を復旧しにくい|src/app/project-dashboard/task-assignee.tsx:78; src/app/project-dashboard/task-assignee-api.ts:129: 競合時の選択保持とエラー表示を検証
- CASE|tests/project-dashboard/task-assignee.render.test.tsx|62|残す|通信例外がstatus風の値を持つ場合に正式な409と誤認すると誤った復旧を案内し、例外詳細を表示すると内部情報が漏れる|src/app/project-dashboard/task-assignee.tsx:92; tests/project-dashboard/task-assignee.render.test.tsx:51: 正式な失敗応答と例外を区別
- CASE|tests/project-dashboard/task-assignee.render.test.tsx|73|残す|担当者を変更していない保存で不要な書込みが発生したり、未割当がnullとして送られなかったりすると担当状態が意図と異なる|src/app/project-dashboard/task-assignee.tsx:69; spec/requirements/06-task-assignment.md:31: 変更なしと未割当への変更を区別
- CASE|tests/project-dashboard/task-assignee.render.test.tsx|91|残す|サーバーが編集不可と返した閲覧者または実行開始済みTaskで編集操作が表示されると、利用者へ不可能な操作を提示する|src/app/project-dashboard/task-assignee.tsx:101; spec/requirements/06-task-assignment.md:37; spec/requirements/06-task-assignment.md:47: サーバーの可否に基づく表示を検証。認可そのものの代替ではない
- CASE|tests/project-dashboard/task-assignee.render.test.tsx|98|残す|Task切替後に前Taskの遅い応答が到着すると現在の担当者選択を上書きし、誤った表示や操作を誘発する|src/app/project-dashboard/task-assignee.tsx:1; tests/project-dashboard/task-assignee.render.test.tsx:98: Task間の古い非同期応答を検証
- CASE|tests/manual-integration-confirmation/api.test.ts|20|残す|手動PR照合時に対象、最新Task version、CSRFまたは送信先が壊れると照合が失敗するか誤った対象を指定する。近接APIテストは候補ID方式で手動targetを検査しない|src/app/project-dashboard/project-dashboard-api.ts:1274; src/app/project-dashboard/project-dashboard-api.ts:1372; tests/project-dashboard/api.test.ts:387; spec/requirements/04-workflow.md:226: 手動指定のGET後POSTと送信内容を検証
- CASE|tests/manual-integration-confirmation/interaction.integration.test.ts|93|残す|送信直前のTask再取得が失敗した場合、書込みを続けたり理由を表示しなかったりすると古い状態での操作や復旧不能につながる|src/app/project-dashboard/project-dashboard.tsx:1565; tests/manual-integration-confirmation/interaction.integration.test.ts:93: 再取得失敗時の書込み停止と表示を検証
- CASE|tests/manual-integration-confirmation/interaction.integration.test.ts|113|残す|手動CommitまたはPR指定、取消、再入力が壊れると別の統合対象を送るか指定し直せない|src/app/project-dashboard/project-dashboard.tsx:1565; src/app/project-dashboard/project-dashboard.tsx:1611; spec/requirements/04-workflow.md:226: 両対象の送信内容と取消後の再入力を検証
- CASE|tests/manual-integration-confirmation/interaction.integration.test.ts|159|残す|必須入力不足またはサーバー照合失敗時に書込みや成功表示を誤ると、未確認の統合を完了済みと誤認する|src/app/project-dashboard/project-dashboard.tsx:1565; spec/requirements/04-workflow.md:228: 入力検証とサーバー失敗時の表示を検証
- CASE|tests/manual-integration-confirmation/interaction.integration.test.ts|187|残す|照合権限がないTaskや照合対象外Taskで手動操作が表示されると、不可能な操作を利用者に提示する。別の描画テストは非担当者を確認するが対象外Taskのnull表示を確認しない|src/app/project-dashboard/project-dashboard.tsx:1521; tests/project-dashboard/render.integration.test.tsx:1163; spec/requirements/04-workflow.md:226: 操作可否と対象外の両条件を検証。認可そのものの代替ではない
- CASE|tests/manual-integration-confirmation/interaction.integration.test.ts|202|残す|照合済みでもDONE条件が未成立の場合にTask完了と表示すると利用者が作業終了を誤認する|src/app/project-dashboard/project-dashboard.tsx:1521; spec/requirements/04-workflow.md:228: 照合済みとTask完了の区別を検証
- CASE|tests/task-assignment/receipt.interaction.test.ts|42|残す|本人への明示保存または既存担当者の未受領操作で、重複送信、誤ったversion、受領と実行開始の混同が起きると利用者が結果を誤認する|src/app/project-dashboard/task-assignee.tsx:69; spec/requirements/06-task-assignment.md:33: 自己割当・受領の操作と応答表示を検証
- CASE|tests/task-assignment/receipt.interaction.test.ts|78|残す|受領拒否時に解除手順が表示されない、または受領不可時に送信できると利用者が原因を解消できないか不要な要求を送る|src/app/project-dashboard/task-assignee.tsx:69; src/app/project-dashboard/task-assignee-api.ts:20; spec/requirements/06-task-assignment.md:33: 拒否理由の表示と受領不可時の操作抑止を検証

## Findings

- 報告（未検証）: 削除可の判定は各宣言が実際に観測する範囲に限定した。fixture単独の検査を削除しても、サーバー認可やB-03の全安全条件が検証済みになるわけではない。
- 報告（未検証）: 参照中の spec/ は契約で指定された ai-worker-operations-platform リポジトリを示す。

## Follow-up

- なし
