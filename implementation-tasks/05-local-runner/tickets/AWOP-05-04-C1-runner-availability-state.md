# AWOP-05-04-C1: Runner利用状態・Owner Metadata

- 状態：DONE
- 優先度：P0
- 見積もり：4人日
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.2、8.5
- 対応AC：該当なし
- 親チケット：AWOP-05-04
- 依存：AWOP-05-04-C0、AWOP-05-03-D0、AWOP-05-03-D1、AWOP-05-03-D1-R1、AWOP-05-03-D1-R2、AWOP-05-03-D1-R3、AWOP-05-03-D2、AWOP-05-03-D2-R1、AWOP-05-03-D2-R2、AWOP-05-03-D2-R3、AWOP-05-03-D2-R4、AWOP-05-03-D2-R5、AWOP-05-03-D2-R6

## Write Scope

- `src/local-runner/runner-availability.ts`
- `tests/unit/awop-05-04-runner-availability.test.ts`
- `tests/integration/awop-05-04-runner-availability.test.ts`
- `implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-04-C1/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

`src/local-runner/launch-agent.ts`、RunnerのCredential／Keychain、Transport／Session、既存Server API／DB永続化、Web Component、Task受領処理、hostnameの送信、Ticket statusは変更しない。C1はAvailabilityの状態遷移、Owner／stale Command検証、表示Metadataの契約とC0再起動境界への接続テストだけを所有する。

## 目的

C0のLaunchAgentで起動したRunnerを、毎回PAUSEDから開始し、Ownerが明示的にAVAILABLEへ変更した後だけTask受領候補にする。

## 対象

- [x] Login起動とRunner再起動のたびに受領状態をPAUSEDへ戻す
- [x] Webから届くAVAILABLE／PAUSED状態変更Commandを処理する
- [x] Runner Ownerだけが状態を変更できる認可を適用する
- [x] stale Commandを拒否する
- [x] Runner名とOwner表示用Metadataを提供する
- [x] hostnameを通常のServer表示Metadataへ含めない
- [x] C0の再起動経路と利用状態を結ぶIntegration Testを追加する

## 対象外

- Runner状態を操作するWeb Component
- Runner自動Update、Windows／Linux Service管理

## 受け入れ条件

- [x] LoginとRunner再起動のたびにTask受領状態がPAUSEDになる
- [x] Runner OwnerがAVAILABLEへ変更した後だけ受領候補になる
- [x] 未認可Userとstale Commandによる状態変更を拒否する
- [x] 通常のRunner表示情報にhostnameを含めない

## 検証

- [x] Unit Test：PAUSED／AVAILABLE遷移、stale Command
- [x] Integration Test：LaunchAgent再起動後のPAUSED復帰
- [x] 未認可User、stale Command、hostname非公開の否定Test

## 実装メモ

C0のLaunchAgent lifecycleを前提にし、受領状態をOS Service状態と同一視しない。利用者が明示的にAVAILABLEへ変えるという親チケットの安全境界を維持する。

## Coordinator開始ゲート（2026-09-02）

- AWOP-05-04-C0は`DONE`で、User scope・current Version・Login／Crash restartのLaunchAgent lifecycle契約を利用できる。
- AWOP-05-03-D0、D1、D1-R1〜R3、D2、D2-R1〜R6は`DONE`で、Runner ID／OwnerとCredential lifecycleの開発契約を利用できる。AWOP-05-03-D3はB-06に基づく実macOS Keychain／Release Evidence待ちであり、Availability契約の開発依存ではない。
- ValidationはLocal Fixtureと注入可能なC0 restart境界で行い、実Browser／外部Service／Keychain／永続的な利用者環境変更を要求しない。未認可User、stale Command、hostname非公開をfail-closedで確認する。
