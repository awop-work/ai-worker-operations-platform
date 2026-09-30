# AWOP-09-21-C12-D0: RunnerのCLI利用可否を安全な契約に載せる

- 状態：DONE
- 優先度：P0
- 見積もり：2人日
- 対応要件：`requirements/09-interface-and-artifacts.md` §15.4
- 対応AC：AWOP-09-21-C12の本人RunnerにおけるCLI状態表示
- 親：AWOP-09-21-C12
- 依存：AWOP-09-21-C0、AWOP-09-21-C11
- 所有Repository：`awop-protocol`

## 目的

Local Runnerが本人のCodex CLI／Claude Codeの利用可否を、認証情報を送らずControl Planeへ伝えられる型付き契約を定める。

## Write Scope

- `runner-api/`
- `tests/task-transport.test.ts`
- `tests/runner-protocol-contract.test.ts`

## 対象

- [x] Runner ID・Session・Restore Generationへ結び付く利用可否Reportを既存Runner通信の境界へ追加する
- [x] Codex CLI／Claude Codeごとに利用可能・未設定・判定不能と、安全な解除理由だけを表す
- [x] 未知CLI、余剰Field、認証情報・Token・ローカルPath・Raw CLI出力を拒否するParserを用意する

既存Runner Transportの認証済みEnvelopeへ載せ、Runner ID・Session・GenerationをPayload内に重複保存しない。状態と解除理由は固定Codeに限り、自由文・履歴・新たなProvider許可概念を追加しない。

## 対象外

- CLIを実際に検査する処理、Control Planeへの保存、Web表示、Project単位のProvider／Adapter許可

## 受け入れ条件

- [x] 本人Runnerの現在Sessionに紐づく最小限の状態だけを表せる
- [x] Credential・秘密値・Raw Log・Local PathがProtocolを通過しない
- [x] 既存Runner通信の他のMessageを壊さない

## 検証

- [x] 正常・未設定・判定不能・余剰Field／秘密値拒否の契約Test
- [x] Typecheck、配布Build、`git diff --check`

## Coordinator Review（readiness）

C0／C11はDONE。既存Project設定APIはCLIのローカル利用可否を返さず、Project単位のProvider許可を流用できない。Protocol Group BranchにActive Workerはなく、既存C13-D0／AWOP-09-22-C2-D0の変更を保持して本Ticket固有の差分を分離できる。後続D1／D2までGitHub公開・依存pin更新を親の最終引渡しGateへ保留する。

## Coordinator Review（attempt 1）

completed Reportを回収し、型検査、Protocol Test 92件、配布Dry Run、差分Checkを確認した。固定CLI 2種と状態Code、余剰Field／秘密値の拒否は方向として適合する。一方`RunnerCliAvailabilityReport`のPayloadに`runnerId`／`sessionId`／`restoreGeneration`を重複させ、外側の認証済みTransport Envelopeにも同じIdentityを置いている。Ticketの「Payload内に重複保存しない」に反するため受入保留。PayloadはCLIごとの最小限の状態と必要な固定理由Codeに絞り、`CLI_PROBE_FAILED`のような新規Probeを前提に見えるCode、未使用の別名APIも必要性を再確認する。既存C13-D0／AWOP-09-22-C2-D0差分は保護して同じTicketで修正する。

## Coordinator Review（attempt 2）

PayloadはVersion・KindとCLI 2種の状態／固定理由Codeだけになり、Runner ID・Session・Generationは外側の認証済みMessage／Envelopeだけが所有する。余剰Field・未知CLI・秘密情報・Local Path拒否、状態と理由の整合、既存Message回帰をTestで確認した。WorkerのProtocol Test 92件、Typecheck、配布Dry RunとCoordinatorのStaged差分Checkが成功した。C13-D0／AWOP-09-22-C2-D0の既存差分を巻き込まず、C12-D0の6 PathだけをGroup Branch Commit `a215f06`へ確定した。後続D1／D2での実接続と親E2Eは別Gateとする。
