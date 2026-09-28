# AWOP-09-19-C33: Task前の初期解析用Local Repository Binding

- 状態：DONE
- 優先度：P1
- 見積もり：5人日
- 対応要件：[08](../../../requirements/08-maps.md) 13.7〜13.8
- 対応AC：REQ-08-13.7、AWOP-09-19-C26、AWOP-09-19-C27
- 親：AWOP-09-19
- 依存：AWOP-09-19-C26、AWOP-09-19-C27
- 所有Repository：`awop-runner`、`awop-control-plane`

実行単位：[C33-D0 Control Plane認可・登録](./AWOP-09-19-C33-D0-initial-analysis-binding-control.md)、[C33-D2 Protocol Binding識別子](./AWOP-09-19-C33-D2-initial-analysis-binding-protocol.md)、[C33-D3 Control Plane Command](./AWOP-09-19-C33-D3-initial-analysis-binding-control-command.md)、[C33-D1 Runner Local Root登録](./AWOP-09-19-C33-D1-initial-analysis-binding-runner.md)。全子Ticketの受入後に本Ticketの新規ProjectからDraft提出までを統合確認する。

## 目的

Repositoryと基準Branchを登録した直後、通常Taskの実行履歴がないProjectでも、許可されたLocal Runnerが初期解析対象のRepositoryを読取専用で解決できるようにする。

## 背景

C26のinstalled ResolverはAWOP所有の`repository-bindings`からLocal Rootを取得する。一方、現在確認できるBindingの発行経路はTask Worktree lifecycleであり、新規Projectの初期解析開始前にBindingを作る通常経路がない。C27のCommand配送が成功しても、Local Rootが未登録ならRunnerは解析を安全停止する。

## Write Scope

- `awop-runner`のRepository Binding登録・照合・読取専用Resolverと対象Test
- `awop-control-plane`のRepository Runner Binding認可・登録境界と対象Test
- 必要な場合のみ`awop-protocol`のRunner API契約
- 対応する利用者向け登録・解除手順

## 対象

- [x] Runner Ownerが、Control Planeで許可されたRepository Runner BindingとLocal Git Rootを初期解析前に結び付けられる
- [x] Repository ID、Runner ID、Project、Binding ID、基準Branch、Remoteの一致を確認し、古いBindingや別ProjectのRootを拒否する
- [x] 初期解析はTaskなしでLocal Rootを読取専用利用し、Source Code本文・Local Path・CredentialをControl Planeへ送らない
- [x] Bindingがない場合は明確な解除手順を示して安全停止する

## 受け入れ条件

- [x] Repository登録後、Task実行履歴がない新規Projectで初期解析を開始し、通常起動のRunnerからDraftを提出できる
- [x] 別Repository／Runner／Project、差し替え済みRemote、古いSession・Restore Generationを拒否する
- [x] Binding登録・再起動・再送・解除を含むIntegration Testと必要なDB Gateを通す

## 対象外

- 初期解析結果のMap確定、通常Taskの実行、Runner以外へのSource Code本文の送信

## Coordinator Acceptance

C33-D0／D1／D2／D3は全件DONE。C33-D1 attempt-04の差分・対象Testを確認し、Task履歴のない新規ProjectからControl Planeの認可済みRepository Runner Bindingを実RunnerのLocal Git Root登録へ接続する専用`awop_test`横断確認を実施した。DraftとResultはTask／Execution ID、Local Path、Source Code本文なしで送信され、Runner `RECEIVED`、Control Plane `STARTED`、Delegation `ACCEPTED`になった。別Scope、差し替え済みRemote、古いBinding、再起動・再送・解除は子TicketのUnit／Integration Testで確認済み。受入用一時Testは削除し、Coordinator ReviewをC33-D1へ記録した。
