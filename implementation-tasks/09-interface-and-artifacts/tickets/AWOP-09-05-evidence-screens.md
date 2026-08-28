# AWOP-09-05: Map、Artifact、Evidence画面

- 状態：TODO
- 優先度：P0
- 見積もり：12人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1、14.3、16
- 対応AC：AC-09、AC-10、AC-12、AC-14
- 依存：AWOP-04-11、AWOP-08、AWOP-09-08

## 目的

Map、Artifact、Validation、Integration EvidenceをTaskから追跡し、必要な例外判断を行えるようにする。

## 対象

- [ ] Baseline Map初期解析、Draft、Version、更新状態を表示する
- [ ] Artifact、Evidence、Validationと作成元を表示する
- [ ] Integration ConfirmationとMap Change Approvalを別操作として実装する

## 対象外

- Map生成、競合判定、DONE判定
- 完全DiffとRaw Logの自動表示

## 受け入れ条件

- [ ] Map初期解析の対象、Runner、AI利用を実行前に表示する
- [ ] EvidenceなしでRemote統合済みにできない
- [ ] Mapの不一致時だけMap Change Approvalを表示する

## 検証

- [ ] Map状態別Component Test
- [ ] Integration ConfirmationとMap Change Approvalの結合Test
- [ ] Artifact閲覧権限の否定Test

## 実装メモ

初期リリースではMapの編集体験を必要な項目に限定し、汎用Graph Editorを作らない。

## 分割済み子チケット

| 子 | 人日 | 依存 | 状態 |
| --- | ---: | --- | --- |
| [AWOP-09-05-C0](./AWOP-09-05-C0-map-artifact-evidence-read-ui.md) | 4 | 親の先行依存 | TODO |
| [AWOP-09-05-C1](./AWOP-09-05-C1-integration-confirmation-ui.md) | 4 | C0、AWOP-04-11 | TODO |
| [AWOP-09-05-C2](./AWOP-09-05-C2-map-change-approval-ui.md) | 4 | C0、AWOP-08-09 | TODO |

合計12人日。ConfirmationとMap Approvalを別操作として実装する。
