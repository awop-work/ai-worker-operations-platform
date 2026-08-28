# AWOP-05-04-C1: Runner利用状態・Owner Metadata

- 状態：TODO
- 優先度：P0
- 見積もり：4人日
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.2、8.5
- 対応AC：該当なし
- 親チケット：AWOP-05-04
- 依存：AWOP-05-04-C0、AWOP-05-03

## 目的

C0のLaunchAgentで起動したRunnerを、毎回PAUSEDから開始し、Ownerが明示的にAVAILABLEへ変更した後だけTask受領候補にする。

## 対象

- [ ] Login起動とRunner再起動のたびに受領状態をPAUSEDへ戻す
- [ ] Webから届くAVAILABLE／PAUSED状態変更Commandを処理する
- [ ] Runner Ownerだけが状態を変更できる認可を適用する
- [ ] stale Commandを拒否する
- [ ] Runner名とOwner表示用Metadataを提供する
- [ ] hostnameを通常のServer表示Metadataへ含めない
- [ ] C0の再起動経路と利用状態を結ぶIntegration Testを追加する

## 対象外

- Runner状態を操作するWeb Component
- Runner自動Update、Windows／Linux Service管理

## 受け入れ条件

- [ ] LoginとRunner再起動のたびにTask受領状態がPAUSEDになる
- [ ] Runner OwnerがAVAILABLEへ変更した後だけ受領候補になる
- [ ] 未認可Userとstale Commandによる状態変更を拒否する
- [ ] 通常のRunner表示情報にhostnameを含めない

## 検証

- [ ] Unit Test：PAUSED／AVAILABLE遷移、stale Command
- [ ] Integration Test：LaunchAgent再起動後のPAUSED復帰
- [ ] 未認可User、stale Command、hostname非公開の否定Test

## 実装メモ

C0のLaunchAgent lifecycleを前提にし、受領状態をOS Service状態と同一視しない。利用者が明示的にAVAILABLEへ変えるという親チケットの安全境界を維持する。
