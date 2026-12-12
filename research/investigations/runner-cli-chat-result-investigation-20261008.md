# CLI新規chat結果未確認の調査（2026-10-08）

## 結論

対象の出力で `SUBMITTING` の後に `REQUEST_CREATED` がないため、Installed CLIは新規会話の開始応答を受け取り、形式・Request ID・receiptの整合性を検証して通過する前に停止した。通常のresult pollには進んでいない。これは失敗境界であり、HTTP送信前、Control Planeの受理前後、応答喪失のどこで失敗したかは、保存された記録から確定できない。

Installed Runner 0.1.52の新規chat分岐は `startConversation` を呼び、成功応答の検証後にだけ `REQUEST_CREATED` を出す。実行中の `runRunnerCliChat` は開始処理とその後のresult pollを一つのgeneric `catch` で包み、固定の「送信結果を確認できませんでした」表示へまとめる。このため、同じ表示だけでは通信失敗、認証拒否、応答形式不整合、Session変更、後続pollのいずれかを区別できない。今回の `REQUEST_CREATED` 欠落により、最後の後続pollは境界から除外できる。

Local bridgeにもgeneric catchがある。常駐Runner側はCLI実行関数から外へ漏れた例外を、空stdoutと固定のbridge失敗表示に変換する。CLI側はsocket timeout、切断、または返答形式不正を同じbridge失敗表示に変換する。この2つは `SUBMITTING` を含むCLI replyを受け取る前に起きるため、bridge単独では今回の「SUBMITTINGのみ」の流れを説明しない。CLI自身が開始エラーを捕捉した場合、bridgeはそのreturn code、stdout、stderrを転送する。

## 経路とエラーの集約

| 境界 | Sourceから分かること | 今回の出力との関係 |
| --- | --- | --- |
| CLI入力・Host | 入力検査と `submitCommand` の存在確認は `SUBMITTING` より前。 | `SUBMITTING` が出ているので通過済み。 |
| 新規chat開始 | `startConversation` の有無を確認後、`POST /api/runner/v1/conversation/start` を実行する。Session、Credential、HTTP結果もこの呼出しで検査する。 | `REQUEST_CREATED` より前に位置する。結果未確定の候補境界。 |
| 開始応答検査 | Version、Request ID、receipt、status、idempotency keyを検査し、SENT／REPLAYではcommandのProject、Request、actor、entry point、operation、本文、operation IDも照合する。すべて通過した後に `REQUEST_CREATED` を出す。 | 欠落から、検査完了を確認できない。成功応答の破損・不整合も同じgeneric表示になり得る。 |
| result poll | 開始receiptを得た後、最大90秒、1秒間隔でread-only結果取得を行う。 | `REQUEST_CREATED` がないため未到達。 |

TransportはHTTP非成功本文を読み取らず、HTTP statusだけから固定codeを作る。401／403は認証、409はstale Session、その他の一部4xxはrejected、408／425／429および5xx等はunavailableに集約する。接続失敗・timeoutもunavailableになる。2xxでもJSON decode失敗はinvalid responseとなり、応答後のSession変更はstale Sessionとなる。これらのTransport codeもCLIのgeneric catchでは利用者に表示されない。Control Plane routeは既知のエラーをJSONの安定codeとHTTP statusで返すが、現行Transportはそのbodyを保持しない。

したがって、既知のstatus／codeの対応はSourceから説明できるが、今回のHTTP status、server error code、start handler到達、Request／commandの永続化は証明できない。Sourceでは、start処理がRequestを作成した後、会話messageとdispatchを完了して応答を返す経路がある。応答が失われた場合や、後段が失敗した場合、利用者の `SUBMITTING` 表示だけからRequest作成の有無を判断できない。

## Local記録と実装差分

### Coordinator継続調査

失敗境界の整理だけで調査完了とした判断を訂正した。登録先loopbackポートへの認証なしGETはECONNREFUSEDで、IPv4／IPv6のTCP接続も拒否された。開発サーバーの既存ペインはshellに戻っている。保持表示には開始APIの200記録と、その後の中断マーカーがあるが、この200を対象keyと結び付ける記録はない。対象MembershipはACTIVE PROJECT_ADMIN、Runner Owner一致、Binding ACTIVE。CONNECTED Sessionは残るがheartbeat更新が停止している。現在の接続拒否は確認済みであり、当時の送信時刻との一致は照合中。現在の停止を当時の根因と断定しない。

