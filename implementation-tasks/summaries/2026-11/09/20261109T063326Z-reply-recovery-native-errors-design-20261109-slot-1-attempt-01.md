# reply-recovery-native-errors-design-20261109 実行Summary

- Task: reply-recovery-native-errors-design-20261109
- Worker: slot-1
- Attempt: 4fcfa91d-faf0-4bcd-9f05-2e71ee578951
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-09T06:33:26.169Z

## 実行結果

reply recovery の装飾付き stale Error は一つの factory から生成される。明示的な outcome に置き換える場合、read は HTTP 503、retry と Web append は HTTP 409 を維持し、startRequest と内部呼び出し側にも outcome を伝播する必要がある。

## 変更Path

- なし

## 検証

- 指定されたソース、要件、Ticket、テストの読み取りと呼び出し箇所の検索: 実施。契約に従いテスト、DB、ネットワーク接続は実行していない。

## Findings

- 報告（未検証）: 観察: src/control-server/request/conversation-reply-recovery.ts:26 の stale() が Error に REQUEST_PLAN_CONTROL_STALE を付与する唯一の生成箇所。snapshot は Request 所有者・withdrawn・ACTIVE membership・leftAt・固定 Role 権限・現行 generation・permission 行・最新 message ID をこの順に検査する（同:28-50）。retry は追加で message、UNCONFIRMED、Request 状態、ANSWER 対応、再ロック後の Runner binding、context と Request version、保存機能を検査する（同:119-180）。
- 報告（未検証）: 観察: production の readConversationReplyState は先に api.read を実行し、Request が null なら IDLE、それ以外は recovery.read を呼ぶ。readConversationReplyPending もこの結果を使う（src/control-server/request/request-production-composition.ts:691-696, 835-840）。GET と POST 成功後の再読込は stale Error を requestApiErrorResponse に渡し、未知の code として 503 REQUEST_UNAVAILABLE にする（src/app/api/projects/[projectId]/requests/[requestId]/conversation/route-implementation.ts:181-190, 280-290、src/app/api/projects/[projectId]/requests/route-serialization.ts:861-876）。
- 報告（未検証）: 観察: 明示 retry は requestPlanControl.retryMessage 経由、通常 Web append は保存済み message を得てから recovery.retry を呼ぶ。後者は startRequest の初期 text からも到達する（src/control-server/request/request-plan-control.ts:1533-1576, 1737-1751, 2797-2799）。会話 POST は両方の例外を requestPlanControlErrorResponse に渡し、stale を 409 REQUEST_CONFLICT とする（conversation/route-implementation.ts:230-261、requests/route-implementation.ts:150-175）。CLI transport は同じ startRequest／appendMessage の型の利用者だが、CLI entryPoint 自体は recovery 分岐に入らない（src/control-server/runner-transport/request-cli-conversation.ts:292-295, 381-389）。
- 報告（未検証）: 提案: snapshot と recovery.read／retry に成功値と STALE を区別する最小の判別共用体を導入し、例外を作らず各条件の現在位置で STALE を返す。read outcome は production の state／pending 両入口を通し、会話 GET と POST 後の read で 503 に明示変換する。retry outcome は retryMessage、Web appendMessage、初期 text 付き startRequest に伝播し、会話 POST で 409 に変換する。CLI 呼び出し側や既存の直接呼び出しテストも型変更に対応させる。既存の dispatch REJECTED に STALE を混ぜると 503 になるため避ける。既存の成功値や他の例外のマッピングは維持する。
- 報告（未検証）: 提案: 認可判定・Promise.all・permission 読出し・message 判定・Runner 再ロック・context 読出しの順序を移動せず、元の分岐だけを outcome 化する。既存 command の REPLAY は Request 状態や新しい Runner Session の検査より先に保ち、保存された command、operation ID、session binding を変更しない。WAITING と、WEB intake context を保持した PENDING の閉じた Session に対する扱いも保持する。予期しない DB、parse、context、保存例外は捕捉して STALE に変換しない。
- 報告（未検証）: 提案: retry transaction 内の現在の stale 判定はいずれも saveCommandRecord より前で、そこまでの処理は読み取りとロックである。そのため現状の配置を保てば STALE の通常 return による commit は書き込みを残さない。saveCommandRecord の失敗など実際の例外は引き続き transaction 外まで伝播させ rollback する。appendMessage が recovery より前に別途保存した会話行や local replay 状態を、retry transaction の rollback 対象と誤認しない。
- 報告（未検証）: 既存検証: tests/integration/request-intake-conversation.test.ts:1828-2011 は IDLE／UNSENT／PENDING／COMPLETED、並行 retry と一件保存、元 POST key の replay、offline／Session、最新 message・version・membership・role・owner・generation、保存失敗後の再試行、ANSWER と legacy 対応を扱う。tests/integration/awop-09-21-c14/conversation-delivery.test.ts:642-650 は古い message を対象とする startRequest の stale code と行数を確認する。tests/unit/awop-09-21-c2-request-plan-control.test.ts の stale 検査は他の Plan 制御経路であり、recovery の HTTP 変換を直接検証しない。
- 報告（未検証）: 不足する具体的検証: recovery 起因の stale について、明示 retry と通常 Web append の HTTP 409 と response body、GET および POST 成功後の再読込時の HTTP 503 をそれぞれ固定する。直接 retry の既存拒否テストは assert.rejects のみで code を確認していない。追加で permission 行欠落、withdrawn、最新 message 不一致と generation／権限不一致の優先順、再ロック後 binding 変更、context null／version 不一致、保存例外の rollback と同一 message の再試行を outcome 移行後に確認する。競合・DB の検証は指定どおり後段にまとめる。
- 報告（未検証）: 要件根拠: requirements/03-request-contract.md:80-82 は状態の区別、最新本人 message の明示再送、現在の所有者・Project・Request・世代・権限・Map の再確認、既存実行要求の再利用、GET の読み取り専用を定める。指定 Ticket AWOP-10-35-C8 は Plan 認可 predicate の局所化が対象で、reply recovery の分割や仕様変更を要求していない。

## Follow-up

- なし
