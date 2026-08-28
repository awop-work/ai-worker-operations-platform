# AWOP-08-05-C1: Supervisor Impact連携とDraft検証

- 状態：TODO
- 優先度：P0
- 見積もり：5人日
- 対応要件：[08 MapとRepository解析](../../../requirements/08-maps.md) 節13.1から13.3、13.10、13.12
- 対応AC：AC-09、AC-15
- 親チケット：AWOP-08-05
- 依存：AWOP-08-05-C0、IP-04のSupervisor Adapter

## 目的

関連範囲だけをSupervisorへ渡し、Node・Edge・未確認事項をChange Set Draftとして受け取り、ServerでScopeとVersionを検証する。

## 対象

- [ ] Task Contract、関連Node、解析範囲、EvidenceをSupervisor inputへ固定する
- [ ] Node、Edge、未確認事項をSupervisor resultとして受け取る
- [ ] 関連範囲だけをContextへ選択する
- [ ] 形式、権限、参照先、Map VersionをServerで検査する

## 受け入れ条件

- [ ] SupervisorへMap全体や無関係Sourceを渡さない
- [ ] stale Map Versionの関連付けを適用しない
- [ ] cross-project Edgeと存在しないNodeを拒否する

## 検証

- [ ] Mock SupervisorからChange Set DraftまでのIntegration Test
- [ ] Map全体要求、stale Version、cross-project Edge否定Test
