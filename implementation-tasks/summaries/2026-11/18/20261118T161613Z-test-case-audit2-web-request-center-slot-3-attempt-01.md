# test-case-audit2-web-request-center 実行Summary

- Task: test-case-audit2-web-request-center
- Worker: slot-3
- Attempt: 3b7671ac-ed59-4bd4-be8d-56fbedf79a6e
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-11-18T16:16:13.470Z

## 実行結果

固定コミット bf75211f7c29143edc6ad84e885b56c76a5d126a の指定26宣言を判定した。製品・テストを変更せず、静的に照合した。

## 変更Path

- なし

## 検証

- CASE|tests/request-center/api.test.ts|26|削除可|注入fetchが独自getter付き例外を投げる条件で、通常の通信失敗の分類にgetter読み取りの検査は必要ない。外部例外を認可失敗に変換する回帰は35・279とは別の条件だが、通常のBrowser fetchからこのgetterの到達根拠はない|src/app/request-center/request-center-api.ts:322、tests/request-center/api.test.ts:126: 静的照合
- CASE|tests/request-center/api.test.ts|35|削除可|モックjsonがgetter付きオブジェクトを返して例外を偽装する条件で、通常のJSON応答ではgetterは生成されない。279も同じ人工的な応答条件であり、実通信の障害を検証する代替にはならない|src/app/request-center/request-center-api.ts:357、tests/request-center/api.test.ts:279: 静的照合
- CASE|tests/request-center/api.test.ts|51|残す|一覧取得、作成、初回会話送信のURL・payload・CSRFや公開／非公開の応答形状がずれると開始または再開が壊れる。render試験はAPIを模擬しており通信契約の代替にならない|src/app/request-center/request-center-api.ts:335、src/app/request-center/request-center-api.ts:357、src/app/request-center/request-center-api.ts:373、tests/request-center/render.integration.test.ts:340: 静的照合
- CASE|tests/request-center/api.test.ts|102|残す|一覧に別Projectのレコードが混入したとき拒否されなければ異なる範囲の応答を正常扱いする。表示側の絞り込み試験はAPI境界の拒否を検証しない|src/app/request-center/request-center-api.ts:109、src/app/request-center/request-center-api.ts:344、tests/request-center/logic.test.ts:30: 静的照合
- CASE|tests/request-center/api.test.ts|114|残す|privateRequestsに承認済みのレコードが返る契約不整合を見逃すと不正なコレクションを正常扱いする。表示側のstatus絞り込みは応答全体の拒否とは異なる|src/app/request-center/request-center-api.ts:161、tests/request-center/logic.test.ts:30: 静的照合
- CASE|tests/request-center/api.test.ts|126|残す|403・400・503を誤分類すると権限、入力、障害の案内が変わり、権限拒否時の再送制御も変わる。render試験は分類済みの模擬結果を使う|src/app/request-center/request-center-api.ts:284、src/app/request-center/request-center.tsx:69、src/app/request-center/request-center.tsx:359: 静的照合
- CASE|tests/request-center/api.test.ts|139|削除可|Browser clientをオブジェクト展開して包む条件は製品経路に確認できない。実際のclientによる403分類は126が検証する|src/app/request-center/request-center.tsx:189、src/app/request-center/request-center-api.ts:312、tests/request-center/api.test.ts:126: 静的照合
- CASE|tests/request-center/api.test.ts|145|残す|CSRF情報が欠けた作成・送信で通信を開始すると安全な送信に必要な情報がないまま操作を試みる。どちらも製品の初回送信経路で使われる|src/app/request-center/request-center-api.ts:357、src/app/request-center/request-center-api.ts:373、src/app/request-center/request-center.tsx:364: 静的照合
- CASE|tests/request-center/api.test.ts|155|残す|送信後に別Requestの応答が返って結果不明となり再試行する場合、同じキーを失うと重複送信の可能性がある。400行のUI試験は模擬APIでキーを観測しない|src/app/request-center/request-center-api.ts:383、src/app/request-center/request-center-api.ts:395、tests/request-center/render.integration.test.ts:400: 静的照合
- CASE|tests/request-center/api.test.ts|170|残す|識別不能な409の本文から特定の競合理由を推測すると、実際と異なる復旧案内になる。3種のコードを同じ一般競合として扱う境界を検証する|src/app/request-center/request-center-api.ts:297、src/app/request-center/request-center.tsx:88: 静的照合
- CASE|tests/request-center/api.test.ts|182|残す|Runner利用不能と一般的な503の区別が失われると接続すべきRunnerの案内が出ない。画面試験はreasonを直接模擬するためHTTP応答からの変換を検証しない|src/app/request-center/request-center-api.ts:302、tests/request-center/render.integration.test.ts:460、requirements/12-acceptance-scenarios.md:259: 静的照合
- CASE|tests/request-center/api.test.ts|193|残す|withdrawnAt・前状態・現在状態の不整合が受理されると取下げ状態を誤認し、不正なRequest表示につながる。表全体の凍結や内部フィールド除外のassertionは必要性を別途絞り込める|src/app/request-center/request-center-api.ts:115、src/app/request-center/request-center-api.ts:154、src/app/request-center/request-center-logic.ts:23: 静的照合
- CASE|tests/request-center/api.test.ts|237|削除可|Proxyのgetter順序と例外優先順位は通常のJSON応答で利用者が観測できない実装詳細。取下げ状態の受理・拒否は193、Project不一致は102で確認される|src/app/request-center/request-center-api.ts:106、tests/request-center/api.test.ts:193、tests/request-center/api.test.ts:102: 静的照合
- CASE|tests/request-center/api.test.ts|279|削除可|モックjsonが例外を投げるgetter付きレコードを返す人工的条件で、通常のJSON応答からは到達しない。35も同じ人工的条件であり削除の前提となる代替ではない|src/app/request-center/request-center-api.ts:364、tests/request-center/api.test.ts:35: 静的照合
- CASE|tests/request-center/logic.test.ts|18|残す|空白・NUL・前後空白付き入力の判定が壊れると送信不能な入力の案内や実際に送る本文が変わる。正常なtrimはAPI試験にあるが、無効入力の二分岐は別途必要|src/app/request-center/request-center-logic.ts:14、src/app/request-center/request-center.tsx:335、tests/request-center/api.test.ts:82: 静的照合
- CASE|tests/request-center/logic.test.ts|30|統合後削除可|Project・本人・承認前状態による表示の絞り込みは画面試験244・297が観測するが、更新日時順はその代替に含まれない。複数件の更新日時順を画面試験に追加してから削除する|src/app/request-center/request-center-logic.ts:38、tests/request-center/render.integration.test.ts:244、tests/request-center/render.integration.test.ts:297: 静的照合
- CASE|tests/request-center/logic.test.ts|55|残す|同一Requestの古い版と新しい版が一覧に混在したとき、古い版が残ると状態や再開先の表示が古くなる。画面試験は重複版を入力していない|src/app/request-center/request-center-logic.ts:43、tests/request-center/render.integration.test.ts:297: 静的照合
- CASE|tests/request-center/logic.test.ts|65|残す|URLに特別な文字がある識別子をそのまま埋め込むと経路が分割され、別の詳細に遷移するか404になる。通常IDの画面試験はエンコードを検出しない|src/app/request-center/request-center-logic.ts:74、src/app/request-center/request-center.tsx:387、tests/request-center/render.integration.test.ts:293: 静的照合
- CASE|tests/request-center/render.integration.test.ts|215|残す|初期表示でタブ・ラベル・非公開案内や作成パネルの関連付けが欠けると操作や公開範囲を理解しにくくなる。297は切替後を検証し初期表示の全要素を代替しない|src/app/request-center/request-center.tsx:398、tests/request-center/render.integration.test.ts:297、requirements/09-interface-and-artifacts.md:33: 静的照合
- CASE|tests/request-center/render.integration.test.ts|244|残す|URLのtab指定が無視または不正値で誤処理されると再開入口が意図した画面を開けない。297はキーボード切替でありrouteのquery解釈を通らない|src/app/projects/[projectId]/requests/page.tsx:8、tests/request-center/render.integration.test.ts:297: 静的照合
- CASE|tests/request-center/render.integration.test.ts|297|残す|矢印キーのタブ切替が壊れるとキーボード利用者が再開一覧や新規作成へ移れない。244は初期queryでありキー操作を検証しない|src/app/request-center/request-center.tsx:398、tests/request-center/render.integration.test.ts:244: 静的照合
- CASE|tests/request-center/render.integration.test.ts|340|残す|新規作成後の初回メッセージ送信・遷移が途切れると利用者はChatを開始できない。API試験は画面の送信順序と遷移を観測しない|src/app/request-center/request-center.tsx:329、tests/request-center/api.test.ts:51、requirements/03-request-contract.md:70: 静的照合
- CASE|tests/request-center/render.integration.test.ts|375|残す|作成時の404を既存Requestの不在として表示すると、利用者がProjectの状態確認という適切な復旧先を判断できない。440は別のエラー分類である|src/app/request-center/request-center.tsx:84、src/app/request-center/request-center.tsx:347、tests/request-center/render.integration.test.ts:440: 静的照合
- CASE|tests/request-center/render.integration.test.ts|400|残す|作成成功後に初回送信が失敗した場合、入力と作成済みRequestを保持せず再試行すると入力喪失や重複Requestが生じる|src/app/request-center/request-center.tsx:347、src/app/request-center/request-center.tsx:364、src/app/request-center/request-center.tsx:378: 静的照合
- CASE|tests/request-center/render.integration.test.ts|440|残す|作成APIが入力不正を返した場合に本文を失う、または空入力と誤案内すると利用者が修正・再試行できない。375はNOT_FOUNDの案内を検証する|src/app/request-center/request-center.tsx:80、src/app/request-center/request-center.tsx:349、tests/request-center/render.integration.test.ts:375: 静的照合
- CASE|tests/request-center/render.integration.test.ts|460|残す|Runnerが利用できないときに権限不足と誤案内したり再試行を塞いだりすると、利用者はRunner接続による復旧を進められない。182はAPI分類のみを検証する|src/app/request-center/request-center.tsx:98、tests/request-center/api.test.ts:182、requirements/12-acceptance-scenarios.md:259: 静的照合

## Findings

- 報告（未検証）: 26宣言を各1回報告した。残す20、削除可5、統合後削除可1。
- 報告（未検証）: requirements の参照は spec リポジトリ相対、tests と src の参照は web リポジトリ相対。
- 報告（未検証）: 指定された tests/request-center/interaction.integration.test.ts は作業ツリーに存在しなかった。存在する近接テストと製品経路を比較して判定した。
- 報告（未検証）: 隔離環境は準備せず、テストや実アプリは実行していない。

## Follow-up

- なし
