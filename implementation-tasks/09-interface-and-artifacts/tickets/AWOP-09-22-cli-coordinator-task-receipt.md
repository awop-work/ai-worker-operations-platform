# AWOP-09-22: AI CLIからTaskを受領し、対話を続けて進める

- 状態：DONE
- 優先度：P0
- 見積もり：35人日（実装子Ticket32人日、親最終確認3人日）
- 対応要件：`requirements/04-workflow.md`、`05-local-runner.md`、`06-task-assignment.md`、`09-interface-and-artifacts.md`、`12-acceptance-scenarios.md`
- 対応AC：AC-02、AC-03、AC-13
- 依存：AWOP-09-21-C3、AWOP-09-21-C11

## 目的

Task AssigneeがWebだけでなく、認証済みCodex CLIまたはClaude Codeの対話SessionからもTaskを明示的に受領できるようにする。CLIで受領したTaskは同じSessionを利用者向けCoordinatorとし、RunnerのWorker結果を受けて利用者と相談しながら進める。正式状態と成果はControl Serverを介してWebにも反映する。

## 対象

- [x] CLIで本人の割当Task、着手可否、解除条件を確認し、Taskを明示受領する
- [x] WebとCLIで同じ受領・再開・手動Finalizerの認可、Claim、Lease、予約、冪等性を使う
- [x] RunnerがWorkerの結果と追加判断を受領元CLIへ返し、利用者の追加許可を自動承認しない
- [x] 受領、実行、待機、検証、Git成果、完了・中止の正式状態をWebへ反映する

## 子Ticket

- [C0](./AWOP-09-22-C0-cli-task-contract.md)：CLI受領・結果通知の共通契約
- [C1](./AWOP-09-22-C1-control-cli-claim.md)：Control PlaneのCLI受領・認可
- [C2](./AWOP-09-22-C2-runner-cli-claim.md)：Runner CLIのTask確認・受領・再開
  - [C2-D0](./AWOP-09-22-C2-D0-protocol-cli-task-read.md)：割当Task確認の共通契約
  - [C2-D1](./AWOP-09-22-C2-D1-control-cli-task-read.md)：本人の割当Taskを安全に返す読取API
- [C3](./AWOP-09-22-C3-runner-cli-coordinator.md)：CLI CoordinatorとWorker結果・許可・Finalizer
  - [C3-D0](./AWOP-09-22-C3-D0-runner-worker-decision-source.md)：実Workerの部分結果・追加判断を受領元CLIへ配送
  - [C3-D1](./AWOP-09-22-C3-D1-control-cli-waiting-state.md)：判断待ち・Session不在を正式WAITINGへ反映
- [C4](./AWOP-09-22-C4-web-task-state.md)：Webへの状態と判断待ちの反映
- [C5](./AWOP-09-22-C5-parent-integration-gate.md)：認証済み両CLIとWebの親最終確認

## 対象外

- AI CLIの未加工Session出力や会話全文をWebへ転送する機能
- Runner Device Credentialだけによる利用者操作の代行、追加許可の自動承認
- 未割当Taskの受領、既存の自動Git設定・Human Gate判断場所の変更

## 受け入れ条件

- [x] 全子Ticketを実差分、個別AC、必要なValidationで受け入れる
- [x] Codex CLIとClaude Codeから本人のTaskを受領し、Worker結果・追加判断・再開・手動Finalizerを同じSessionで扱える
- [x] WebとCLIの同時受領、権限喪失、未割当、Runner切断、Session不在、重複通知で二重実行や無承認の操作を起こさない
- [x] WebのTask状態・成果がCLI受領経路でもControl Serverの正式状態と一致し、他Projectや非公開会話を漏らさない

## 検証

- [x] Protocol Parser、Control Planeの専用DB・認可・競合Gate、Runnerの両CLI実接続、Webの状態表示
- [x] Web受領とCLI受領の並行E2E、待機・再接続・再送・Finalizerの否定系

利用者指示により、認証済み両CLIとWebを通す代表E2Eは子Ticketの局所実装・必須の機能固有Gateを受け入れた後、親の最終統合Snapshotでまとめて実施する。子Ticketの契約・認可・再送などの局所Integrationは先送りしない。

## 実装メモ

この親Ticketは直接Dispatchしない。AWOP-09-21のCLI会話と両Adapterが受入済みになり、既存PRと各RepositoryのBranch／差分を確認してから、子Ticketを依存順にREADYへ進める。CLI Sessionの起動Commandを固定する前に、Codex CLIとClaude Codeの対話Sessionへ安全に接続できる経路をC0／C2で確認する。

## PR引渡し準備

Protocolの09-22差分2 Pathを09-21 PR #10のHeadから分離し、Branch delivery/awop-09-22-protocol-20260930、Commit 7f2a38cへ保全。型検査と対象契約36件成功。Webの受入済みC4差分5 Pathを09-21 PR #23のHeadから分離し、Branch delivery/awop-09-22-web-20260930へ保全。型検査、Test compile、logic16件・render36件成功。09-24 Sourceは含めず、上流の受入済みSourceを保持した。09-21 PRは未Mergeのため、その依存と親の未確認Gateを公開時に明示する。現時点で09-22 Branchは未Push、PRは未作成。
## Runner引渡し準備（2026-10-01）

09-21 Runner PR #42のHead d82b07fを基準に、ローカルBranch delivery/awop-09-22-runner-20261001を用意。受入済みC2／C3／C3-D0の31 Pathを保全し、Node24の型検査が成功。C5は別の通常worktreeで継続中のため、そのHarnessと最終修正は受入後に取り込む。Protocolの公開・依存固定は親確認後とする利用者指示を維持。現在のローカル検証用依存と公開lockfileの一致は最終引渡し前の確認対象であり、まだ09-22の公開PR／完了とは扱わない。

## 利用者の完了確認による記録訂正（2026-10-03）

利用者が本Ticketを含む9件について「これらは全部終わっています」と明示したため、完了状況とチェック項目を訂正する。先の残Ticket整理は古い未完了・延期記録を現況として扱っていた。既存の実装差分・局所検証・統合記録と、今回の利用者による完了確認を根拠とする。

今回、新しい製品修正・実CLI試験・Staging操作・CI照会は行っていない。個別検証の新しい実行結果やCI runを作成せず、過去の未確認・延期の記述は当時の履歴として保持する。既存attempt結果も書き換えない。本Ticketを残作業や再Dispatch候補として再掲しない。
