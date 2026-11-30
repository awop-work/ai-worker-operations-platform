# test-case-audit2-web-task-finalizer 実行Summary

- Task: test-case-audit2-web-task-finalizer
- Worker: slot-3
- Attempt: facce8c8-079e-4f54-9f5d-c172c40954f9
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-11-18T16:09:12.536Z

## 実行結果

固定コミット bf75211f7c29143edc6ad84e885b56c76a5d126a の指定27宣言を判定した。読み取り専用で確認し、テストの実行やファイル変更は行っていない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD; git cat-file -t bf75211f7c29143edc6ad84e885b56c76a5d126a: HEADが指定コミットと一致し、対象がcommitであることを確認。
- 静的照合: CASE|tests/task-finalizer/api.test.ts|35|残す|応答の工程順序が入れ替わると工程状態を誤認する。パーサーが順序を拒否することを確認する。|web:src/app/task-finalizer/task-finalizer-api.ts:106; web:src/app/task-finalizer/task-finalizer-api.ts:169; spec:requirements/04-workflow.md:180
- 静的照合: CASE|tests/task-finalizer/api.test.ts|42|残す|平坦な応答の外側に包装が追加された場合や未知のフィールドが混入した場合、契約違反を受け入れると不整合な状態を表示し得る。現行の厳格な応答境界を検証する。|web:src/app/task-finalizer/task-finalizer-api.ts:132; web:src/app/task-finalizer/task-finalizer-api.ts:141; web:tests/task-finalizer/api.test.ts:125
- 静的照合: CASE|tests/task-finalizer/api.test.ts|53|残す|特殊文字を含むIDで開始する際、URLのエンコード、操作、期待versionまたはCSRFが誤ると対象誤認や開始失敗につながる。ブラウザsmokeは固定IDでPOST件数を確認するが本文を照合しない。|web:src/app/task-finalizer/task-finalizer-api.ts:210; web:src/app/task-finalizer/task-finalizer-api.ts:250; web:tests/preview/browser-smoke.ts:431
- 静的照合: CASE|tests/task-finalizer/api.test.ts|77|統合後削除可|開始POSTが409を返すと競合として扱う必要がある。93行の409はGETのみ、interaction 183行は変換済みのCONFLICTを注入するため、POST側の変換を直接確認していない。93行のケースに有効なCSRF付きexecuteの409検証を追加した後なら削除できる。|web:src/app/task-finalizer/task-finalizer-api.ts:214; web:src/app/task-finalizer/task-finalizer-api.ts:250; web:tests/task-finalizer/api.test.ts:93; web:tests/task-finalizer/interaction.integration.test.ts:183
- 静的照合: CASE|tests/task-finalizer/api.test.ts|93|残す|読取時のHTTP失敗や例外を誤分類すると、アクセス拒否を一時障害として扱うなど復帰方法が変わる。HTTP分類と例外メッセージを信頼しない振る舞いを確認する。|web:src/app/task-finalizer/task-finalizer-api.ts:214; web:src/app/task-finalizer/task-finalizer-api.ts:241; web:src/app/task-finalizer/TaskFinalizerControls.tsx:209
- 静的照合: CASE|tests/task-finalizer/api.test.ts|108|残す|CSRF cookieが欠落または重複した状態で開始すると、曖昧なトークンを使った変更要求を送るおそれがある。共通API clientのテストではFinalizer固有のcookie選択と送信抑止を代替しない。|web:src/app/task-finalizer/task-finalizer-api.ts:192; web:src/app/task-finalizer/task-finalizer-api.ts:250
- 静的照合: CASE|tests/task-finalizer/api.test.ts|125|残す|要求と異なるProjectの応答を受け入れると別対象の状態を表示し得る。不正応答を通信不能と区別するAPI境界も確認する。35行と42行はparse関数への直接呼び出しであり、この変換を代替しない。|web:src/app/task-finalizer/task-finalizer-api.ts:161; web:src/app/task-finalizer/task-finalizer-api.ts:224; web:tests/task-finalizer/api.test.ts:35
- 静的照合: CASE|tests/task-finalizer/logic.test.ts|31|削除可|前工程未完了時に後工程を直接選ぶ検証だが、製品の一括開始経路は最初の未完了工程だけを選び、後工程を個別実行するUIを提供しない。順序表示と個別操作を出さない挙動はrender 51行が確認する。|web:src/app/task-finalizer/task-finalizer-logic.ts:83; web:src/app/task-finalizer/TaskFinalizerControls.tsx:159; web:tests/task-finalizer/render.integration.test.ts:51; spec:requirements/04-workflow.md:180
- 静的照合: CASE|tests/task-finalizer/logic.test.ts|38|統合後削除可|再試行可能な失敗と安全停止では開始可否が異なり、誤ると復帰不能または停止中の再送を招く。render 74行は表示を確認するが開始可否を確認せず、actionLabelの個別操作ラベルは製品UIで使われない。renderまたはinteractionで両状態の開始ボタンの可否を確認した後なら削除できる。|web:src/app/task-finalizer/task-finalizer-logic.ts:77; web:src/app/task-finalizer/task-finalizer-logic.ts:89; web:src/app/task-finalizer/TaskFinalizerControls.tsx:221; web:tests/task-finalizer/render.integration.test.ts:74
- 静的照合: CASE|tests/task-finalizer/logic.test.ts|58|削除可|非担当者相当のcanOperate=falseではパーサーがstepsを空にし、画面もパネルを隠す。このテストの非空stepsとfalseの組合せは通常のAPI経路を通らず、専用メッセージも画面で使われない。非表示はrender 65行が確認する。|web:src/app/task-finalizer/task-finalizer-api.ts:166; web:src/app/task-finalizer/TaskFinalizerControls.tsx:219; web:tests/task-finalizer/render.integration.test.ts:65
- 静的照合: CASE|tests/task-finalizer/render.integration.test.ts|51|残す|一括開始画面に順序と操作が表示され、工程ごとの開始操作を出さないことが必要。個別操作が露出すると後段だけの実行を利用者に促し得る。smokeは工程表示を確認するが禁止された個別ボタンの不存在までは確認しない。|web:src/app/task-finalizer/TaskFinalizerControls.tsx:226; web:tests/preview/browser-smoke.ts:435; spec:requirements/04-workflow.md:180
- 静的照合: CASE|tests/task-finalizer/render.integration.test.ts|65|残す|APIがcanOperate=falseを返したときにパネルを表示すると操作可能と誤認させる。403応答を扱うinteraction 264行とは成功応答上の判定が異なる。最終認可はサーバーにある。|web:src/app/task-finalizer/TaskFinalizerControls.tsx:219; web:tests/task-finalizer/interaction.integration.test.ts:264; spec:requirements/04-workflow.md:176
- 静的照合: CASE|tests/task-finalizer/render.integration.test.ts|74|残す|再試行可能な失敗と安全停止、その理由が表示されないと利用者が停止理由や復帰の手掛かりを把握できない。logic 38行はロジックの直接検証で表示を代替しない。|web:src/app/task-finalizer/TaskFinalizerControls.tsx:65; web:src/app/task-finalizer/TaskFinalizerControls.tsx:224; spec:requirements/09-interface-and-artifacts.md:77
- 静的照合: CASE|tests/task-finalizer/render.integration.test.ts|94|残す|初回適格性の取得が保留中に古い状態や開始操作が見えると対象を誤認させ得る。403や成功応答後の非表示とは異なる待機状態を確認する。|web:src/app/task-finalizer/TaskFinalizerControls.tsx:138; web:src/app/task-finalizer/TaskFinalizerControls.tsx:203; web:tests/task-finalizer/render.integration.test.ts:65
- 静的照合: CASE|tests/task-finalizer/render.integration.test.ts|108,118|削除可|対象外Task状態または検証Snapshot不在のfixtureはいずれもcanOperate=falseで、現行画面は理由・Task状態・stepsによらず同じ分岐でパネルを隠す。65行が同じ成功応答上の非表示分岐を確認し、サーバーによる適格性判定自体はこのUIテストでは検証しない。|web:src/app/task-finalizer/TaskFinalizerControls.tsx:219; web:src/app/task-finalizer/task-finalizer-api.ts:166; web:tests/task-finalizer/render.integration.test.ts:65
- 静的照合: CASE|tests/task-finalizer/interaction.integration.test.ts|94|残す|連続クリック時に保留状態の公開が遅れると同じ開始要求を重複送信し得る。smokeは単一キー操作のPOST件数であり連続操作を再現しない。|web:src/app/task-finalizer/TaskFinalizerControls.tsx:159; web:tests/preview/browser-smoke.ts:446
- 静的照合: CASE|tests/task-finalizer/interaction.integration.test.ts|145|残す|開始成功後の再取得が古いversionを返すと、完了表示が戻り再実行可能に見えるおそれがある。通常の成功テスト94行は古い再取得を再現しない。|web:src/app/task-finalizer/TaskFinalizerControls.tsx:109; web:src/app/task-finalizer/TaskFinalizerControls.tsx:184; web:tests/task-finalizer/interaction.integration.test.ts:94
- 静的照合: CASE|tests/task-finalizer/interaction.integration.test.ts|183|残す|開始が競合で拒否された際、最新状態を再取得しないと停止理由と再開案内が古いままになる。API 77行はエラー変換だけで画面の再取得を確認しない。|web:src/app/task-finalizer/TaskFinalizerControls.tsx:173; web:tests/task-finalizer/api.test.ts:77; spec:requirements/09-interface-and-artifacts.md:77
- 静的照合: CASE|tests/task-finalizer/interaction.integration.test.ts|213|残す|TaskとProjectの切替直後、新しい読取が終わる前に旧対象の情報や開始操作が残ると誤対象の表示・操作につながる。350行は旧executeの完了競合を扱う。|web:src/app/task-finalizer/TaskFinalizerControls.tsx:138; web:src/app/task-finalizer/TaskFinalizerControls.tsx:203; web:tests/task-finalizer/interaction.integration.test.ts:350
- 静的照合: CASE|tests/task-finalizer/interaction.integration.test.ts|264|残す|初回GETが403のとき再試行通知や操作を表示すると権限外のTaskについて誤った案内を出す。canOperate=falseの成功応答とはAPI失敗分類の経路が異なる。|web:src/app/task-finalizer/task-finalizer-api.ts:214; web:src/app/task-finalizer/TaskFinalizerControls.tsx:209; web:tests/task-finalizer/render.integration.test.ts:65
- 静的照合: CASE|tests/task-finalizer/interaction.integration.test.ts|288|残す|初回GETが503のときパネルを黙って隠すと、一時障害から利用者が復帰できない。再読込で成功状態に戻るまで確認する。|web:src/app/task-finalizer/TaskFinalizerControls.tsx:151; web:src/app/task-finalizer/TaskFinalizerControls.tsx:209; web:tests/task-finalizer/interaction.integration.test.ts:264
- 静的照合: CASE|tests/task-finalizer/interaction.integration.test.ts|323|削除可|注入APIのPromiseが拒否される場合を扱うが、実製品のcreateFinalizerApiはgetPayloadの例外を捕捉してUNAVAILABLEを返す。実経路の例外分類はapi 93行、一時障害の復帰表示はinteraction 288行で確認する。|web:src/app/task-finalizer/task-finalizer-api.ts:241; web:tests/task-finalizer/api.test.ts:93; web:tests/task-finalizer/interaction.integration.test.ts:288
- 静的照合: CASE|tests/task-finalizer/interaction.integration.test.ts|350|残す|旧対象の開始応答が新対象の読取中に成功または競合として到着すると、新対象の読取や表示を汚染し得る。TaskとProjectの各切替および旧ハンドラーの再実行を検証する。|web:src/app/task-finalizer/TaskFinalizerControls.tsx:95; web:src/app/task-finalizer/TaskFinalizerControls.tsx:119; web:src/app/task-finalizer/TaskFinalizerControls.tsx:177
- 静的照合: CASE|tests/task-finalizer/interaction.integration.test.ts|412|残す|同じIDへ戻るABA切替またはAPI差替え後、旧操作の完了が新操作の保留ロックを解除すると二重送信や古い結果表示につながる。350行は新操作が保留中の旧finallyを扱わない。|web:src/app/task-finalizer/TaskFinalizerControls.tsx:91; web:src/app/task-finalizer/TaskFinalizerControls.tsx:98; web:src/app/task-finalizer/TaskFinalizerControls.tsx:198; web:tests/task-finalizer/interaction.integration.test.ts:350
- 静的照合: CASE|tests/task-finalizer/interaction.integration.test.ts|487|残す|旧対象の開始後再取得が新対象の操作中に完了または失敗すると、新操作の表示を上書きしたり余分な再取得を開始したりし得る。350行の旧execute保留とは競合する処理段階が異なる。|web:src/app/task-finalizer/TaskFinalizerControls.tsx:119; web:src/app/task-finalizer/TaskFinalizerControls.tsx:184; web:tests/task-finalizer/interaction.integration.test.ts:350
- 静的照合: CASE|tests/task-finalizer/interaction.integration.test.ts|543|残す|画面破棄時に読取、開始、再取得の継続処理が到着すると、破棄済み画面への状態公開や不要な再取得が起き得る。対象切替テストは画面自体の破棄を確認しない。|web:src/app/task-finalizer/TaskFinalizerControls.tsx:103; web:src/app/task-finalizer/TaskFinalizerControls.tsx:138; web:src/app/task-finalizer/TaskFinalizerControls.tsx:173

## Findings

- 報告（未検証）: 判定は指定された宣言行単位で合計27件。削除可4件、統合後削除可2件、残す21件。
- 報告（未検証）: 要件はspecリポジトリのローカルrequirementsを参照した。正式TicketやADRは指定された読取範囲に含まれないため、APIの厳密なフィールド契約の仕様上の必須性までは確認していない。api.test.ts:42は現行の製品境界を守る判断とした。
- 報告（未検証）: 実行環境の準備やテスト実行は契約で許可されていないため、結論は静的照合に基づく。

## Follow-up

- なし
