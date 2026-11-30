# test-case-audit2-cp-oauth-and-confirmation-code 実行Summary

- Task: test-case-audit2-cp-oauth-and-confirmation-code
- Worker: slot-2
- Attempt: a85916b2-012b-4597-9520-22d0d26d3bea
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T02:29:43.094Z

## 実行結果

固定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f の35宣言を照合した。OAuth再試行の宣言1件と、製品経路では生成されない可変getterを使う宣言1件は削除可能と判断した。テストは実行していない。

## 変更Path

- なし

## 検証

- 読み取り専用調査: git rev-parse HEAD、対象テスト・製品コード・requirementsの照合: HEADは指定コミットと一致。実DB、実アプリ、外部サービスには接続せず、テストは実行していない。以下のCASEでいうスタブ検証はDBの競合やロールバック自体の実証ではない。
- CASE|tests/integration/github-oauth.test.ts|247|残す|開始時にStateとCookieのbindingが一致しない、またはCookie属性が壊れるとログインや境界保護が損なわれる|src/app/api/auth/github/start/route.ts:40、tests/integration/github-oauth.test.ts:247: 判定済み
- CASE|tests/integration/github-oauth.test.ts|283|残す|連続開始でbindingが再利用されると別トランザクションを分離できない。State値はスタブ生成なので実生成の一意性を証明しない|src/app/api/auth/github/start/route.ts:40、tests/integration/github-oauth.test.ts:283: 判定済み
- CASE|tests/integration/github-oauth.test.ts|319|残す|別ブラウザのCookieでcallbackした場合、bindingの受け渡しが壊れると他者のStateを利用できる。スタブによる経路検証であり、DBの比較は別途検証される|src/app/api/auth/github/callback/route.ts:75、tests/integration/application-session.test.ts:255: 判定済み
- CASE|tests/integration/github-oauth.test.ts|353|残す|正常callbackでState消費より先に認証やSession発行が進むと再利用を防げず、Cookieの欠落はログインを壊す|src/app/api/auth/github/callback/route.ts:82、tests/integration/github-oauth.test.ts:353: 判定済み
- CASE|tests/integration/github-oauth.test.ts|391|残す|State消費が拒否された場合に後続処理を止めなければ不正なcallbackからSessionを発行し得る|src/app/api/auth/github/callback/route.ts:82、tests/integration/github-oauth.test.ts:391: 判定済み
- CASE|tests/integration/github-oauth.test.ts|405|残す|State欠落時にstoreやproviderへ進むと不正callbackを受け入れる恐れがある|src/app/api/auth/github/callback/route.ts:69、tests/integration/github-oauth.test.ts:405: 判定済み
- CASE|tests/integration/github-oauth.test.ts|414|残す|欠落・重複・不正なbinding Cookieを受け入れると曖昧なブラウザ結合で認証が進む|src/app/api/auth/github/callback/route.ts:45、tests/integration/github-oauth.test.ts:414: 判定済み
- CASE|tests/integration/github-oauth.test.ts|439|残す|code欠落時もStateを消費しprovider呼出しを止める必要があり、順序が壊れると失敗済みStateが再利用可能になる|src/app/api/auth/github/callback/route.ts:82、tests/integration/github-oauth.test.ts:439: 判定済み
- CASE|tests/integration/github-oauth.test.ts|446|残す|providerのerrorとcodeが同時に届く場合もState消費後に拒否しなければ、失敗した認可から認証が進み得る|src/app/api/auth/github/callback/route.ts:88、tests/integration/github-oauth.test.ts:446: 判定済み
- CASE|tests/integration/github-oauth.test.ts|475|残す|provider、identity保存、Session発行のいずれかが失敗したとき、固定応答と後続停止が壊れると内部情報や不完全な認証結果が露出する|src/app/api/auth/github/callback/route.ts:101、tests/integration/github-oauth.test.ts:475: 判定済み
- CASE|tests/integration/github-oauth.test.ts|499|残す|runtime依存関係の取得失敗時に固定失敗応答へ収束しないと内部例外が外部に漏れ得る|src/app/api/auth/github/callback/route.ts:66、tests/integration/github-oauth.test.ts:499: 判定済み
- CASE|tests/integration/github-oauth.test.ts|513|削除可|再試行をスタブで手動拒否する検証は、正常時の消費呼出しと拒否時の後続停止を個別に検証する既存ケースの組合せ。実DBの一回限り消費は別ケースが扱う|tests/integration/github-oauth.test.ts:353、tests/integration/github-oauth.test.ts:391、tests/integration/application-session.test.ts:198: 判定済み
- CASE|tests/unit/confirmation-code-verification-port.test.ts|245|残す|正常照合で呼出元transactionを通さない、またはcodeやrecordを返すと原子性や秘密保持が壊れる。スタブは実ロールバックを証明しない|src/control-server/confirmation-code/confirmation-code-verification-port.ts:544、src/control-server/invite/invite-acceptance.ts:287: 判定済み
- CASE|tests/unit/confirmation-code-verification-port.test.ts|286|削除可|同じrecordのstatusが読取ごとに変わるgetterはテスト注入物であり、通常のPrisma結果や製品のrepository生成経路で生じる競合を表していない|tests/unit/confirmation-code-verification-port.test.ts:286、src/control-server/confirmation-code/confirmation-code-verification-port.ts:480、src/auth/invite-production-composition.ts:73: 判定済み
- CASE|tests/unit/confirmation-code-verification-port.test.ts|304|残す|保存層が例外を投げたとき、その値を成功判定として扱うと未照合の招待受諾につながる。安全なstoreエラーへの変換を確認する|src/control-server/confirmation-code/confirmation-code-verification-port.ts:582、tests/unit/confirmation-code-verification-port.test.ts:304: 判定済み
- CASE|tests/unit/confirmation-code-verification-port.test.ts|318|残す|repository生成失敗時に内部例外を漏らさず停止する検証を含む。空repositoryは注入された異常構成で、通常の製品経路を再現するものではない|src/control-server/confirmation-code/confirmation-code-verification-port.ts:558、tests/unit/confirmation-code-verification-port.test.ts:318: 判定済み
- CASE|tests/unit/confirmation-code-verification-port.test.ts|342|残す|照合鍵の取得失敗や不正な消費結果を成功扱いすると、本人確認や監査の整合性が失われる|src/control-server/confirmation-code/confirmation-code-verification-port.ts:598、tests/unit/confirmation-code-verification-port.test.ts:342: 判定済み
- CASE|tests/unit/confirmation-code-verification-port.test.ts|361|残す|期限切れSessionや招待、別Project、不正codeなどを照合前に拒否しないと権限外の消費や不要なDB変更が生じ得る|src/control-server/confirmation-code/confirmation-code-verification-port.ts:460、src/control-server/confirmation-code/confirmation-code-verification-port.ts:553: 判定済み
- CASE|tests/unit/confirmation-code-verification-port.test.ts|405|残す|異なるユーザーのSessionで既存codeを使った場合、消費せず拒否しなければ他人の確認を妨害または悪用できる|tests/unit/confirmation-code-verification-port.test.ts:405、src/control-server/confirmation-code/confirmation-code-lifecycle.ts:475: 判定済み
- CASE|tests/unit/confirmation-code-verification-port.test.ts|419|残す|再発行後の最新generationで誤入力が上限に達した場合、古いgenerationの更新や上限未通知が起こると試行制限が壊れる|tests/unit/confirmation-code-verification-port.test.ts:419、src/control-server/confirmation-code/confirmation-code-lifecycle.ts:618、requirements/02-project-access.md:57: 判定済み
- CASE|tests/unit/confirmation-code-verification-port.test.ts|446|残す|codeの期限と現在時刻が等しい境界で許可すると期限切れcodeを使えてしまう|tests/unit/confirmation-code-verification-port.test.ts:446、requirements/02-project-access.md:57: 判定済み
- CASE|tests/unit/confirmation-code-verification-port.test.ts|467|残す|消費後に監査追加が失敗した際、例外を外側へ伝えなければ消費だけがcommitされ得る。スタブは実DBでのrollback自体を証明しない|src/control-server/confirmation-code/confirmation-code-verification-port.ts:609、tests/unit/confirmation-code-verification-port.test.ts:467: 判定済み
- CASE|tests/unit/confirmation-code-verification-port.test.ts|492|残す|誤入力時の監査や返却値に入力codeを含めると、確認用秘密が保存先や呼出元へ露出する|src/control-server/confirmation-code/confirmation-code-verification-port.ts:521、tests/unit/confirmation-code-verification-port.test.ts:492: 判定済み
- CASE|tests/unit/awop-05-10-r72-question-read.test.ts|52|残す|保存質問と従来会話履歴を表示する際、識別子や投影が壊れると回答対象の混同や内部情報の露出が起きる|src/app/api/projects/[projectId]/requests/[requestId]/conversation/route-implementation.ts:137、tests/unit/awop-05-10-r72-question-read.test.ts:52: 判定済み
- CASE|tests/unit/awop-05-10-r72-question-read.test.ts|65|残す|未回答質問がないとき空配列を返せないと、会話を取得できてもクライアントが質問一覧を処理できない|src/app/api/projects/[projectId]/requests/[requestId]/conversation/route-implementation.ts:153、tests/unit/awop-05-10-r72-question-read.test.ts:65: 判定済み
- CASE|tests/unit/awop-05-10-r72-question-read.test.ts|72|残す|回答生成待ちの読取と保存質問の表示が同居するとき、片方が失われると利用者が待機状態または質問を誤認する|src/app/api/projects/[projectId]/requests/[requestId]/conversation/route-implementation.ts:182、tests/unit/awop-05-10-r72-question-read.test.ts:72: 判定済み
- CASE|tests/unit/awop-05-10-r72-question-read.test.ts|83|残す|GET中のreply状態がstaleなら会話を返さず利用不能を示す必要があり、誤って成功応答すると古い状態を利用者に提示する|src/app/api/projects/[projectId]/requests/[requestId]/conversation/route-implementation.ts:182、tests/unit/awop-05-10-r72-question-read.test.ts:83: 判定済み
- CASE|tests/unit/awop-05-10-r72-question-read.test.ts|94|残す|appendとretryの各操作でstale競合を一般障害や成功に誤変換すると、利用者が再試行判断を誤る|src/app/api/projects/[projectId]/requests/[requestId]/conversation/route-implementation.ts:231、tests/unit/awop-05-10-r72-question-read.test.ts:94: 判定済み
- CASE|tests/unit/awop-05-10-r72-question-read.test.ts|112|残す|retry対象が無効になったとき競合を返さないと、再実行が受理されたと利用者に誤認させる|src/app/api/projects/[projectId]/requests/[requestId]/conversation/route-implementation.ts:233、tests/unit/awop-05-10-r72-question-read.test.ts:112: 判定済み
- CASE|tests/unit/awop-05-10-r72-question-read.test.ts|123|残す|保存後のreply状態再取得がstaleの場合、保存済みmessageを成功として返すと不確かな状態を確定済みと誤認する|src/app/api/projects/[projectId]/requests/[requestId]/conversation/route-implementation.ts:282、tests/unit/awop-05-10-r72-question-read.test.ts:123: 判定済み
- CASE|tests/unit/awop-05-10-r72-question-read.test.ts|135|残す|Sessionや権限の拒否、所有者不一致時に質問読取へ進むと非公開会話が漏れ得る。membership・restore・projectは同じ認可拒否スタブであり個別の認可実装を証明しない|src/app/api/projects/[projectId]/requests/[requestId]/conversation/route-implementation.ts:123、tests/unit/awop-05-10-r72-question-read.test.ts:135、requirements/03-request-contract.md:134: 判定済み
- CASE|tests/unit/awop-05-10-r72-question-read.test.ts|147|残す|読取中の所有者変更、reader障害または不正データを成功として返すと会話の漏えいや不正な応答につながる|src/app/api/projects/[projectId]/requests/[requestId]/conversation/route-implementation.ts:149、tests/unit/awop-05-10-r72-question-read.test.ts:147: 判定済み
- CASE|tests/unit/awop-05-10-r72-question-read.test.ts|157|残す|readerがProject・Request・所有者の絞込みや安定した並びを失うと、別の質問の混入や表示順の変動が起きる。模擬Prismaへのquery確認であり実DB動作ではない|src/control-server/persistence/clarifying-question-repository.ts:1149、tests/unit/awop-05-10-r72-question-read.test.ts:157: 判定済み
- CASE|tests/unit/awop-05-10-r72-question-read.test.ts|179|残す|production向け依存関係の橋渡しでreaderが落ちると、個別routeのテストが成功しても本番の質問GETが利用不能になる|src/app/api/projects/[projectId]/requests/route-implementation.ts:529、tests/unit/awop-05-10-r72-question-read.test.ts:179: 判定済み
- CASE|tests/unit/awop-05-10-r72-question-read.test.ts|193|残す|回答済みと未回答を混在して返す際に分類や投影が壊れると、利用者が回答済み質問を再回答したり内部情報を閲覧したりする|src/app/api/projects/[projectId]/requests/[requestId]/conversation/route-implementation.ts:160、tests/unit/awop-05-10-r72-question-read.test.ts:193: 判定済み

## Findings

- 報告（未検証）: OAuthの経路テストは依存先をスタブ化している。Stateの実際の一回限り消費とbinding照合はtests/integration/application-session.test.ts:198、255のDBテストで別途扱われる。
- 報告（未検証）: 確認コードのtransactionおよび監査失敗の単体テストは、同じtransactionの受渡しと例外伝播を確認するが、実DBのロールバックを実証しない。
- 報告（未検証）: requirementsへの参照は提供されたspecリポジトリのローカル文書を示す。

## Follow-up

- なし
