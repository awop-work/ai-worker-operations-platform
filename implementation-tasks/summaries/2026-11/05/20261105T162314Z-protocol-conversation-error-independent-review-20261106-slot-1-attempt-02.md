# protocol-conversation-error-independent-review-20261106 実行Summary

- Task: protocol-conversation-error-independent-review-20261106
- Worker: slot-1
- Attempt: 7a7af962-d8d9-401c-9c92-20d45a44c24b
- Outcome: completed
- Execution Repository: protocol
- Updated At: 2026-11-05T16:23:14.272Z

## 実行結果

読み取り専用レビューを完了した。配信入力の400／503分類は例外のcodeに依存しており、公開Error constructorを除去する際はControl Plane側で現在の分類と検証順序を明示的に維持する必要がある。

## 変更Path

- なし

## 検証

- 指定範囲のソース、関連テスト、要件、各Repositoryのガイダンスを読み取り: 完了。契約上の制約に従い、テスト、アプリケーション、ネットワーク、DBは実行していない。

## Findings

- 報告（未検証）: 観察: Protocolの runner-api/runner-conversation-contract.ts:416-445 に公開の装飾Error constructorとthrow専用の runnerConversationFailure が残り、runner-api/runner-protocol-contract.ts:291 から再exportされる。Command、Result、Delivery、Responseのparse・compare・serializeがこの例外を使い、tests/runner-protocol-contract.test.ts:899以降はnameやcodeを検証している。Result系は一部の失敗について通常のErrorと固定message／causeも生成する（同contract.ts:1679-1689、1827-1839、1929-1948）。
- 報告（未検証）: 観察: validateRunnerConversationResultAgainstCommand等の3つの名前は実際にはthrowするparse関数の別名である（runner-api/runner-conversation-contract.ts:2066-2071）。Runnerの src/runtime/specification-intent-review-wire.ts:98-117 に3つの単純な委譲wrapperがあり、src/runtime/runner-conversation.ts と src/transport/conversation-transport-http.ts が利用する。同ファイル:29-96のpayload検証は仮のResultを組み立てる別の処理であり、単純な委譲ではない。Control Plane側にはcode付き transportError、storeErrorCode／mapStoreError（src/control-server/runner-transport/request-conversation-transport.ts:61-81、238-268）と、HTTPの stableErrorCode（src/app/api/runner/v1/conversation/route-support.ts:20-29）が残る。
- 報告（未検証）: 観察: deliveryおよびresultsは同じrouteを使い、JSON読取と完全なdelivery parseを認証より先に行う（src/app/api/runner/v1/conversation/delivery/route.ts:26-55、results/route.ts:1-5）。入力がJSONとして成立し、外側の形式・version・runnerId・sessionIdが不正、または先行検証を通過した後のResultがINVALID_PAYLOADなら、装飾Errorのcodeにより400とRUNNER_CONVERSATION_CONTRACT_INVALIDを返す。無効なrestoreGenerationは通常Errorとなり503、Result内のINVALID_PROJECT_ID、INVALID_CONTRACT、その他の詳細付き失敗も通常Errorとなり503となる。REQUEST_IMPACT_ANALYSIS内のparseRepositoryImpactAnalysisがthrowした場合も、その例外に認識済みcodeがなければ503となる（Protocol contract.ts:1374-1379、1906-1948、Control Plane route-support.ts:31-63）。不正JSONのSyntaxErrorも通常503となる。
- 報告（未検証）: 観察: 上記分類は最初の失敗に依存する。外側の形とversion、runnerId、sessionId、restoreGeneration、最後にResultの順で検証されるため、例えば不正なsessionIdとrestoreGenerationの併存は400、正しいsessionIdと不正なrestoreGenerationおよびResultの併存は503となる（Protocol contract.ts:1849-1875、1906-1921）。正常parse後のcredential欠如・認証失敗・principal binding不一致は401。認証後のstored command／owner／binding不一致は409、commandとのResult不一致は409となる（delivery/route.ts:32-51、request-conversation-transport.ts:620-653）。Claimは不正な構造化入力を400に変換する一方、不正JSONは共通catchで503となる（claim/route.ts:25-54、request-conversation-transport.ts:138-166）。
- 報告（未検証）: 具体的な安全処理の限界: ProtocolのvalidateStrictRunnerConversationRecordはgetPrototypeOfとownKeysの例外を捕捉するが、getOwnPropertyDescriptorの例外は捕捉せず、sessionId／restoreGenerationのProxy get例外も伝播する（runner-api/runner-conversation-contract.ts:456-479、1862-1875）。既存テストもその伝播を明示している（tests/runner-protocol-contract.test.ts:1707-1717）。これは任意のJavaScriptオブジェクトを受け取る公開APIの安全な失敗という観点で不整合だが、通常のHTTP JSONからProxyは生成されないため、HTTP上の再現とは区別する必要がある。Runnerの isSpecificationIntentReviewPayload も Object.hasOwn をtry外で呼ぶためProxyの例外が伝播し得る（src/runtime/specification-intent-review-wire.ts:29-45、78-81）。
- 報告（未検証）: 観察: serializerは検証後の正規化値をJSON.stringifyし、失敗を固定の装飾Errorへ変換する（runner-api/runner-conversation-contract.ts:2073-2119）。Runner HTTP送信も検証、session照合、serializeの順で行う（src/transport/conversation-transport-http.ts:511-535）。静的確認では正常なwire serializationの具体的な破損は確認できなかった。

## Follow-up

- 提案: まず配信routeで既存のvalidateRunnerConversationResultDeliveryの結果を明示的に分類し、INVALID_FORMATとINVALID_RESULT内のINVALID_PAYLOADを現行の400本文へ、INVALID_RESTORE_GENERATIONとそれ以外のnested failureを現行の503本文へ対応させる。内部parserがthrowする場合も現行同様503へ落とす。順序を変えず、認証後のbinding・owner・command照合も維持する。Control Planeの直接consumerを同時に移行してからProtocolの公開constructor／throw専用helperを除去し、Runnerの単純なWithReview wrapperを直接importに置き換える。
- 提案: 実装時に複合不正入力、invalid JSON、nested project ID・contract・impact analysis、認証失敗、command不一致、正常なserialize結果を対象に回帰確認する。Proxy例外の正規化は現行テストで明示された挙動を変えるため、HTTP応答維持とは別の判断として扱う。固定CommitのConsumer依存更新と互換性検証も必要。
- 未確認: 実行テストとConsumerの実際の依存解決結果は、今回の読み取り専用・実行禁止条件のため確認していない。要件文書は会話の権限・復旧原則を示すが、上記の400／503分類自体は現行実装からの観察である。
