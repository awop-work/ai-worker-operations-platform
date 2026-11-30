# test-case-audit2-runner-transport-connect-authorization 実行Summary

- Task: test-case-audit2-runner-transport-connect-authorization
- Worker: slot-2
- Attempt: bb899eda-ba8f-4dbe-a5a0-cfe750b2925c
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-18T17:30:20.888Z

## 実行結果

固定コミット 8b19f239580201c5b686fb65d7850c9439cbde6f の指定24宣言を判定した。23件は残し、1件は既存の近いテストで代替できるため削除可と判断した。読み取り専用の調査であり、テストは実行していない。

## 変更Path

- なし

## 検証

- CASE|tests/unit/awop-05-05-transport-session/connection-and-handshake.test.ts|16|残す|Runner・Session・復元世代のいずれかが違う応答を同一視すると旧Sessionの結果を受け入れ得る。Proxyによる読取順序の検査自体は同一性の要件とは別。|src/transport/transport-session-contract.ts:88、src/transport/conversation-transport-http.ts:477、spec/requirements/10-deployment-and-quality.md:126: 確認
- CASE|tests/unit/awop-05-05-transport-session/connection-and-handshake.test.ts|40|残す|初回接続時に接続要求のID・世代・対応バージョンまたは確立結果が食い違うと通信相手との識別と交渉が壊れる。|src/transport/transport-session.ts:468、src/transport/transport-session.ts:521、spec/requirements/05-local-runner.md:139: 確認
- CASE|tests/unit/awop-05-05-transport-session/connection-and-handshake.test.ts|63|残す|WSS指定が接続境界に伝播しなければ仕様上許された通信方式で接続できない。HTTPSのケースはWSSの伝播を確認しない。|src/transport/transport-session.ts:479、spec/requirements/05-local-runner.md:139、tests/unit/awop-05-05-transport-session/connection-and-handshake.test.ts:40: 確認
- CASE|tests/unit/awop-05-05-transport-session/connection-and-handshake.test.ts|75|残す|非同期Credential検査が完了する前に接続すれば、未確認の資格でSessionが発行され得る。検査拒否の同期結果だけでは待機順序を検証できない。|src/transport/transport-session.ts:268、src/transport/transport-session.ts:468、tests/unit/awop-05-05-transport-session/connection-and-handshake.test.ts:93: 確認
- CASE|tests/unit/awop-05-05-transport-session/connection-and-handshake.test.ts|93|残す|利用不能なCredentialで接続を試みた際にConnectorが呼ばれると、失効済みRunnerのSessionが成立し得る。|src/transport/transport-session.ts:268、src/transport/transport-session.ts:468、spec/requirements/05-local-runner.md:143: 確認
- CASE|tests/unit/awop-05-05-transport-session/connection-and-handshake.test.ts|105|残す|再接続時のCredential検査が例外を投げた場合に旧Sessionが残ると、認証状態を確認できないまま通信が続く。例外の見かけの分類を信用しない点も検証する。|src/transport/transport-session.ts:268、src/transport/transport-session.ts:468: 確認
- CASE|tests/unit/awop-05-05-transport-session/connection-and-handshake.test.ts|122|残す|Connectorが例外を投げた再接続で旧Sessionを誤って破棄すると、接続候補の失敗だけで既存通信が停止する。例外を安全なエラーへ変換することも確認する。|src/transport/transport-session.ts:491、src/transport/transport-session.ts:528: 確認
- CASE|tests/unit/awop-05-05-transport-session/connection-and-handshake.test.ts|138|残す|明示的な接続拒否は例外と別の応答経路であり、旧Sessionを保持しつつ既知の拒否を返せなければ通信継続または障害判別が壊れる。|src/transport/transport-session.ts:497、tests/unit/awop-05-05-transport-session/connection-and-handshake.test.ts:122: 確認
- CASE|tests/unit/awop-05-05-transport-session/connection-and-handshake.test.ts|154|残す|Connectorが未知の拒否詳細を返すとき、その内容をそのまま公開すると内部情報がエラーへ漏れる。既知の拒否コードのケースとは異なる。|src/transport/transport-session.ts:497、tests/unit/awop-05-05-transport-session/connection-and-handshake.test.ts:138: 確認
- CASE|tests/unit/awop-05-05-transport-session/connection-and-handshake.test.ts|162|残す|再接続後に旧Channelや旧SessionのCommand・Resultが有効なままだと、切断前の更新が受理され得る。|src/transport/transport-session.ts:353、src/transport/transport-session.ts:521、spec/requirements/05-local-runner.md:121、spec/requirements/05-local-runner.md:143: 確認
- CASE|tests/unit/awop-05-05-transport-session/connection-and-handshake.test.ts|185|残す|相手が未対応Schemaを選択した場合に候補Channelを閉じず昇格すると互換性のない通信や資源漏れが生じる。|src/transport/transport-session.ts:509: 確認
- CASE|tests/unit/awop-05-05-transport-session/connection-and-handshake.test.ts|197|残す|不正なHandshake応答でも候補Channelが存在する場合、拒否時に閉じなければ資源が残る。未対応Schemaとは別の応答検証経路。|src/transport/transport-session.ts:504、tests/unit/awop-05-05-transport-session/connection-and-handshake.test.ts:185: 確認
- CASE|tests/unit/awop-05-05-transport-session/connection-and-handshake.test.ts|209|残す|不正なProtocolやHTTP Originを受け入れると、許可されない通信方式や安全でない接続先を使用し得る。|tests/unit/awop-05-05-transport-session/connection-and-handshake.test.ts:209、spec/requirements/05-local-runner.md:139: 確認
- CASE|tests/unit/awop-05-05-transport-session/message-authorization.test.ts|14|残す|正常なCommand受信とResult送信でCredentialとProjectの両ゲートを通らなければ、不正な操作の受理や送信につながる。|src/transport/transport-session.ts:403、src/transport/transport-session.ts:596、src/transport/transport-session.ts:722、spec/requirements/05-local-runner.md:141: 確認
- CASE|tests/unit/awop-05-05-transport-session/message-authorization.test.ts|32|残す|非同期Credential認可の完了前にResultを送信すると、最終的に拒否される情報が外部へ送られ得る。正常系の呼出回数検査では順序を保証できない。|src/transport/transport-session.ts:291、src/transport/transport-session.ts:722、tests/unit/awop-05-05-transport-session/message-authorization.test.ts:14: 確認
- CASE|tests/unit/awop-05-05-transport-session/message-authorization.test.ts|49|残す|接続後にCredentialが失効した場合に送信を止めずSessionを閉じなければ、失効済みRunnerが後続操作を続行できる。|src/transport/transport-session.ts:291、src/transport/transport-session.ts:207、spec/requirements/05-local-runner.md:143: 確認
- CASE|tests/unit/awop-05-05-transport-session/message-authorization.test.ts|74|残す|接続後にProject権限が失われたEventを送ると権限外の更新が発生する。Credential失効と異なりSessionは維持される。|src/transport/transport-session.ts:325、src/transport/transport-session.ts:730、spec/requirements/05-local-runner.md:141: 確認
- CASE|tests/unit/awop-05-05-transport-session/message-authorization.test.ts|90|残す|現在の復元世代変更、scope欠落、Project不一致を受理すると旧状態や権限外Projectの操作が通る。同じテスト内のSchema検査は139行と重複するが他の条件は代替されない。|src/transport/transport-session.ts:362、src/transport/transport-session.ts:325、tests/unit/awop-05-05-transport-session/message-authorization.test.ts:139、spec/requirements/10-deployment-and-quality.md:126: 確認
- CASE|tests/unit/awop-05-05-transport-session/message-authorization.test.ts|139|残す|入出力双方でSchema・世代・Payload検証が認可前に失敗しなければ、不正な操作を認可または送信し得る。90行には両方向と認可前の確認がない。|src/transport/transport-session.ts:379、src/transport/transport-session.ts:403、tests/unit/awop-05-05-transport-session/message-authorization.test.ts:90: 確認
- CASE|tests/unit/awop-05-05-transport-session/message-authorization.test.ts|173|残す|Envelope検証自体が予期せず例外を投げた場合、その例外を通常の検証結果として信用したり内部詳細を露出したりせず、入出力を拒否する必要がある。|src/transport/transport-session.ts:379、tests/unit/awop-05-05-transport-session/message-authorization.test.ts:139: 確認
- CASE|tests/unit/awop-05-05-transport-session/message-authorization.test.ts|195|削除可|Channel送信時の例外で一般化エラーを返しSessionを失効する検証は230行が代替する。230行は例外値中の保持要求を無視しChannelを閉じることも確認する。|src/transport/transport-session.ts:227、tests/unit/awop-05-05-transport-session/message-authorization.test.ts:230: 確認
- CASE|tests/unit/awop-05-05-transport-session/message-authorization.test.ts|216|残す|Channelが明示的に送信拒否した場合、invalidateSessionの真偽に応じた保持・破棄が壊れると、不要な切断または無効Sessionの継続を招く。ループの両値を検証する。|src/transport/transport-session.ts:236、src/transport/transport-session.ts:247: 確認
- CASE|tests/unit/awop-05-05-transport-session/message-authorization.test.ts|230|残す|Channelの例外に保持要求が含まれても明示的な拒否応答として扱わなければ、送信状態不明のSessionを継続せず内部詳細も公開しない。|src/transport/transport-session.ts:227、tests/unit/awop-05-05-transport-session/message-authorization.test.ts:216: 確認
- CASE|tests/unit/awop-05-05-transport-session/message-authorization.test.ts|243|残す|不正なHeartbeat scopeやSession IDが入力境界を通ると、メッセージ種別と識別子の契約が崩れる。通常のProject権限拒否とは入力検証経路が異なる。|src/transport/transport-session.ts:347、src/transport/transport-session.ts:368、tests/unit/awop-05-05-transport-session/message-authorization.test.ts:74: 確認

## Findings

- 報告（未検証）: 削除候補は message-authorization.test.ts:195 のみ。既存の同ファイル230行が同じ送信例外時の一般化エラーとSession失効を確認し、さらにChannelのcloseも確認している。
- 報告（未検証）: 判定は指定されたテスト本体、近接ケース、Runner実装と提供された要件の静的照合に基づく。実通信や隔離環境での実行結果は含まない。

## Follow-up

- なし
