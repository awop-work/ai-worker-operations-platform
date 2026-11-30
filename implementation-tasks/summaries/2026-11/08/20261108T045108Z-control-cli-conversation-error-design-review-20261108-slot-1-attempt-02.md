# control-cli-conversation-error-design-review-20261108 実行Summary

- Task: control-cli-conversation-error-design-review-20261108
- Worker: slot-1
- Attempt: 198bd2ed-4a72-4980-97bd-bfbe1e94a454
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-08T04:51:08.488Z

## 実行結果

読み取り専用の設計レビューを完了した。CLI 所有の期待される失敗を明示結果に置き換え、依存先例外の既存 code 分類を残す方針は妥当。ただし context の同期例外と Promise.all の評価順、parser の catch 範囲、直接呼出側の契約変更を設計に明記する必要がある。実装・テスト・DB 接続は行っていない。

## 変更Path

- なし

## 検証

- shasum -a 256 指定の対象ソース、前回 report、Coordinator 設計案: 4 ファイルとも task contract の SHA-256 と一致。
- 指定範囲のソース、直接利用先、既存テスト、要件と C14 Ticket の静的調査: 実行テスト、DB、ネットワーク、外部サービスへの接続は行っていない。

## Findings

- 報告（未検証）: 要件上の根拠: requirements/03-request-contract.md:70 は CLI 入口で質問、承認、初期計画確認まで進め、同じ承認規則を適用することを要求する。C14 Ticket:48-50 は本人の認証済み Runner、重複の一度だけの永続化、Project・所有者・Session・Generation・権限の境界を要求する。
- 報告（未検証）: 観察 — HTTP 入口: src/app/api/runner/v1/conversation/route-support.ts:75 と send/route.ts:8 は 256 KiB の制限、JSON と入力の解析を依存取得・Bearer・認証・principal・CLI 有無より先に行う。不正 body は 400 {"error":"REQUEST_CONVERSATION_TRANSPORT_INPUT_INVALID"}、Bearer 不在または認証・principal が null は 401 {"error":"RUNNER_AUTHENTICATION_FAILED"}、CLI 不在は 503 {"error":"REQUEST_CONVERSATION_TRANSPORT_UNAVAILABLE"}。入力不正と認証不正が重なれば 400 が先。依存取得や認証が例外を投げれば、その時点で共通変換に入る。
- 報告（未検証）: 観察 — CLI 所有分類: src/control-server/runner-transport/request-cli-conversation.ts:67-126 の intake parser は不正を INPUT_INVALID として発行し、400 に対応する。同:147-223、257-315 の Runner・Session・Generation、Requester、CLI operation、現在の権限、所有 Request・Project・withdrawn、Runner owner・binding・現行 Session の不一致は SESSION_STALE で 409 {"error":"REQUEST_CONVERSATION_TRANSPORT_SESSION_STALE"}。send は Request version も照合し、read は照合しない。production の authorize は REQUEST_CREATE、選択 Runner、binding、接続 Session と現在 Generation を照合する（src/control-server/request/request-production-composition.ts:777-811）。
- 報告（未検証）: 観察 — 操作順: start は parse、principal と権限、startRequest の存在、保存 operation の binding と所有 Request の再認可、startRequest の順。同:323-344。context は所有権確認後に plan reader を検査し、履歴・契約・plan・質問を Promise.all で読む。同:346-376。approval は認可後に decideCli を検査し、REJECT は decideCli、APPROVE は approve と plan reader を検査した後に approve、次に plan を読む。同:379-417。send は認可後 appendMessage、read は認可後に保存 command の binding・所有者・内容を照合して結果を読み、副作用を起こさない。同:419-454。start replay の再認可とこれらの順序を維持する必要がある。
- 報告（未検証）: 観察 — 機能欠落: API 自体または decideCli の欠落は 503 {"error":"REQUEST_PLAN_CONTROL_UNAVAILABLE"}。readOwnedConversation、承認済み契約 reader、startRequest、readTaskPlan、approve の該当する欠落は stale の 409。readResultForProject 欠落は通常 Error で 503 {"error":"REQUEST_CONVERSATION_TRANSPORT_UNAVAILABLE"}。未承認契約 reader の欠落は null として扱われる。approval の approve 後に plan 読取が失敗した場合、先行する approve を取り消す処理はこの層にない。
- 報告（未検証）: 観察 — 依存先と偽造例外: src/app/api/runner/v1/conversation/route-support.ts:20-65 は任意オブジェクトのトップレベル文字列 code を registry より優先する。RUNNER_AUTHENTICATION_FAILED は 401、INPUT_INVALID・RUNNER_CONVERSATION_CONTRACT_INVALID・REQUEST_CONVERSATION_INPUT_INVALID・REQUEST_PLAN_CONTROL_INPUT_INVALID・REQUEST_API_INPUT_INVALID は 400、SESSION_STALE・OPERATION_CONFLICT・RESULT_MISMATCH と列挙済み plan／API／approval の競合・認可 code は 409、TRANSPORT_UNAVAILABLE・REQUEST_PLAN_CONTROL_UNAVAILABLE は 503。各 body は {"error":code}。未知 code、通常 Error、ネストした cause のみ、code 取得が投げる Proxy は 503 の TRANSPORT_UNAVAILABLE。トップレベルの偽造 code も既知なら同じ分類になる。tests/unit/cli-chat-intake.test.ts:406-454 が現状を確認している。
- 報告（未検証）: 提案 — 明示結果: parser と 5 操作の CLI 所有失敗を成功値と区別できる結果として返し、intake route と send route が結果を既存の status・body に変換する。依存先の throw はそのまま conversationErrorResponse へ伝播し、既存のトップレベル code 読取を維持する。WeakMap と getRequestCliConversationFailure は削除でき、独自 Error、装飾、message 判定、転送専用 wrapper は不要。claim と delivery も同じ共通変換を使うため、その共通分類を変更しない。
- 報告（未検証）: 設計案の不足 — 同期評価順: context の Promise.all 配列は左から評価される。承認済み契約 reader 欠落時、contextContract は同期的に stale を throw するため、先行する history は開始されるが、後続の plan と questions は呼ばれない（request-cli-conversation.ts:245-255、358-366）。contextContract を単に失敗値へ変えて配列に入れると後続も実行され、失敗優先順や副作用が変わる。必要な事前判定・早期 return を元の評価位置に置き、依存先の同期 throw と Promise rejection の順序も維持する設計・焦点テストが必要。
- 報告（未検証）: 設計案の不足 — catch 範囲: intake parser の Reflect.ownKeys、所有キー検査と version 読取は内部 try の外、Protocol parser と各値の検査は内部 try の中にある（request-cli-conversation.ts:89-126）。直接呼出で getter／Proxy が投げる場合、この境界を広げると例外分類が変わる。HTTP intake では JSON.parse と parser の全例外を内側 catch が 400 にする。send/read 内の Protocol delivery parser の例外は現状そのまま依存例外として伝播し、read の command 比較だけは例外を一律 stale に変換する。これらの catch を広げたり狭めたりしない。
- 報告（未検証）: 互換性: parser の throw と 5 操作の reject が CLI 所有失敗について結果値に変わるため、直接 port 利用側とそのテストは同時移行が必要。正常値も envelope に入れるなら全直接利用側で unwrap が必要であり、HTTP JSON は元の正常 body を返す必要がある。直接利用は route と指定された unit・integration テストにあり、request-conversation-transport.ts:188、336 は port の保持・登録、request-production-composition.ts:777 は生成・登録を行う。呼出元の変更を伴う内部契約変更であり、実装前の静的調査だけでは完全な同値性を証明できない。
- 報告（未検証）: 検証対象: tests/unit/cli-chat-intake.test.ts:7,89,114,141,176,340,390,406,439 の parser、replay、失効、route、承認、欠落機能、例外分類と tests/unit/awop-runner-cli-chat.test.ts:41,49 の send/read を更新・確認する。tests/integration/cli-chat-intake.test.ts:39 は専用 DB の競合・replay・失効・承認、tests/integration/request-intake-conversation.test.ts:674,1710 は production の直接 CLI 利用、tests/integration/awop-09-21-c14/conversation-delivery.test.ts:523,623 は production wiring と保存後 read を確認する。専用 DB の opt-in skip は成功ではない。
- 報告（未検証）: 追加焦点テスト: 不正 body と認証失敗の優先順、欠落 capability ごとの 409／503、認可拒否時に後続呼出がないこと、approval 後の plan 読取失敗、read の比較例外と無副作用、context の同期失敗時に後続 reader が呼ばれないことと並行 rejection の優先順を確認する。依存先が既知トップレベル code を投げた場合は従来どおりの status・body、nested cause と未知 code は従来どおりの 503 を確認する。前回 report が提案した偽造トップレベル code の一律 503 は、今回撤回された条件に基づくため採用しない。

## Follow-up

- なし
