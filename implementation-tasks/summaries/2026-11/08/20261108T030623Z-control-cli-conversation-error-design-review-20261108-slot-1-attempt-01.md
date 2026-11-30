# control-cli-conversation-error-design-review-20261108 実行Summary

- Task: control-cli-conversation-error-design-review-20261108
- Worker: slot-1
- Attempt: 126c8d13-3a2e-43dc-885a-044e095c3c90
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-08T03:06:23.848Z

## 実行結果

CLI 固有の WeakMap は、期待される判定を明示的な結果として返す設計に置き換えられる。ただし、共通ルートは他の依存先から投げられた任意の code プロパティも HTTP 分類に使っている。偽造 code を信頼しないという条件と既存の全 HTTP 応答を同時に維持するには、該当する依存先の失敗契約も移行する必要があり、今回の調査ではその全経路の同値性を示せなかった。実装やテストは実行していない。

## 変更Path

- なし

## 検証

- shasum -a 256 src/control-server/runner-transport/request-cli-conversation.ts src/app/api/runner/v1/conversation/route-support.ts: 両ファイルとも指定された SHA-256 と一致。
- 指定範囲のソース、参照元、テスト名、要件および C14 Ticket の読み取り: 静的調査のみ。テスト、DB、ネットワーク、外部サービスへの接続は行っていない。

## Findings

