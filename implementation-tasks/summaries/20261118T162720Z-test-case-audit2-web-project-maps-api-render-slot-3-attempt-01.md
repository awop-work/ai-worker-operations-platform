# test-case-audit2-web-project-maps-api-render 実行Summary

- Task: test-case-audit2-web-project-maps-api-render
- Worker: slot-3
- Attempt: 90d9f5ca-3e14-4781-885f-f0db6deadd2c
- Outcome: partial
- Execution Repository: web
- Updated At: 2026-11-18T16:27:20.977Z

## 実行結果

固定コミット bf75211f7c29143edc6ad84e885b56c76a5d126a の指定42宣言を各1回報告した。自動初期解析に関係する一部は、実装と要件の不一致を解消する判断根拠が不足しているため未判定。読み取り専用で照合し、テストは実行していない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: 指定コミットと一致。
- 読み取り専用のコード・要件・近接テスト照合: 指定42宣言を照合。隔離環境の準備なしにテストを実行しないという制約に従い、実行検証はしていない。
- CASE|tests/project-maps/api.test.ts|94|残す|初回表示でMap・権限・利用者・Runner・選択Draftの取得先や結合が壊れると別データ表示や操作不能につながる|src/app/project-maps/project-maps-api.ts:360、tests/project-maps/api.test.ts:98: 静的照合
- CASE|tests/project-maps/api.test.ts|115|残す|権限取得失敗時にMapまで失う、または個人Runnerを取得すると閲覧継続や情報境界が壊れる|src/app/project-maps/project-maps-api.ts:364、tests/project-maps/api.test.ts:126: 静的照合
- CASE|tests/project-maps/api.test.ts|135|残す|未解析Repositoryを選んだ際のクエリやDraft取得対象が誤ると別Repositoryの結果を表示し得る|src/app/project-maps/project-maps-api.ts:295、requirements/08-maps.md:132: 静的照合
- CASE|tests/project-maps/api.test.ts|158|残す|Map参照と異なるRepositoryのDraftが返された場合に拒否しないと誤った下書きを表示する|src/app/project-maps/project-maps-api.ts:277、src/app/project-maps/project-maps-api.ts:383: 静的照合
- CASE|tests/project-maps/api.test.ts|176|残す|再解析の開始POSTで選択IDやCSRFが失われる、または成功応答を解釈できないと開始できない|src/app/project-maps/project-maps.tsx:974、src/app/project-maps/project-maps-api.ts:415: 静的照合
- CASE|tests/project-maps/api.test.ts|218|残す|開始応答が既存Draftの再開を示す場合に識別子を失うと、その結果を正しく扱えない|src/app/project-maps/project-maps-logic.ts:874、src/app/project-maps/project-maps-logic.ts:917、tests/project-maps/logic.test.ts:271: 静的照合
- CASE|tests/project-maps/api.test.ts|259|残す|Draft変更のVersionや送信先、409分類が壊れると競合時の復帰や提出が損なわれる|src/app/project-maps/project-maps-api.ts:424、src/app/project-maps/project-maps-api.ts:434、requirements/08-maps.md:146: 静的照合
- CASE|tests/project-maps/api.test.ts|313|残す|再解析条件の選択IDやrefresh指定が欠落すると別対象の条件を読み、開始できない場合がある|src/app/project-maps/project-maps-api.ts:334、src/app/project-maps/project-maps.tsx:542: 静的照合
- CASE|tests/project-maps/api.test.ts|337|残す|選択Runnerの最新状態がオフラインまたは取得失敗の際、古い状態を開始可能と扱うと誤案内する|src/app/project-maps/project-maps-api.ts:347、tests/project-maps/interaction.integration.test.ts:1135: 静的照合
- CASE|tests/project-maps/api.test.ts|351|残す|条件取得の403・404・409・503を区別できないと対象変更や権限エラーの復帰案内を誤る|src/app/project-maps/project-maps-api.ts:154、src/app/project-maps/project-maps-api.ts:341: 静的照合
- CASE|tests/project-maps/api.test.ts|358|統合後削除可|不正なアクセサー応答を読み込む場合、getter実行や不正応答の後続Runner取得が起こり得る。通常のJSON応答ではgetterは発生せず、parser側の同じgetter拒否は既存テストにある。API側のINVALID_RESPONSEと後続取得なしを同テストへ移すことが削除条件|tests/project-maps/logic.test.ts:368、tests/project-maps/api.test.ts:358、src/app/project-maps/project-maps-api.ts:344: 静的照合
- CASE|tests/project-maps/api.test.ts|375|残す|選択済みRepositoryとRunnerの正しい条件DTOを受け入れられないと再解析を開始できない。313のfixtureとは異なる固定DTOをAPI経由で照合する|tests/project-maps/api.test.ts:313、tests/project-maps/api.test.ts:375、src/app/project-maps/project-maps-logic.ts:740: 静的照合
- CASE|tests/project-maps/api.test.ts|382|統合後削除可|選択Runnerと条件内IDが欠落・不一致なら別対象の条件で操作し得る。parserの同じ3変種は既存で検証済みだが、APIでINVALID_RESPONSEになる検証を既存APIケースへ移す必要がある|tests/project-maps/logic.test.ts:349、tests/project-maps/api.test.ts:382、src/app/project-maps/project-maps-api.ts:345: 静的照合
- CASE|tests/project-maps/api.test.ts|396|残す|理由を入力しないDraft提出・確定でnullが送信されると契約不一致により操作が失敗し得る|src/app/project-maps/project-maps.tsx:1039、src/app/project-maps/project-maps-api.ts:434: 静的照合
- CASE|tests/project-maps/api.test.ts|413|残す|MemberまたはViewerの進捗取得で管理者用条件や個人Runnerを要求すると閲覧不能や不要な情報取得が起きる|src/app/project-maps/project-maps-api.ts:360、tests/project-maps/api.test.ts:413、requirements/08-maps.md:134: 静的照合
- CASE|tests/project-maps/api.test.ts|434|統合後削除可|条件取得が例外で失敗した際、不正DTOと誤分類すると復帰案内が変わる。API取得例外をUNAVAILABLEとして検証する条件を351のケースに追加すれば、例外メッセージ固有の文字列は不要|src/app/project-maps/project-maps-api.ts:340、tests/project-maps/api.test.ts:351: 静的照合
- CASE|tests/project-maps/api.test.ts|439|残す|Draft変更の不正成功応答と通信例外を混同すると異なる障害を同じ復帰案内にする|src/app/project-maps/project-maps-api.ts:424、src/app/project-maps/project-maps.tsx:120: 静的照合
- CASE|tests/project-maps/api.test.ts|450|残す|注入clientにmutationメソッドがないフォールバックでCSRF・同一origin・409・不正JSONの処理が壊れると変更失敗や誤案内が起きる|src/app/project-maps/project-maps-api.ts:218、tests/project-maps/api.test.ts:450: 静的照合
- CASE|tests/project-maps/api.test.ts|471|統合後削除可|Map取得の例外を権限拒否と誤分類すると、通信障害を権限不足と誤案内する。通常の取得例外をUNAVAILABLEとする検証を既存Map APIケースへ追加すれば、Proxy固有の例外を別宣言で維持する必要はない|src/app/project-maps/project-maps-api.ts:295、tests/project-maps/render.integration.test.ts:238: 静的照合
- CASE|tests/project-maps/render.integration.test.ts|73|残す|通常MapとDraft表示でタブ、選択状態、Repository情報や表示範囲が壊れると利用者が内容や対象を取り違える|src/app/project-maps/project-maps.tsx:315、tests/project-maps/render.integration.test.ts:94: 静的照合
- CASE|tests/project-maps/render.integration.test.ts|133|未判定|Viewerの選択操作と管理者条件の非取得は必要だが、自動解析の表示期待は明示開始要件と矛盾する。仕様の更新有無を確認し、必要なViewer表示を切り出す必要がある|requirements/08-maps.md:134、requirements/08-maps.md:136、tests/project-maps/interaction.integration.test.ts:1005: 静的照合
- CASE|tests/project-maps/render.integration.test.ts|162|残す|複数Repositoryで代表Mapを選択対象のMapとして表示すると誤った基準Commitを示す|src/app/project-maps/project-maps.tsx:315、requirements/08-maps.md:132: 静的照合
- CASE|tests/project-maps/render.integration.test.ts|180|残す|MemberのDraft提出と管理者確定の操作表示が混同されると利用者が権限や次の操作を誤解する。UI表示は認可の代替ではない|requirements/08-maps.md:138、requirements/08-maps.md:146、tests/project-maps/render.integration.test.ts:198: 静的照合
- CASE|tests/project-maps/render.integration.test.ts|205|残す|空MapとDraft未作成を混同すると利用者が現在の構成状態を判断できない|src/app/project-maps/project-maps.tsx:317、tests/project-maps/render.integration.test.ts:205: 静的照合
- CASE|tests/project-maps/render.integration.test.ts|238|残す|初回取得失敗で見出し・alert・再試行ボタンが欠けると障害を認識し復帰できない|tests/project-maps/render.integration.test.ts:238、src/app/project-maps/project-maps.tsx:721: 静的照合
- CASE|tests/project-maps/render.integration.test.ts|257|削除可|指定入力は未解析Repositoryの進捗表示で、assertionは条件取得の権限失敗や復帰メッセージを確認していない。同じ進捗モーダルと開始ボタン非表示は528で観測される|tests/project-maps/render.integration.test.ts:257、tests/project-maps/render.integration.test.ts:528、src/app/project-maps/project-maps.tsx:673: 静的照合
- CASE|tests/project-maps/render.integration.test.ts|269|残す|再解析の確認ダイアログでUUIDを含むRepository名とIDが混同・切断されると操作対象を誤認する|src/app/project-maps/project-maps.tsx:399、src/app/project-maps/project-maps.tsx:428、src/app/project-maps/project-maps.tsx:1257: 静的照合
- CASE|tests/project-maps/render.integration.test.ts|304|残す|保存済み解析段階や報告時刻、古い進捗の警告が欠けると処理状況を誤認する|src/app/project-maps/project-maps.tsx:1112、tests/project-maps/render.integration.test.ts:304: 静的照合
- CASE|tests/project-maps/render.integration.test.ts|328|統合後削除可|不正な進捗識別子・時刻・failureCodeを受け入れると誤表示や内部情報露出につながる。Map側parserの類似例だけではoptions側呼び出しを保証しないため、同じ不正値を既存parserテストへ追加してから削除する|tests/project-maps/logic.test.ts:459、src/app/project-maps/project-maps-logic.ts:674、tests/project-maps/render.integration.test.ts:328: 静的照合
- CASE|tests/project-maps/render.integration.test.ts|338|残す|最終報告から60秒の境界や終了状態を誤判定すると進行状況の鮮度を誤案内する。近接操作テストは正確な境界と全終了状態を網羅しない|src/app/project-maps/project-maps-logic.ts:170、tests/project-maps/interaction.integration.test.ts:660: 静的照合
- CASE|tests/project-maps/render.integration.test.ts|350|統合後削除可|期限切れ進捗を生のコードや開始操作として表示すると状態を誤認する。304の期限切れ表示へ生コード非表示と開始ボタン非表示のassertionを移せば統合できる|tests/project-maps/render.integration.test.ts:304、tests/project-maps/render.integration.test.ts:350: 静的照合
- CASE|tests/project-maps/render.integration.test.ts|369|残す|進捗を閉じた後のpollingで勝手に再表示される、またはDraft到着後に閉じないと作業を妨げる。操作テストは関連遷移を個別に検証するが本ケースは実Map pollingを通して連続遷移を観測する|tests/project-maps/render.integration.test.ts:369、tests/project-maps/interaction.integration.test.ts:932、tests/project-maps/interaction.integration.test.ts:1214: 静的照合
- CASE|tests/project-maps/render.integration.test.ts|420|残す|内部Version 0を表示上1へ変換しないと利用者に誤った番号を示す。入力欄不在は近接操作テストと重なるが番号のassertionは別途必要|requirements/08-maps.md:126、tests/project-maps/interaction.integration.test.ts:196、tests/project-maps/render.integration.test.ts:426: 静的照合
- CASE|tests/project-maps/render.integration.test.ts|429|削除可|Draft確認時に進捗モーダルを自動表示すると下書き操作を妨げる。同じ入口でDraft表示とモーダル不在は操作テストで確認済み|tests/project-maps/interaction.integration.test.ts:882、tests/project-maps/render.integration.test.ts:429: 静的照合
- CASE|tests/project-maps/render.integration.test.ts|445|残す|コードのimport関係をフォルダー包含と混同すると依存関係を誤表示する。切替操作テストは包含のみの空表示を確認していない|requirements/08-maps.md:74、tests/project-maps/interaction.integration.test.ts:1145、tests/project-maps/render.integration.test.ts:445: 静的照合
- CASE|tests/project-maps/render.integration.test.ts|460|未判定|このテストは選択外RepositoryのImpact Mapを同じ応答へ注入するが、通常のAPI parserはその応答を拒否する。通常経路で表示すべき変更履歴の契約と、この防御表示を残す意図の確認が必要|src/app/project-maps/project-maps-logic.ts:632、src/app/project-maps/project-maps.tsx:329、tests/project-maps/render.integration.test.ts:460: 静的照合
- CASE|tests/project-maps/render.integration.test.ts|474|残す|階層のあるRepositoryで親子関係やファイルの開閉表示が壊れると構成をたどれない|tests/project-maps/render.integration.test.ts:474、requirements/08-maps.md:72: 静的照合
- CASE|tests/project-maps/render.integration.test.ts|494|残す|MemberとViewerが進捗段階・日時・鮮度を見られない、または管理者Runner情報を表示すると閲覧と情報境界が損なわれる|tests/project-maps/render.integration.test.ts:494、src/app/project-maps/project-maps.tsx:1112: 静的照合
- CASE|tests/project-maps/render.integration.test.ts|519|未判定|登録後の自動解析表示と手動開始なしを期待するが、要件は登録だけでは実行せず管理者が明示開始すると定める。正本の改訂または実装修正の判断が必要|requirements/08-maps.md:134、requirements/08-maps.md:136、tests/project-maps/render.integration.test.ts:519: 静的照合
- CASE|tests/project-maps/render.integration.test.ts|528|未判定|未解析Repositoryに全Roleで進捗専用モーダルを出し開始操作を隠す期待は、管理者の明示開始要件との整合が不明。進捗中の閲覧と未開始時の操作を分ける仕様判断が必要|requirements/08-maps.md:134、requirements/08-maps.md:136、src/app/project-maps/project-maps.tsx:656: 静的照合
- CASE|tests/project-maps/render.integration.test.ts|541|統合後削除可|Map取得例外から内部詳細を読んだり表示したりすると障害画面を壊す。通常例外の安全なfallbackは238で検証されているため、例外messageを読まない確認を238へ移してから削除する|tests/project-maps/render.integration.test.ts:238、tests/project-maps/render.integration.test.ts:541: 静的照合
- CASE|tests/project-maps/render.integration.test.ts|554|残す|Map取得が明示的に権限拒否された場合、一般的な通信障害と同じ表示では利用者が対応を誤る|tests/project-maps/render.integration.test.ts:554、src/app/project-maps/project-maps-api.ts:154: 静的照合

## Findings

- 報告（未検証）: 要件 requirements/08-maps.md:134 と :136 は初期解析をProject Adminの明示操作とし、Repository登録だけでは実行しない。一方、src/app/project-maps/project-maps.tsx:1138 と複数テストは自動解析を案内するため、該当テストの正否はこの不一致の解決に依存する。
- 報告（未検証）: tests/project-maps/api.test.ts:450 のフォールバックPOST 409はSTATE_CONFLICTを期待する一方、注入client経由のtransitionDraftはVERSION_CONFLICTを指定する。分岐間の分類差は src/app/project-maps/project-maps-api.ts:227 と :250 に見える。実行検証や契約判断はしていない。
- 報告（未検証）: 指定行は api.test.ts 19件、render.integration.test.ts 23件の計42件。動的なroleループは宣言行ごとに1件として報告した。

## Follow-up

- 初期解析の自動開始と明示開始について、適用すべき最新の正式要件または決定を確認する。
- 変更履歴に選択外Repositoryのデータが渡る経路と、防御表示を維持する必要性を確認する。
