# AWOP-05-10-R55-CHAT: Web ChatからRunnerへのサーバー配信経路を検証

旧ID `AWOP-05-10-R55` はこのTicketのhistorical alias。文書上の正式IDは `AWOP-05-10-R55-CHAT`。過去のartifact directoryとSource testのID・名称は変更しない。Main側の `AWOP-05-10-R55` Ticketとは別の作業である。

- 状態：DONE
- 所有Repository：awop-control-plane
- Environment Profile：none（必須DB検証はCoordinatorが専用Test DBで補完）
- Group Branch：coordination/runner-setup-copy-20261002
- Integration target：develop
- Base commit：e8dc2e2fd70670c87aa56df35f0c45c33550ba85
- 優先度：P1
- 見積もり：2人日
- 対応要件：requirements/03-request-contract.md §5（Web ChatとLocal RunnerのSupervisor）、requirements/05-local-runner.md §8
- 依存：AWOP-05-10-R54-AUTH（DONE）

## 目的

チャットから送信された指示を、Requesterの登録済み・利用可能なRunnerが受領できるようにする。Web保存、配信Command、Runner claim、Result適用の各段階を区別し、実起動構成で接続が途切れる原因を再現して最小範囲で直す。

## Write Scope

- `src/control-server/request/`
- `src/control-server/runner-transport/request-conversation-transport.ts`
- `src/control-server/persistence/request-conversation-operation-repository.ts`
- `src/auth/server-production-runtime.ts`
- `src/auth/server-runtime-owner.ts`
- `src/app/api/runner/v1/conversation/`
- `src/app/api/projects/[projectId]/requests/[requestId]/conversation/`
- `tests/unit/`
- `tests/integration/`
- `tsconfig.control-plane-tests.json`

## 受け入れ条件

- [x] Web Chatの実送信経路・Production compositionを追い、AVAILABLE時の永続配信と利用不可時の待機を実DB Testで区別する。不具合を再現した場合だけ修正前の失敗と修正後の成功を確認する
- [x] 現在のProject Membership、Requester、Repository Binding、Runner Owner／Session／世代の検査を保ち、AVAILABLEな対象Runnerへの新規メッセージが永続配信Commandとなりclaimで取得できる
- [x] 同じCommandの再送・再claimでも重複実行／会話履歴の重複適用を防ぎ、Resultを適用して会話履歴で確認できる
- [x] AI返答をRequester本人が投稿したConversationMessageとして偽装しない。既存WebはauthorUserId一致で「作成者」を表示するため、返信元を正しく区別する
- [x] PAUSED／OFFLINE、別Owner／Project、旧Session／世代は既存仕様どおり待機または拒否し、配信成功に偽装しない
- [x] 対象型検査・局所回帰・実DBの送信→claim→Result適用（否定系を含む）・diff checkが成功する。Coordinatorは実差分と通常起動元への反映を確認する

## 対象外

新Queue／WSS／Polling頻度変更、認証を弱める変更、公開Protocol／DB Schema変更、利用者の既存メッセージの自動再送、開発DBの書換え／Reset、実AI Providerへの外部送信、WorkerのCommit／Push。Runner／Webに原因がある場合は差分を作らず具体的なEvidenceと必要ScopeをCoordinatorへ返す。

## 調査入力・検証分担

R54-AUTHでconversation/claimの継続401は解消済み。現在RunnerはAVAILABLE、接続SessionとHeartbeatは正常、Repository Bindingあり。一方、開発DBの当該Runner向けConversation Command／Resultは0、ローカルconversation journalも未作成。最近のQUESTION保存は確認したが、その送信時のRunner状態は未確定であり、この事実だけで新規配信のバグを断定しない。

`request-plan-control.ts` のappendMessageは保存後dispatchし、AVAILABLE以外ではCommand生成前にWAITINGを返す。Production compositionとAPI送信経路の実接続、永続Store、catchでREJECTEDにされる例外、初回／追加入力の違いを確認する。過去の待機メッセージの自動再送という新要件を追加しない。

Group worktreeには受入済みR54-AUTHの未Commit差分（認証8 Source・Test2）がある。これを前提として保持し、今回差分を分離してReportする。通常CheckoutにはWorkerは触れない。Hostのlocal-test-db sourceは未注入のためnoneを指定する。DB不要の検証を先行し、実DBのTestを用意して未実行を明記する。Coordinatorが秘密値を出力せず専用awop_test DBで実行する。

## READY判定

R54-AUTH DONE、固定Worker全員IDLE、Group Branch／Baseを確認済み。既存R54-AUTH差分の所有者はCoordinatorで受入済み、active attemptとの競合なし。新たな外部サービス操作・Decision・公開Contract変更なし。

## 調査中の追加Evidence

新規送信後はCommand2件・claim2件・APPLIED Result2件を確認した。いずれもSAFE_STOPPED／RUNNER_UNAVAILABLEであり、現在はRunner側の処理停止をR56-CHATで並行調査する。R55-CHATは正当な新規送信の実Production経路をTestで確認し、再現しない不具合を推測で作らない。Control Plane修正が不要ならそのEvidenceとAC未確認範囲をReportする。この観測を受け、R55-CHATのACはサーバー配信の検証へ絞り、Runner処理の修正はR56-CHATが所有する。

## attempt-01回収・継続

23 pass／0 fail／4 DB skip、対象Compile・Typecheck・Lint成功を確認。実配信は新規送信で成立する。一方、REQUEST_MESSAGE／REQUEST_ANSWERのSUCCEEDED ResultがResult Storeだけに保存され、履歴に反映されない未実装箇所をWorkerが確認した。ACのResult一度適用と履歴確認を満たすため同Ticketで修正継続。Coordinatorの専用DB検証は既存DB Test成功、新Web POST Fixtureが404で失敗。認可Fixtureを直す。開発DBは操作しない。

## 履歴反映の信頼境界

ConversationMessage.authorUserIdはUserへのFKであり、Request APIのappendはRequester本人の投稿を保存する。このAPIへAIの返信を入れるだけではWebで「作成者」と誤表示し、AI発言を人間の回答として扱う。公開Schemaを変えず、永続ResultをProject／Request・本人認可済みGETの履歴投影へ含める等、元の発言種別・主体を偽らない最小の方法を選ぶ。Resultの保存・適用・冪等性を保持し、別Project／Requesterの結果を混ぜない。Scopeに必要な既存GET Route・Serializationは使用できる。Schemaや公開Contractの変更が不可避なら勝手に追加せずCoordinatorへ具体的な根拠を返す。

履歴は複数メッセージを読む経路なので、CommandごとにResultをDBへ1件ずつ問い合わせるN+1を追加しない。Project／Request／Requesterで絞ったCommandに対するResultをまとめて読み、既存のidentity・digest・APPLIED検査を保持する。

## Coordinator最終確認（2026-10-04）

attempt-04の実差分・専用DB 4 pass／0 fail／0 skip、局所27 pass、Compile・型・Lint成功を確認。ResultのOwner検査、認可済み履歴投影、安定ID、再送冪等性とResult一括取得をレビューした。通常Control Planeへの局所反映は既存R54-AUTH差分を保持し、バックアップとpatch check後に実施。通常型検査とdiff check成功。通常起動元から3001のControl Planeを再起動し、Runnerのcredentials・session/connectがHTTP 200となることを確認。実AI応答と新版App切替はR57で検証し、このTicketのサーバー側受入と区別する。