- Installed current appはversion 0.1.52。実際の `runner-cli-chat.js` と `conversation-transport-http.js` に新規chat開始分岐と `startConversation` が含まれる。
- local registration stateの接続先区分はlocal。認証情報や接続値は読まず、秘密値を出力・転記していない。
- local conversation journalは13件を持つが、対象idempotency keyに一致するentryはない。対象keyに対応する開始stage／HTTP status／server codeはlocal journalから確認できない。実メッセージ本文やRaw Logは参照していない。
- 通常Checkout `awop-runner`（HEAD `af63d5e`）の `runner-cli-chat.ts` とtransportには未Commit差分がある。通常CheckoutのCLIは新規chatに対応する。Installed 0.1.52にも同じ開始経路が存在するため、Worktreeの旧実装だけをInstalled版の原因・証明として扱わない。
- 保持Runner Tooling Worktree（HEAD `1dec2a8`）の `runner-cli-chat.ts` はrequest-id必須の旧実装で、新規会話開始を実装していない。
- Control Plane checkout（HEAD `40055ef`）の `request-plan-control.ts` にも既存の未Commit差分がある。差分・branch・build provenanceが異なるため、checkoutのSourceを当該実行時のserver実装や実行記録の代わりにはできない。

## 次に必要なEvidenceと最小改善Scope

Coordinatorは対象Projectとidempotency keyに限定し、接続先をloopbackの開発DBにguardしたREAD ONLY transactionで追加照合した。対象Projectは存在するが、対象keyの会話Commandはない。現在Sourceの派生規則と登録Ownerから算出したRequest、および対応するMessageも存在しなかった。再送・DB変更は行っていない。これは現在のローカル保存状態であり、当時のHTTP到達・statusや実行中buildの一致は証明しない。結果pollで止まったという説明は当てはまらず、開始前後の失敗を調べる必要がある。

今回の境界を確定するには、対象idempotency keyに対する読み取り専用のserver access／application記録（到達有無、HTTP status、既知の安定error code）と、Requestおよびconversation operationの永続記録の有無が必要。これらはこの調査では取得していない。再送せずに受理状態を確認できる記録が得られない間、Request作成済み／未作成のいずれも断定しない。

再発時に同じ曖昧さを避けるための製品改善が必要なら、最小Scopeは `awop-runner/src/transport/conversation-transport-http.ts` と `awop-runner/src/runtime/runner-cli-chat.ts`。HTTP response bodyや本文、認証情報を表示せず、開始経路の失敗stageと固定codeをCLIへ安全に伝える局所回帰ケースを追加する。server受理の不確実性自体を解消するには、別途、start idempotency keyを使ったread-only状態照会またはserver側の安全な監査記録が必要となる。

## 参照

- 要件: `requirements/03-request-contract.md`（通信失敗・結果取得失敗と未送信を区別し、未確認メッセージを無条件再送しない）、`requirements/05-local-runner.md`（同一Runner／Session境界と再開規則）。
- Installed 0.1.52: `dist/src/runtime/runner-cli-chat.js`、`dist/src/transport/conversation-transport-http.js`、`dist/src/runtime/runner-cli-bridge.js`。
- 通常Runner checkout: `awop-runner/src/runtime/runner-cli-chat.ts:42-110`、`awop-runner/src/transport/conversation-transport-http.ts:277-300,443-493,630-639`。
- Control Plane checkout: `awop-control-plane/src/app/api/runner/v1/conversation/start/route.ts:1-6`、`awop-control-plane/src/app/api/runner/v1/conversation/route-support.ts:34-101`、`awop-control-plane/src/control-server/runner-transport/request-cli-conversation.ts`、`awop-control-plane/src/control-server/request/request-plan-control.ts:1530-1652`。
- 保持Runner Tooling Worktree: `src/runtime/runner-cli-chat.ts`。
- 既存のRunner CLI局所test: `awop-runner/tests/unit/runner-cli-chat.test.ts`。この調査では再送・AI起動・Service操作・test実行をしていない。
