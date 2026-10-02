# AWOP-09-22-C2: RunnerのAI CLIからTaskを確認・受領する

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：`requirements/06-task-assignment.md`、`09-interface-and-artifacts.md`
- 対応AC：AC-02、AC-03
- 親：AWOP-09-22
- 依存：AWOP-09-22-C1、AWOP-09-22-C2-D0／D1、AWOP-09-21-C3、AWOP-09-21-C11
- 所有Repository：`awop-runner`

## 目的

本人がAI CLI上で割当Taskを確認し、選択したTaskを明示的に受領・再開できるようにする。

## Write Scope

- `src/runtime/cli.ts`
- `src/runtime/`
- `tests/unit/`
- `tests/integration/`

## 対象

- [x] 認証済みCodex CLIとClaude Codeから本人の割当Task、着手可否、解除条件を確認する
- [x] 選んだTaskの明示受領・再開をRunner経由でControl Planeへ送り、結果を同じCLIへ返す
- [x] 同一操作の再送、CLI Session切断、Runner再接続時に別Taskや別利用者へ受領結果を渡さない

## 対象外

- Worker実装結果の対話的処理（C3）、Web画面変更（C4）

## 受け入れ条件

- [x] Web受領と同じServer判定に従い、CLI通知だけで自動受領しない
- [x] 受領成功、disabled理由、競争敗北、再開拒否を本人へ安全に表示する

## 検証

- [x] 両CLIのTask確認・受領Integrationと拒否・切断・重複の否定系
- [x] Typecheck、Build、`git diff --check`（RunnerにLint scriptなし）

## Coordinator Review（readiness）

C1、AWOP-09-21-C3／C11はDONEで、Runner Group Branchに会話Compositionがある。Protocol C0のCLI受領契約は受入済み。RunnerのC13とC8-D1には未Commit差分が残るため、Workerはそれらを保持し、C2の変更Pathと検証を分離して報告する。ProtocolのGitHub公開と依存pin更新は利用者指示により親AWOP-09-22の引渡し時に扱い、子Ticketではローカル契約で受領・拒否・再送を検証する。全Runtime／実CLI E2Eは親最終Gateで確認する。

## Coordinator Review（attempt 1）

completed Reportを回収した。RunnerのCLIに明示的な`task receive`／`task resume`、C1への認証済み通信、Owner／Session／Generation照合、受領結果のParser、拒否・再送・切断Testが追加された。Worker報告ではTypecheck、Test compile、focused 8件、全Test 438件成功・2 skip、Build、差分Checkが通過した。

ただしCLIはProject／Task／Binding IDを利用者が指定する受領・再開だけで、本人の割当Task一覧、着手可否、解除条件を確認・選択するCommandとTestがない。Control PlaneのRunner APIにも対応する読取Endpointがない。要件06と本Ticketの第一対象・Integration ACを満たさないため`_request-changes`でIN_PROGRESSを維持する。受領と独立した読取契約をD0、認可済みServer読取をD1に分け、両方の受入後に本TicketのCLI確認・選択を完成させる。実CLI E2Eは親最終Gateでまとめて行う。

## Coordinator Review（attempt 2 の先行範囲 2026-09-30）

D0の読取Request／Result契約はDONE。D1のControl Plane実装は別RepositoryのWorkerが検証中で、認証済みEndpointと型付き応答のコードは存在する。Runnerでは固定済みD0契約と局所Stubを使い、本人のTask一覧・着手可否・解除条件のCLI表示と明示選択、拒否・切断・再送の局所Testを先行する。D1の専用DB Gateと実接続、両CLIの最終Integrationが成立するまで本Ticketは受入しない。ProtocolのGitHub公開、依存pin更新、親E2Eは利用者指示どおり親AWOP-09-22の引渡し時に扱う。既存のC13／C8-D1未Commit差分を保持し、変更Pathと検証を分ける。

## Coordinator Review（attempt 2）

completed Reportを回収した。`task list`／`task read`、認証済みOwner・Session・Generationの束縛、Taskの着手可否・解除条件表示、明示`receive`／`resume`との分離を差分で確認した。Codex CLIとClaude Codeの局所Integrationは両方を通し、受領通知だけではClaimを発行しないこと、拒否・不正Result・Session切断の否定系を確認した。WorkerのTypecheck、Test compile、対象17件、Build、差分Checkは成功。全Testの1件のsandbox EPERMは対象外で、全体回帰は親統合Gateへ送る。C2-D1の専用DB GateはCoordinatorが成功を確認したが、正式Ticket受入と実接続確認が残るため、本TicketはIN_PROGRESSを維持する。

## Coordinator Review（受入 2026-09-30）

依存するC2-D1を専用DBのskip 0、1件成功・失敗0件で受け入れた。C2の差分と対象17件の局所Testは前記のとおり確認済みで、追加変更はない。RunnerにLint scriptは存在しない。受領判定はC1のServer経路を使用し、CLI一覧の受信だけでは受領しない。子Ticket固有の受入条件を満たす。実Control Plane接続・両CLI実機E2EとProtocol公開・依存固定は、利用者指示に従い親AWOP-09-22の最終Gateで扱う。