- 報告（未検証）: 観察: [request-cli-conversation.ts](../../[local path omitted] の intake parser は形状、余分なキー、version、ID、text、decision、整数を検査し、失敗を INPUT_INVALID として発行する。内部 try に入った後の例外はすべて同分類に変換される。HTTP intake と send はサイズ、JSON、入力検証を認証より先に行い、不正入力に 400 {"error":"REQUEST_CONVERSATION_TRANSPORT_INPUT_INVALID"} を返す。したがって不正入力と認証失敗が同時なら 400 が先になる。
- 報告（未検証）: 観察: [route-support.ts](../../[local path omitted] と [send/route.ts](../../[local path omitted] は入力検証後に依存取得、Bearer 検査、認証、principal 読取、CLI の有無をこの順で確認する。Bearer 欠落、認証結果または principal が null なら 401 {"error":"RUNNER_AUTHENTICATION_FAILED"}、CLI 未設定なら 503 {"error":"REQUEST_CONVERSATION_TRANSPORT_UNAVAILABLE"}。依存取得や認証処理が先に例外を投げた場合は共通エラー変換が先に適用される。
- 報告（未検証）: 観察: [request-cli-conversation.ts:147](../../[local path omitted] と [同:257](../../[local path omitted] の principal と delivery の Runner・Session・Generation、Requester actor・CLI operation、現在の REQUEST_CREATE 権限、所有 Request・Project・withdrawn、Runner owner・Project binding・現行 Session／Generation の不一致は SESSION_STALE、HTTP 409 {"error":"REQUEST_CONVERSATION_TRANSPORT_SESSION_STALE"}。send はさらに Request version を検査し、read は検査しない。Production の権限判定は選択 Runner、binding、接続 Session、現在 Generation も照合する [request-production-composition.ts:777](../../[local path omitted]
- 報告（未検証）: 観察: start は parse → principal／権限 → startRequest の存在 → 保存済み operation の binding と所有 Request の再認可 → startRequest の順。context は所有 Request と Runner を認可後、readTaskPlan の存在を確認し、履歴・契約・plan・質問を並行読取する。approval は認可後に decideCli の存在を確認し、REJECT は decideCli、APPROVE は approve と readTaskPlan の存在確認後に approve、続いて plan 読取を行う。send は認可後 appendMessage、read は認可後に保存 command の binding・所有者・内容比較、結果読取を行う。これらの順序と start replay の再認可を維持する必要がある [request-cli-conversation.ts:323](../../[local path omitted]
- 報告（未検証）: 観察: API 全体未設定または approval の decideCli 未設定は REQUEST_PLAN_CONTROL_UNAVAILABLE、HTTP 503 {"error":"REQUEST_PLAN_CONTROL_UNAVAILABLE"}。一方、readOwnedConversation、承認済み契約 reader、startRequest、readTaskPlan、approve の特定の欠落は SESSION_STALE の 409。readResultForProject 欠落は通常 Error で、共通変換により 503 {"error":"REQUEST_CONVERSATION_TRANSPORT_UNAVAILABLE"}。read の command 比較は比較処理が投げた例外を一律 SESSION_STALE に変換する。context の Promise.all 内でも同時進行する読取があるため、単純な逐次化は失敗順序を変えうる。
- 報告（未検証）: 観察: [route-support.ts:20](../../[local path omitted] は WeakMap より先に任意オブジェクトの文字列 code を採用する。認証 code は 401、INPUT_INVALID／CONTRACT_INVALID／REQUEST_CONVERSATION_INPUT_INVALID／REQUEST_PLAN_CONTROL_INPUT_INVALID／REQUEST_API_INPUT_INVALID は 400、SESSION_STALE・OPERATION_CONFLICT・RESULT_MISMATCH・列挙された plan／API／approval の競合や認可失敗は 409、TRANSPORT_UNAVAILABLE または PLAN_CONTROL_UNAVAILABLE は 503 で、いずれも body は {"error":code}。未知 code、code のない例外、取得時に投げる Proxy は 503 の TRANSPORT_UNAVAILABLE。したがって現状ではトップレベルの偽造 code も既知なら分類される。ネストした cause の偽造は分類されない。[cli-chat-intake.test.ts:406](../../[local path omitted] は両方の現状を明示している。
- 報告（未検証）: 提案: intake parser は成功値または invalid の discriminated union、CLI port の各操作と内部認可判定は成功値または invalid／stale／plan-unavailable の明示結果を返す。route は正常値をそのまま JSON 化し、失敗結果だけ上記の既存 status・body に対応付ける。Protocol parser が投げる範囲や command 比較の既存 catch 範囲は局所的に維持し、意図した変換以外の例外は通常 Error として外側へ伝播させる。WeakMap、getRequestCliConversationFailure、反復する Error 生成は削除できる。既存の認可、再読取、transaction 内の判定と副作用の順序は動かさない。
- 報告（未検証）: 未解決・互換性: CLI 自身の明示結果だけを移行して共通の code 読取を残すと、依存先からの偽造 code は引き続き信頼される。逆に共通 catch から code 読取を除去すると、現在 code 付き例外として到達する正当な依存先の 400／409／503 body や claim／delivery の応答も変わりうる。安全に両立するには、依存先が実際に生成する期待された失敗を発生地点から明示結果として伝播し、例外 catch は一律安全な 503 とする必要がある。これは CLI registry の局所置換より広い契約変更であり、全依存先と全呼出元の同時移行規模・完全な HTTP 同値性は未確認。直接 port 呼出側では reject が結果値へ変わることも互換性変更となる。
- 報告（未検証）: 検証対象: [cli-chat-intake.test.ts](../../[local path omitted] の parser、replay、権限失効、承認、route、例外分類、[awop-runner-cli-chat.test.ts](../../[local path omitted] の send/read、[cli-chat-intake.test.ts](../../[local path omitted] の専用 DB replay・競合・失効・承認、[conversation-delivery.test.ts](../../[local path omitted] の専用 DB と production wiring、および [request-intake-conversation.test.ts](../../[local path omitted] の直接 CLI 呼出を更新・確認する。専用 DB テストの opt-in／skip を成功とみなさない。
- 報告（未検証）: 追加すべき焦点テスト: 実 route を通し、依存先が既知の認証・入力・stale code をトップレベルに持つ任意 Error／オブジェクトを投げても安全な 503 になること、正規の明示結果は従来の 400／409／503 body を保つことを検証する。併せて不正 body と無効認証の優先順、missing capability ごとの 409／503、approval 後の plan 読取失敗、read の比較失敗と副作用なしを確認する。

## Follow-up

- 依存先の期待される code 付き失敗の生成箇所と claim／delivery を含む消費側を個別に棚卸しし、明示結果への移行範囲と既存応答の同値性を確定する。
